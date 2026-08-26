/**
 * supabase/functions/_shared/pipeline.ts — the report pipeline, MOVED here from
 * the Cloudflare Worker (lib/pipeline/run.ts). It runs inside a Supabase Edge
 * Function (Deno), which — unlike a Worker isolate — stays alive long enough for
 * the ~30s local PDF parse + Gemini analysis to complete. (ctx.waitUntil does
 * NOT extend a Worker isolate; that is why the Worker pipeline never finished.)
 *
 * This module is written to run in BOTH Deno (the Edge Function) and Node
 * (vitest): every import uses the `@/…` alias — tsc resolves it via `paths`,
 * vitest via its alias, and Deno via supabase/functions/deno.json. No `.ts`
 * extensions and no Deno-only globals appear here, so it type-checks and unit
 * tests cleanly; the Deno-specific `Deno.serve` wrapper lives in
 * process-report/index.ts.
 *
 * PRIVACY (T9): the raw PDF, raw text, patient name, contact number, doctor name
 * and lab name are NEVER sent to the AI. The outbound Gemini payload is built by
 * the FROZEN pii-strip allowlist (inside analyzeReport) from age band, sex,
 * allowlisted conditions and numeric {name,value,unit,refLow,refHigh,flag} only.
 * FLAGS (T8) are computed in code (canonicalize → flagging), never by the AI.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@supabase/supabase-js";
import type { ReportStatus, ParameterMatch, OcrResult, AnalysisOutput } from "@/lib/types";
import { decrypt, isEncrypted } from "@/lib/crypto/fields";
import { extractPdfText } from "@/supabase/functions/_shared/pdf-text";
import { extractReportDate, extractLabName } from "@/supabase/functions/_shared/report-meta";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { canonicalizeRows, type Region } from "@/lib/pipeline/canonicalize";
import { dedupeMatches } from "@/lib/pipeline/dedupe";
import { analyzeReport } from "@/lib/ai/index";
import { storeResults } from "@/lib/pipeline/store";
import { sendCompletionEmails } from "@/lib/pipeline/notify";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";

export type FailureStage = "ocr" | "extraction" | "analysis" | "pipeline";

interface ReportRow {
  id: string;
  owner_id: string | null;
  member_id: string | null;
  report_type: string;
  status: ReportStatus;
}

interface DownloadedFile {
  buffer: Uint8Array;
  path: string;
}

export interface PipelineDeps {
  getSupabase?: () => SupabaseClient;
  download?: (supabase: SupabaseClient, report: ReportRow) => Promise<DownloadedFile>;
  extractPdf?: typeof extractPdfText;
  extract?: typeof extractCandidateRows;
  canonicalize?: typeof canonicalizeRows;
  analyze?: typeof analyzeReport;
  store?: typeof storeResults;
  notify?: typeof sendCompletionEmails;
  /** Overrides the shared-secret check (for tests). */
  internalSecret?: string;
  region?: Region;
  referenceYear?: number;
}

export interface PipelineResult {
  ok?: boolean;
  skipped?: boolean;
  status?: string;
  failure_stage?: FailureStage;
}

