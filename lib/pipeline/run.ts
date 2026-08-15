/**
 * lib/pipeline/run.ts — the report pipeline orchestrator.
 *
 * queued → ocr → extracting → analyzing → complete | failed
 *
 * Called by the internal process route (and, later, a Cloudflare Queue
 * consumer). Idempotent at the report level: a completed/failed report is a
 * no-op. Every stage failure sets status='failed' + failure_stage=<stage>,
 * refunds any usage credit, and stops — never crashes the process.
 *
 * All stage functions are injectable (deps) so the whole flow is unit-testable
 * without hitting Document AI / Gemini / Storage.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReportStatus } from "@/lib/types";
import { createServiceClient } from "@/lib/supabase/server";
import { getRegion } from "@/lib/region";
import { decrypt, isEncrypted } from "@/lib/crypto/fields";
import { runOcr, deleteIntakeFile, storeOcrSnapshot } from "@/lib/pipeline/ocr";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { canonicalizeRows, type Region } from "@/lib/pipeline/canonicalize";
import { analyzeReport } from "@/lib/ai/index";
import { storeResults } from "@/lib/pipeline/store";
import type { AnalysisOutput, ParameterMatch } from "@/lib/types";
import { buildStoragePath } from "@/lib/upload/validation";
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
  buffer: Buffer;
  mimeType: string;
  path: string;
}

export interface PipelineDeps {
  getSupabase?: () => SupabaseClient;
  download?: (supabase: SupabaseClient, report: ReportRow) => Promise<DownloadedFile>;
  runOcr?: typeof runOcr;
  deleteIntake?: typeof deleteIntakeFile;
  storeSnapshot?: typeof storeOcrSnapshot;
  extract?: typeof extractCandidateRows;
  canonicalize?: typeof canonicalizeRows;
  analyze?: typeof analyzeReport;
  store?: typeof storeResults;
  /** Fired after a successful completion (Phase 7 wires emails here). */
  onComplete?: (
    supabase: SupabaseClient,
    report: ReportRow,
    info: { matches: ParameterMatch[]; output: AnalysisOutput },
  ) => Promise<void> | void;
  region?: Region;
  referenceYear?: number;
}

function mimeFromName(name: string): string {
  const n = name.toLowerCase();
  if (n.endsWith(".pdf")) return "application/pdf";
  if (n.endsWith(".png")) return "image/png";
  if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

/** Locate + download the intake file for a report from the intake bucket. */
async function defaultDownload(
  supabase: SupabaseClient,
  report: ReportRow,
): Promise<DownloadedFile> {
  const prefix = report.owner_id ?? "anon";
  const folder = `${prefix}/${report.id}`;
  const { data: files, error } = await supabase.storage.from("intake").list(folder);
  if (error || !files || files.length === 0) {
    throw new Error(`intake_missing:${report.id}`);
  }
  const file = files[0];
  const path = `${folder}/${file.name}`;
  const { data: blob, error: dErr } = await supabase.storage.from("intake").download(path);
  if (dErr || !blob) throw new Error(`intake_download_failed:${report.id}`);
  const buffer = Buffer.from(await blob.arrayBuffer());
  const mimeType =
    (file.metadata as { mimetype?: string } | null)?.mimetype ?? mimeFromName(file.name);
  return { buffer, mimeType, path };
}

/** Build the de-identified SanitizeInput from the report's member (if any). */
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

function safeDecrypt(v: string): string {
  try {
    return decrypt(v);
  } catch {
    return "";
  }
}

export async function runPipeline(reportId: string, deps: PipelineDeps = {}): Promise<void> {
  const supabase = (deps.getSupabase ?? createServiceClient)();
  const region: Region = deps.region ?? getRegion();

  const { data: report } = await supabase
    .from("reports")
    .select("id, owner_id, member_id, report_type, status")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) throw new Error(`report_not_found:${reportId}`);

  // Idempotency: a terminal report is never reprocessed.
  if (report.status === "complete" || report.status === "failed") return;

  const r = report as ReportRow;
  const setStatus = async (status: ReportStatus) => {
    await supabase.from("reports").update({ status }).eq("id", reportId);
  };
  const fail = async (stage: FailureStage) => {
    await supabase
      .from("reports")
      .update({ status: "failed", failure_stage: stage })
      .eq("id", reportId);
    // Refund any usage credit already metered for this report.
    await supabase.from("usage_events").delete().eq("report_id", reportId);
  };

  const doOcr = deps.runOcr ?? runOcr;
  const doDelete = deps.deleteIntake ?? deleteIntakeFile;
  const doSnapshot = deps.storeSnapshot ?? storeOcrSnapshot;
  const doExtract = deps.extract ?? extractCandidateRows;
  const doCanon = deps.canonicalize ?? canonicalizeRows;
  const doAnalyze = deps.analyze ?? analyzeReport;
  const doStore = deps.store ?? storeResults;
  const download = deps.download ?? defaultDownload;

  try {
    // --- OCR ---
    await setStatus("ocr");
    let file: DownloadedFile;
    let ocr;
    try {
      file = await download(supabase, r);
      ocr = await doOcr({ fileBuffer: file.buffer, mimeType: file.mimeType, reportId });
    } catch (err) {
      console.error(`[pipeline] ocr failed report=${reportId}: ${(err as Error)?.message}`);
      await fail("ocr");
      return;
    }
    // Belt-and-suspenders: delete the original immediately; keep an encrypted snapshot.
    await doDelete(supabase, file.path);
    await doSnapshot(supabase, reportId, ocr.rawText);

    // --- Extraction + canonicalization ---
    await setStatus("extracting");
    let matches;
    try {
      const rows = doExtract(ocr);
      matches = await doCanon(rows, supabase, region);
      if (!matches.length) throw new Error("no_parameters_extracted");
    } catch (err) {
      console.error(`[pipeline] extraction failed report=${reportId}: ${(err as Error)?.message}`);
      await fail("extraction");
      return;
    }

    // --- Analysis ---
    await setStatus("analyzing");
    let analysis;
    try {
      const ctx = await buildContext(supabase, r, deps.referenceYear);
      analysis = await doAnalyze(matches, ctx, ocr.avgConfidence, region, {
        referenceYear: deps.referenceYear,
      });
    } catch (err) {
      console.error(`[pipeline] analysis failed report=${reportId}: ${(err as Error)?.message}`);
      await fail("analysis");
      return;
    }

    // --- Store + complete ---
    await doStore(supabase, {
      reportId,
      ownerId: r.owner_id,
      matches,
      analysisOutput: analysis.output,
      modelUsed: analysis.meta.model_used,
      tokensIn: analysis.meta.tokens_in,
      tokensOut: analysis.meta.tokens_out,
      costUsd: analysis.meta.cost_usd,
      promptVersion: analysis.promptVersion,
    });

    await setStatus("complete");
    try {
      await deps.onComplete?.(supabase, r, { matches, output: analysis.output });
    } catch (err) {
      // Post-completion side effects (emails) never affect the pipeline result.
      console.error(`[pipeline] onComplete hook failed report=${reportId}: ${(err as Error)?.message}`);
    }
  } catch (err) {
    console.error(`[pipeline] unexpected failure report=${reportId}: ${(err as Error)?.message}`);
    await fail("pipeline");
  }
}

// Re-exported so the process route can build the same storage path convention.
export { buildStoragePath };