function defaultGetSupabase(): SupabaseClient {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("supabase_env_missing");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Locate + download the intake PDF for a report from the intake bucket. */
async function defaultDownload(
  supabase: SupabaseClient,
  report: ReportRow,
): Promise<DownloadedFile> {
  const prefix = report.owner_id ?? "anon";
  const folder = `${prefix}/${report.id}`;
  const { data: files, error } = await supabase.storage.from("intake").list(folder);
  if (error || !files || files.length === 0) throw new Error(`intake_missing:${report.id}`);
  const file = files[0];
  const path = `${folder}/${file.name}`;
  const { data: blob, error: dErr } = await supabase.storage.from("intake").download(path);
  if (dErr || !blob) throw new Error(`intake_download_failed:${report.id}`);
  const buffer = new Uint8Array(await blob.arrayBuffer());
  return { buffer, path };
}

function safeDecrypt(v: string): string {
  try {
    return decrypt(v);
  } catch {
    return "";
  }
}

/** Build the de-identified analysis context from the report's member (if any). */
async function buildContext(
  supabase: SupabaseClient,
  report: ReportRow,
  referenceYear?: number,
): Promise<SanitizeInput> {
  const base: SanitizeInput = { reportType: report.report_type, referenceYear };
  if (!report.member_id) return base;
  const { data: member } = await supabase
    .from("family_members")
    .select("year_of_birth, sex, known_conditions")
    .eq("id", report.member_id)
    .maybeSingle();
  if (!member) return base;
  const conditions: string[] = (member.known_conditions ?? []).map((c: string) =>
    isEncrypted(c) ? safeDecrypt(c) : c,
  );
  return {
    reportType: report.report_type,
    yearOfBirth: member.year_of_birth ?? undefined,
    sex: member.sex ?? undefined,
    knownConditions: conditions,
    referenceYear,
  };
}

/**
 * Quality gate for a canonicalized row. A flattened PDF's raw-text regex sweep
 * inevitably picks up header/footer/legend noise ("Page 1 of", "Contact …",
 * reference-band legends). Keep a row only when it is EITHER a real dictionary
 * match, OR carries a genuine lab-value signal: a finite value AND a printed
 * range AND a unit. This drops the noise while keeping real unmatched labs
 * (e.g. differential counts) that print their own range.
 */
export function keepQualityMatch(m: ParameterMatch): boolean {
  if (m.matchMethod && m.matchMethod !== "unmatched") return true;
  const hasValue = m.canonicalValue !== null && Number.isFinite(m.canonicalValue as number);
  const hasRange = m.refLow !== null || m.refHigh !== null;
  const hasUnit = !!(m.unit && m.unit.trim());
  return hasValue && hasRange && hasUnit;
}

/**
 * Derive panel_summary — the distinct panel keys present in the report — from
 * the matched parameters' categories, in the dictionary's own order. Never AI.
 */
export function derivePanelSummary(matches: ParameterMatch[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    const key = (m.category ?? "").trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

/**
 * Run the full pipeline for one report. Idempotent: a non-`queued` report is a
 * no-op ({skipped}). Every stage failure sets status='failed' + failure_stage,
 * refunds any usage credit, and resolves (never throws) so the DB webhook does
 * not retry indefinitely.
 */
export async function runEdgePipeline(
  reportId: string,
  deps: PipelineDeps = {},
): Promise<PipelineResult> {
  const supabase = (deps.getSupabase ?? defaultGetSupabase)();
  const region: Region = deps.region ?? "IN";

  const { data: report } = await supabase
    .from("reports")
    .select("id, owner_id, member_id, report_type, status")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) return { skipped: true, status: "not_found" };

  const r = report as ReportRow;
  // Idempotency guard: only a queued report is processed. Protects against
  // double-delivery of the DB webhook.
  if (r.status !== "queued") return { skipped: true, status: r.status };

  const setStatus = async (status: ReportStatus) => {
    await supabase.from("reports").update({ status }).eq("id", reportId);
  };
  const fail = async (stage: FailureStage): Promise<PipelineResult> => {
    await supabase
      .from("reports")
      .update({ status: "failed", failure_stage: stage })
      .eq("id", reportId);
    // Refund any usage credit already metered for this report.
    await supabase.from("usage_events").delete().eq("report_id", reportId);
    return { ok: false, status: "failed", failure_stage: stage };
  };

  const doExtractPdf = deps.extractPdf ?? extractPdfText;
  const doExtract = deps.extract ?? extractCandidateRows;
  const doCanon = deps.canonicalize ?? canonicalizeRows;
  const doAnalyze = deps.analyze ?? analyzeReport;
  const doStore = deps.store ?? storeResults;
  const doNotify = deps.notify ?? sendCompletionEmails;
  const download = deps.download ?? defaultDownload;

  try {
    // --- OCR (now: local PDF text extraction, no external API) ---
    await setStatus("ocr");
    let file: DownloadedFile;
    let extracted;
    try {
      file = await download(supabase, r);
      extracted = await doExtractPdf(file.buffer);
      if (!extracted.rawText || extracted.rawText.trim().length === 0) {
        // A scanned/imaged PDF yields no text — fail cleanly with a real reason.
        throw new Error(`no_text_extracted:${reportId}`);
      }
    } catch (err) {
      console.error(`[edge] ocr failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("ocr");
    }

    // Metadata parsed IN CODE (never by AI).
    const reportDate = extractReportDate(extracted.rawText);
    const labName = extractLabName(extracted.rawText);

    // Delete the original PDF as soon as text is extracted (belt-and-suspenders
    // with the bucket TTL). A deletion failure never fails the pipeline.
    try {
      await supabase.storage.from("intake").remove([file.path]);
    } catch (err) {
      console.error(`[edge] intake delete failed report=${reportId}: ${(err as Error)?.message}`);
    }

    // --- Extraction + canonicalization (+ code-computed flags, T8) ---
    await setStatus("extracting");
    let matches: ParameterMatch[];
    let panelSummary: string[] = [];
    try {
      const ocr: OcrResult = {
        rawText: extracted.rawText,
        pages: [],
        avgConfidence: 1,
      };
      const rows = doExtract(ocr);
      const allMatches = await doCanon(rows, supabase, region);
      // Drop header/footer/legend noise; keep dictionary matches + real labs.
      // Then deduplicate: the same parameter is often read twice (page-1 summary
      // table + detailed panel page). The DB must hold one row per parameter.
      matches = dedupeMatches(allMatches.filter(keepQualityMatch));
      if (!matches.length) throw new Error("no_parameters_extracted");
      panelSummary = derivePanelSummary(matches);
    } catch (err) {
      console.error(`[edge] extraction failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("extraction");
    }

    // --- Analysis (PII-safe payload built by the frozen allowlist, T9) ---
    await setStatus("analyzing");
    let analysis;
    try {
      const ctx = await buildContext(supabase, r, deps.referenceYear);
      analysis = await doAnalyze(matches, ctx, 1, region, {
        referenceYear: deps.referenceYear,
      });
    } catch (err) {
      console.error(`[edge] analysis failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("analysis");
    }

    // --- Store deterministic rows + AI prose ---
    await doStore(supabase, {
      reportId,
      ownerId: r.owner_id,
      matches,
      analysisOutput: analysis.output as AnalysisOutput,
      modelUsed: analysis.meta.model_used,
      tokensIn: analysis.meta.tokens_in,
      tokensOut: analysis.meta.tokens_out,
      costUsd: analysis.meta.cost_usd,
      promptVersion: analysis.promptVersion,
    });

    // Store the locally-derived metadata (lab_name is a business name, plain
    // text; lab_name_hash is left untouched for backward compatibility).
    await supabase
      .from("reports")
      .update({
        report_date: reportDate,
        lab_name: labName,
        panel_summary: panelSummary,
      })
      .eq("id", reportId);

    await setStatus("complete");

    // Post-completion emails — fire-and-forget; an email failure must never
    // change the report status or fail the pipeline.
    try {
      await doNotify(supabase, { id: r.id, owner_id: r.owner_id }, matches);
    } catch (err) {
      console.error(`[edge] onComplete emails failed report=${reportId}: ${(err as Error)?.message}`);
    }

    return { ok: true, status: "complete" };
  } catch (err) {
    console.error(`[edge] unexpected failure report=${reportId}: ${(err as Error)?.message}`);
    return await fail("pipeline");
  }
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/**
 * HTTP entrypoint. Verifies the shared secret, reads reportId, runs the
 * pipeline, and ALWAYS returns 200 for a processed/failed/skipped report so the
 * DB webhook does not retry (401/400 only for auth/shape problems).
 */
export async function handleRequest(
  req: Request,
  deps: PipelineDeps = {},
): Promise<Response> {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }
  const provided = req.headers.get("x-internal-secret");
  const expected = deps.internalSecret ?? process.env.INTERNAL_API_SECRET;
  if (!expected || provided !== expected) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  let body: { reportId?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid body" }, 400);
  }
  const reportId = body?.reportId;
  if (!reportId || typeof reportId !== "string") {
    return jsonResponse({ error: "reportId required" }, 400);
  }

  const result = await runEdgePipeline(reportId, deps);
  return jsonResponse(result, 200);
}
