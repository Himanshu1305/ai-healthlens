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
import { flagOn } from "@/lib/flags";
import { removeReportFiles } from "@/lib/storage/intake-files";

/** One row of the wait-screen value list (switch early_values). */
export interface PreviewRow {
  band?: string;
  name: string;
  value: string;
  unit: string | null;
  range: string | null;
  flag: string;
}

/** The values exactly as read and flagged — no interpretation. Max 80 rows. */
export function buildPreview(matches: ParameterMatch[]): PreviewRow[] {
  const fmt = (n: number | null) => (n === null || !Number.isFinite(n) ? null : String(n));
  return matches.slice(0, 80).map((m) => {
    const lo = fmt(m.refLow);
    const hi = fmt(m.refHigh);
    const range =
      (m as { printedRangeText?: string }).printedRangeText ||
      (lo && hi ? `${lo} – ${hi}` : lo ? `> ${lo}` : hi ? `< ${hi}` : null);
    const band =
      m.canonicalValue !== null && Number.isFinite(m.canonicalValue)
        ? middleBandFor(m.flag, m.canonicalValue, (m as { printedRangeText?: string }).printedRangeText)
        : null;
    return {
      name: (m.canonicalName || m.rawName || "").slice(0, 80),
      value: ((m as { valueText?: string | null }).valueText || m.rawValue || "").slice(0, 40),
      unit: m.unit || null,
      range: range ? range.slice(0, 120) : null,
      flag: band ? (m.flag === "high" ? "borderline_high" : "borderline_low") : m.flag,
      ...(band ? { band: band.slice(0, 40) } : {}),
    };
  });
}

/** Printed only in made-up benchmark PDFs (never in a real lab report). */
export const BENCH_LOW_THINKING_MARKER = "RMR-BENCH-READING-LOW";
/** 31 Dec 2026 — made-up benchmark PDFs that test low thinking on the EXPLANATION. */
export const BENCH_EXPLAIN_LOW_MARKER = "RMR-BENCH-EXPLAIN-LOW";
import type {
  ReportStatus,
  ParameterMatch,
  OcrResult,
  AnalysisOutput,
  CandidateRow,
} from "@/lib/types";
import { decrypt, encrypt, isEncrypted } from "@/lib/crypto/fields";
import { middleBandFor } from "@/lib/results/bands";
import { extractPdfText } from "@/supabase/functions/_shared/pdf-text";
import {
  extractReportDate,
  extractLabName,
  sanitizeLabName,
  extractPatientName,
  extractAgeSex,
  ageToBand,
  parseAgeYears,
  normalizeSexPrinted,
  bandMidpointAge,
  parseDateToken,
} from "@/supabase/functions/_shared/report-meta";
import {
  extractFromImage,
  type VisionExtraction,
} from "@/supabase/functions/_shared/vision-extract";
import { extractCandidateRows, normalizeUnit, parseNumeric } from "@/lib/pipeline/extract";
import { extractStructuredRows, scrubForExtraction } from "@/lib/pipeline/structured-candidates";
import { compareReaders } from "@/lib/pipeline/shadow-compare";
import { sanitizeUnit } from "@/lib/results/unit";
import { canonicalizeRows, type Region } from "@/lib/pipeline/canonicalize";
import { makeNameResolver, type NameResolver } from "@/lib/parameters/ai-resolve";
import { dedupeMatches } from "@/lib/pipeline/dedupe";
import { collectLabComments, type LabComment } from "@/lib/pipeline/lab-comments";
import {
  checkLabReportStructure,
  imageHeuristicGate,
  type GateResult,
} from "@/supabase/functions/_shared/document-gate";
import { periodMonth } from "@/lib/pdf/metering";
import { analyzeReport, estimateCost } from "@/lib/ai/index";
import { storeResults } from "@/lib/pipeline/store";
import { sendCompletionEmails } from "@/lib/pipeline/notify";
import { hasLongitudinalConsent } from "@/lib/pipeline/store";
import { narrativeHint } from "@/lib/documents/detect";
import { redactNarrative } from "@/lib/documents/redact";
import { isEmptyExplanation, validateExplanation } from "@/lib/documents/validate";
import { documentsAvailable, storeDocument } from "@/lib/documents/store";
import { explainDocument, transcribeDocument, type ExplainCall, type TranscribeCall } from "@/lib/documents/explain";
import { isDocumentType } from "@/lib/documents/types";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";
import { MAX_IMAGE_BYTES, pageNumberFromName } from "@/lib/upload/validation";

// `document_type` (Phase 4) is the new terminal failure state for an upload that
// is not a blood/urine lab report — DISTINCT from ocr/extraction/analysis so the
// UI can show a calm, honest, document-specific message.
export type FailureStage =
  | "ocr"
  | "extraction"
  | "analysis"
  | "pipeline"
  | "document_type";

export type InputKind = "pdf" | "image" | "unsupported";

const IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Thrown when the document gate rejects an upload as not-a-lab-report. Carries
 * the gate result (signals, for a PII-free log) and which path rejected it. It is
 * caught distinctly from a genuine OCR/transcription failure so the report ends in
 * `failed('document_type')`, not `failed('ocr')`.
 */
export class DocumentGateRejection extends Error {
  constructor(
    public gate: GateResult | { signals: string[] },
    public kind: "pdf" | "image",
    public tier: "structure" | "image_heuristic",
  ) {
    super("document_gate_rejected");
    this.name = "DocumentGateRejection";
  }
}

/**
 * Classify an uploaded file by mime type (preferred) with a filename-extension
 * fallback (some clients send an empty or octet-stream mime). HEIC/HEIF and any
 * other type are `unsupported` — the pipeline fails them cleanly rather than
 * feeding an unreadable file into either path.
 */
export function classifyInput(mimeType: string | null | undefined, filename?: string): InputKind {
  const mt = (mimeType ?? "").toLowerCase().split(";")[0].trim();
  const name = (filename ?? "").toLowerCase();
  if (mt === "application/pdf" || /\.pdf$/.test(name)) return "pdf";
  if (IMAGE_MIME.has(mt) || /\.(jpe?g|png|webp)$/.test(name)) return "image";
  // heic/heif (and everything else) → unsupported.
  return "unsupported";
}

/**
 * Convert Gemini vision rows into the pipeline's CandidateRow shape — the point
 * where the image path CONVERGES with the PDF path. Unreadable rows carry no
 * usable value and are DROPPED (never guessed, T5); everything downstream
 * (canonicalisation, code-computed flags, dedupe, PII stripping, analysis) is
 * then identical to the PDF path.
 */
export function visionRowsToCandidates(rows: VisionExtraction["rows"]): CandidateRow[] {
  const out: CandidateRow[] = [];
  rows.forEach((r, i) => {
    if (r.unreadable) return; // never attribute a guessed value
    const name = (r.rawName ?? "").trim();
    if (!name) return;
    // Parity with the PDF path (RANGES Phase 3B): strip any band label the model
    // folded into the unit, and carry the verbatim range text for ref_text.
    const unit = sanitizeUnit(normalizeUnit(r.unit ?? ""));
    const low = r.printedRangeLow;
    const high = r.printedRangeHigh;
    const qualityFlags: string[] = [];
    if (!unit) qualityFlags.push("missing_unit");
    if (low == null && high == null) qualityFlags.push("missing_range");
    if (parseNumeric(r.rawValue) === null) qualityFlags.push("value_not_numeric");
    out.push({
      rawName: name,
      rawValue: (r.rawValue ?? "").trim(),
      unit,
      printedRangeLow: low == null ? undefined : low,
      printedRangeHigh: high == null ? undefined : high,
      printedRangeText: (r.printedRangeText ?? "").trim() || undefined,
      confidence: 1,
      sourceLocation: `vision:${i}`,
      qualityFlags,
    });
  });
  return out;
}

/**
 * Reconstruct a plain-text blob from a vision transcription so the SAME
 * `checkLabReportStructure` used for PDFs can run on the image path (Phase 3.2).
 * Rebuilds unit + printed-range tokens ("13.0 - 17.0", "< 100") from the parsed
 * fields so the structural signals are visible to the detector.
 */
export function visionExtractionToText(extraction: VisionExtraction): string {
  const lines: string[] = [];
  if (extraction.labName) lines.push(extraction.labName);
  for (const row of extraction.rows) {
    const low = row.printedRangeLow;
    const high = row.printedRangeHigh;
    const range =
      low != null && high != null
        ? `${low} - ${high}`
        : low != null
          ? `> ${low}`
          : high != null
            ? `< ${high}`
            : "";
    lines.push(
      [row.rawName, row.rawValue, row.unit ?? "", range].filter(Boolean).join(" "),
    );
  }
  return lines.join("\n");
}

interface ReviewCandidates {
  matches: ParameterMatch[];
  visionUsage?: VisionExtraction["usage"] | null;
  /** Task 9B — qualitative morphology comments, preserved across a review pause. */
  labComments?: LabComment[];
}

interface ReportRow {
  id: string;
  owner_id: string | null;
  member_id: string | null;
  report_type: string;
  status: ReportStatus;
  age_band?: string | null;
  sex?: string | null;
  review_candidates?: ReviewCandidates | null;
}

interface DownloadedFile {
  buffer: Uint8Array;
  path: string;
  mimeType: string;
  filename: string;
}

export interface PipelineDeps {
  getSupabase?: () => SupabaseClient;
  /** Total time this run may take before it must finish or fail (tests shorten it). */
  budgetMs?: number;
  /** Single-file download (kept for the existing single-image / PDF tests). */
  download?: (supabase: SupabaseClient, report: ReportRow) => Promise<DownloadedFile>;
  /** Multi-page download — all pages of a report, in capture order. */
  downloadAll?: (supabase: SupabaseClient, report: ReportRow) => Promise<DownloadedFile[]>;
  extractPdf?: typeof extractPdfText;
  vision?: typeof extractFromImage;
  extract?: typeof extractCandidateRows;
  /** Layer 1+2 (structured extraction). Injected in tests; skipped for tests that
   *  drive the deterministic regex path via a custom extract/extractPdf. */
  structured?: typeof extractStructuredRows;
  canonicalize?: typeof canonicalizeRows;
  /** Last-step AI name resolver (cached, dictionary-constrained). Production default only. */
  nameResolver?: NameResolver;
  analyze?: typeof analyzeReport;
  store?: typeof storeResults;
  notify?: typeof sendCompletionEmails;
  /** Non-lab documents. Production default only, like `structured`. */
  explain?: ExplainCall;
  transcribe?: TranscribeCall;
  /** Overrides the shared-secret check (for tests). */
  internalSecret?: string;
  region?: Region;
  referenceYear?: number;
  /**
   * 'extract' (default) runs OCR→extraction and either completes (PDF) or pauses
   * at 'review' (image). 'analyze' resumes a review-paused report: it reads the
   * (user-confirmed) candidates and runs the single analysis call to completion.
   */
  stage?: "extract" | "analyze";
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

/**
 * Locate + download EVERY intake file for a report, in capture order. A report is
 * one PDF, or one photo, or several photos (`page-NN__…`). The `page-NN__` prefix
 * sorts pages into capture order; older single-file reports (no prefix) sort as
 * page 0 and are unaffected.
 */
async function defaultDownloadAll(
  supabase: SupabaseClient,
  report: ReportRow,
): Promise<DownloadedFile[]> {
  const prefix = report.owner_id ?? "anon";
  const folder = `${prefix}/${report.id}`;
  const { data: files, error } = await supabase.storage.from("intake").list(folder);
  if (error || !files || files.length === 0) throw new Error(`intake_missing:${report.id}`);
  const ordered = [...files].sort((a, b) => {
    const pa = pageNumberFromName(a.name);
    const pb = pageNumberFromName(b.name);
    return pa !== pb ? pa - pb : a.name.localeCompare(b.name);
  });
  const out: DownloadedFile[] = [];
  for (const file of ordered) {
    const path = `${folder}/${file.name}`;
    const { data: blob, error: dErr } = await supabase.storage.from("intake").download(path);
    if (dErr || !blob) throw new Error(`intake_download_failed:${report.id}`);
    const buffer = new Uint8Array(await blob.arrayBuffer());
    const mimeType =
      (typeof (blob as { type?: string }).type === "string" && (blob as { type?: string }).type) ||
      (file as { metadata?: { mimetype?: string } }).metadata?.mimetype ||
      "";
    out.push({ buffer, path, mimeType, filename: file.name });
  }
  return out;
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
  extracted?: { ageBand: string | null; sex: string | null },
): Promise<SanitizeInput> {
  // Phase 4 — the age BAND + sex extracted from the report feed the frozen
  // pii-strip allowlist. We pass a BAND-MIDPOINT year of birth (never the exact
  // age, which is never stored), which the allowlist re-bands for the AI. A linked
  // family member (explicit user-entered data) always takes precedence.
  const refYear = referenceYear ?? new Date().getFullYear();
  const midAge = bandMidpointAge(extracted?.ageBand ?? null);
  const base: SanitizeInput = {
    reportType: report.report_type,
    referenceYear,
    yearOfBirth: midAge === null ? undefined : refYear - midAge,
    sex: extracted?.sex ?? undefined,
  };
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
    // Member data (exact year_of_birth) wins when present; else fall back to the
    // report-extracted band midpoint.
    yearOfBirth: member.year_of_birth ?? base.yearOfBirth,
    sex: member.sex ?? base.sex,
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
  // EXTRACTION2 — a QUALITATIVE result (serology "Non-Reactive", urine "Nil",
  // blood group "B Positive") has no numeric value/range/unit but is a real
  // result. The structured extractor flags it "qualitative" and carries the
  // printed text in rawValue; keep it so it is never silently dropped (a dropped
  // test is the worst failure mode). A qualitative row with no text is still noise.
  const isQualitative =
    (m.qualityFlags ?? []).includes("qualitative") && !!(m.rawValue && m.rawValue.trim());
  return isQualitative || (hasValue && hasRange && hasUnit);
}

/** Generate + cache Tier-2 one-liners for unknown names (max 12, in parallel). */
async function prewarmFallbacks(supabase: SupabaseClient, rawNames: string[]): Promise<void> {
  const names = [...new Set(rawNames.map((n) => (n ?? "").trim()).filter((n) => n && n.length <= 120))].slice(0, 12);
  if (names.length === 0) return;
  const { getCachedFallback, setCachedFallback } = await import("@/lib/parameters/fallback-cache");
  const { generateParameterFallback } = await import("@/lib/parameters/generate-fallback");
  await Promise.all(
    names.map(async (name) => {
      if (await getCachedFallback(supabase, name)) return;
      const d = await generateParameterFallback(name);
      if (d) await setCachedFallback(supabase, name, d);
    }),
  );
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
/** 31 Dec 2026 — the Edge Function is stopped at ~150 s. A run must finish (or
 *  fail cleanly, refunding the credit) before then, or the report would stay
 *  "analyzing" for ever. */
export const EDGE_BUDGET_MS = 140_000;
/** Time kept back after the explanation, for storing the results. */
const STORE_RESERVE_MS = 8_000;
/** A second (full) explanation attempt is only tried with at least this left. */
const RETRY_MIN_MS = 60_000;

export function withDeadline<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`deadline: no answer within ${Math.round(ms / 1000)} s`)), Math.max(0, ms));
  });
  return Promise.race([p, limit]).finally(() => clearTimeout(timer));
}

export async function runEdgePipeline(
  reportId: string,
  deps: PipelineDeps = {},
): Promise<PipelineResult> {
  const supabase = (deps.getSupabase ?? defaultGetSupabase)();
  const region: Region = deps.region ?? "IN";
  const stage = deps.stage ?? "extract";

  const { data: report } = await supabase
    .from("reports")
    .select("id, owner_id, member_id, report_type, status, age_band, sex, review_candidates")
    .eq("id", reportId)
    .maybeSingle();

  if (!report) return { skipped: true, status: "not_found" };

  const r = report as ReportRow;
  // Idempotency guard. In the default 'extract' stage only a queued report is
  // processed. In the 'analyze' resume stage only a review-paused report is
  // admitted — both protect against a double-delivered webhook / retrigger.
  if (stage === "extract" && r.status !== "queued") {
    return { skipped: true, status: r.status };
  }
  if (stage === "analyze" && r.status !== "review") {
    return { skipped: true, status: r.status };
  }

  const setStatus = async (status: ReportStatus) => {
    await supabase.from("reports").update({ status }).eq("id", reportId);
  };
  // 31 Dec 2026 — step timings (ms) and the reading call's usage, so the stored
  // cost covers every AI call and slow steps are visible in the database.
  const t0 = Date.now();
  const budgetMs = deps.budgetMs ?? EDGE_BUDGET_MS;
  const timeLeft = () => budgetMs - (Date.now() - t0);
  /** 31 Dec 2026 — set when the PDF carries the explanation benchmark marker. */
  let benchExplainLow = false;
  const stageMs: Record<string, number> = {};
  let lastMark = t0;
  const mark = (name: string) => {
    const now = Date.now();
    stageMs[name] = (stageMs[name] ?? 0) + (now - lastMark);
    lastMark = now;
  };
  const readingUsage = { tokensIn: 0, tokensOut: 0, attempts: 0 };
  let servedModel: string | undefined;
  const fail = async (stage: FailureStage): Promise<PipelineResult> => {
    await supabase
      .from("reports")
      .update({ status: "failed", failure_stage: stage })
      .eq("id", reportId);
    try {
      await supabase.from("reports").update({ preview: null }).eq("id", reportId);
    } catch {
      /* column may not exist yet */
    }
    // Refund any usage credit already metered for this report.
    await supabase.from("usage_events").delete().eq("report_id", reportId);
    // Jan 2027 — a failed report keeps no file (privacy policy: files are deleted
    // within seconds). Best-effort; the hourly sweep catches anything missed.
    if (!deps.download && !deps.downloadAll) {
      try {
        const { data: r } = await supabase.from("reports").select("owner_id").eq("id", reportId).maybeSingle();
        await removeReportFiles(supabase, (r as { owner_id: string | null } | null)?.owner_id ?? null, reportId);
      } catch {
        /* never let clean-up change the failure result */
      }
    }
    return { ok: false, status: "failed", failure_stage: stage };
  };

  const doExtractPdf = deps.extractPdf ?? extractPdfText;
  const doVision = deps.vision ?? extractFromImage;
  const doExtract = deps.extract ?? extractCandidateRows;
  // LAYER 1+2 (structured extraction + evidence validation) is the PRIMARY PDF path
  // in production. A test that drives the deterministic regex path via a custom
  // extract/extractPdf gets `undefined` here (so the live model call never fires);
  // a test of the structured path injects `structured` explicitly.
  const doStructured: typeof extractStructuredRows | undefined =
    deps.structured ?? (deps.extract || deps.extractPdf ? undefined : extractStructuredRows);
  const doCanon = deps.canonicalize ?? canonicalizeRows;
  // The AI name resolver runs only on the real production path (same rule as the
  // structured extractor): a test that injects extraction never calls a model.
  const nameResolver: NameResolver | undefined =
    deps.nameResolver ??
    (deps.extract || deps.extractPdf || deps.structured || deps.canonicalize || deps.vision || deps.download || deps.downloadAll
      ? undefined
      : makeNameResolver(supabase));
  // Non-lab document explanation: same rule as the structured extractor — a test
  // that injects extraction never reaches a model unless it injects these too.
  const injected = !!(deps.extract || deps.extractPdf || deps.vision || deps.download || deps.downloadAll);
  const doExplain: ExplainCall | undefined = deps.explain ?? (injected ? undefined : explainDocument);
  const doTranscribe: TranscribeCall | undefined =
    deps.transcribe ?? (injected ? undefined : transcribeDocument);
  const doAnalyze = deps.analyze ?? analyzeReport;
  const doStore = deps.store ?? storeResults;
  const doNotify = deps.notify ?? sendCompletionEmails;
  // Multi-page download. A test that injects the single-file `download` is wrapped
  // into a one-element array, so every existing single-image / PDF test is
  // unchanged; `downloadAll` (or the default) supplies the multi-page path.
  const singleDownload = deps.download;
  const downloadAll: (sb: SupabaseClient, rr: ReportRow) => Promise<DownloadedFile[]> =
    deps.downloadAll ??
    (singleDownload
      ? async (sb, rr) => [await singleDownload(sb, rr)]
      : defaultDownloadAll);

  // Delete the intake file — belt-and-suspenders with the bucket TTL. A deletion
  // failure never fails the pipeline.
  const deleteIntake = async (path: string) => {
    try {
      await supabase.storage.from("intake").remove([path]);
    } catch (err) {
      console.error(`[edge] intake delete failed report=${reportId}: ${(err as Error)?.message}`);
    }
  };

  // Captured after download so a document-gate rejection can delete the file(s)
  // it is refusing to process — a rejected upload keeps nothing.
  let intakePaths: string[] = [];

  /**
   * Terminal handler for a document-gate rejection (Phase 4). Sets
   * failed('document_type'), refunds any metered credit (there is none at OCR
   * stage — belt-and-suspenders), records ONE PII-free `report_rejected`
   * usage_event for founder visibility, and deletes the intake file. The
   * free-tier count reads the reports table (`.neq status failed`), NEVER
   * usage_events, so a rejection can never count toward the 2-report limit.
   */
  const failDocumentType = async (): Promise<PipelineResult> => {
    await supabase
      .from("reports")
      .update({ status: "failed", failure_stage: "document_type" })
      .eq("id", reportId);
    await supabase.from("usage_events").delete().eq("report_id", reportId);
    try {
      await supabase.from("usage_events").insert({
        user_id: r.owner_id,
        kind: "report_rejected",
        report_id: reportId,
        period_month: periodMonth(),
      });
    } catch (err) {
      console.error(
        `[edge] rejection meter failed report=${reportId}: ${(err as Error)?.message}`,
      );
    }
    for (const p of intakePaths) await deleteIntake(p);
    return { ok: false, status: "failed", failure_stage: "document_type" };
  };

  /**
   * The single analysis call + storage + completion. Shared by the PDF direct
   * path and the image REVIEW-resume path. The PII-safe payload is built by the
   * frozen allowlist inside analyzeReport — the patient name is never in `matches`
   * or `ctx`. Metadata columns are written BEFORE this runs; here we add the
   * analysis, fold vision tokens into the totals, clear the transient candidates,
   * complete, and fire the post-completion emails.
   */
  const analyzeAndComplete = async (
    matches: ParameterMatch[],
    ctxMeta: { ageBand: string | null; sex: string | null },
    visionUsage: VisionExtraction["usage"] | null | undefined,
    labComments: LabComment[] = [],
  ): Promise<PipelineResult> => {
    mark("pre_analysis");
    // 31 Dec 2026 (switch early_values) — the values, readable while the
    // explanation is written. Cleared when the report completes or fails.
    if (!deps.analyze && (await flagOn(supabase, "early_values", false))) {
      try {
        await supabase.from("reports").update({ preview: buildPreview(matches) }).eq("id", reportId);
      } catch {
        /* the wait screen simply shows no values */
      }
    }
    await setStatus("analyzing");
    let analysis;
    try {
      const ctx = await buildContext(supabase, r, deps.referenceYear, ctxMeta);
      // 31 Dec 2026 — slim output (flag slim_analysis, default on): the model
      // writes only what the results page shows. Off → the full v3 output.
      const slim = deps.analyze ? false : await flagOn(supabase, "slim_analysis", true);
      // 31 Dec 2026 — low thinking on the explanation: benchmark PDFs only, until
      // proven (switch explanation_low_thinking turns it on for everyone).
      const explainLow =
        !deps.analyze &&
        ((await flagOn(supabase, "explanation_low_thinking", false)) ||
          (benchExplainLow && (await flagOn(supabase, "explanation_low_thinking_bench", false))));
      if (explainLow) stageMs.explanation_low_thinking = 1;
      try {
        analysis = await withDeadline(
          doAnalyze(matches, ctx, 1, region, {
            referenceYear: deps.referenceYear,
            slim,
            ...(explainLow ? { thinking: "low" as const } : {}),
          }),
          timeLeft() - STORE_RESERVE_MS,
        );
      } catch (slimErr) {
        if (!slim) throw slimErr;
        if (timeLeft() < RETRY_MIN_MS) throw slimErr;
        // Safety net: a slim answer that fails its checks never fails the
        // report — fall back to the full v3 output once.
        console.warn(`[edge] slim analysis failed report=${reportId}: ${(slimErr as Error)?.message}; retrying full`);
        stageMs.slim_failed = 1;
        analysis = await withDeadline(
          doAnalyze(matches, ctx, 1, region, { referenceYear: deps.referenceYear }),
          timeLeft() - STORE_RESERVE_MS,
        );
      }
      mark("explanation");
    } catch (err) {
      console.error(`[edge] analysis failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("analysis");
    }

    // Task 9B (Option B): carry qualitative morphology comments to the doctor PDF
    // only. They are never in report_parameters, so no patient surface shows them.
    const analysisOutput = {
      ...(analysis.output as AnalysisOutput),
      ...(labComments.length ? { labComments } : {}),
    } as AnalysisOutput;

    await doStore(supabase, {
      reportId,
      ownerId: r.owner_id,
      matches,
      analysisOutput,
      modelUsed: analysis.meta.model_used,
      tokensIn: analysis.meta.tokens_in,
      tokensOut: analysis.meta.tokens_out,
      costUsd: analysis.meta.cost_usd,
      promptVersion: analysis.promptVersion,
      geminiKeyUsed: analysis.meta.gemini_key_used,
    });

    mark("store");
    const totalTokensIn = analysis.meta.tokens_in + (visionUsage?.tokensIn ?? 0) + readingUsage.tokensIn;
    const totalTokensOut = analysis.meta.tokens_out + (visionUsage?.tokensOut ?? 0) + readingUsage.tokensOut;
    const visionCost = visionUsage
      ? estimateCost("gemini-flash", visionUsage.tokensIn, visionUsage.tokensOut)
      : 0;
    // 31 Dec 2026 — the reading (structured extraction) call is part of the cost
    // too; before this only the explanation was counted. (Photos read through the
    // vision call, which is already counted as visionUsage.)
    const readingCost = estimateCost("gemini-flash", readingUsage.tokensIn, readingUsage.tokensOut);
    await supabase
      .from("reports")
      .update({
        tokens_in: totalTokensIn,
        tokens_out: totalTokensOut,
        cost_usd: analysis.meta.cost_usd + visionCost + readingCost,
        // Clear the transient candidates — the final rows now live in
        // report_parameters; no duplicate health data is retained.
        review_candidates: null,
      })
      .eq("id", reportId);
    // Timings + served model: own update, so a missing column (before migration
    // 0039) can never block completing the report.
    try {
      await supabase
        .from("reports")
        .update({
          stage_ms: { ...stageMs, total: Date.now() - t0, reading_attempts: readingUsage.attempts },
          preview: null,
          model_version: analysis.meta.model_version ?? servedModel ?? null,
        })
        .eq("id", reportId);
    } catch {
      /* best effort */
    }

    await setStatus("complete");

    try {
      await doNotify(supabase, { id: r.id, owner_id: r.owner_id }, matches);
    } catch (err) {
      console.error(`[edge] onComplete emails failed report=${reportId}: ${(err as Error)?.message}`);
    }
    // Dec 2026 — write the one-line explanation for every still-unrecognised test
    // NOW (cached by name), so the results page opens complete instead of showing
    // a placeholder while the browser waits ~10s per test. Production path only;
    // best effort — a failure never touches the finished report.
    if (nameResolver) {
      try {
        await prewarmFallbacks(supabase, matches.filter((m) => !m.parameterId).map((m) => m.rawName));
      } catch (err) {
        console.warn(`[edge] fallback prewarm failed report=${reportId}: ${(err as Error)?.message}`);
      }
    }
    return { ok: true, status: "complete" };
  };

  /**
   * Discharge summary / prescription / scan report. Returns null when this is
   * not one (the caller carries on exactly as before). Only redacted text goes
   * to the model; the text and the response are never logged.
   */
  const explainAsDocument = async (
    text: string,
    looksLikeLab: boolean,
    meta: { inputKind: "pdf" | "image"; tokensIn: number; tokensOut: number },
  ): Promise<PipelineResult | null> => {
    if (!doExplain || !narrativeHint(text, looksLikeLab)) return null;
    // Migration 0035 not applied yet → behave exactly as before.
    if (!(await documentsAvailable(supabase))) return null;

    const { clean, names } = redactNarrative(text, extractPatientName(text));
    await setStatus("analyzing");
    let response;
    try {
      response = await doExplain(clean);
    } catch (err) {
      console.error(`[edge] document explain failed report=${reportId}: ${(err as Error)?.name}`);
      // A lab-shaped document can still take the lab path; otherwise it is retryable.
      return looksLikeLab ? null : await fail("analysis");
    }
    const docType = (response.json as { doc_type?: unknown } | null)?.doc_type;
    if (!isDocumentType(docType)) return null; // lab report or something else

    const explanation = validateExplanation(response.json, docType, clean, names);
    if (isEmptyExplanation(explanation)) {
      return looksLikeLab ? null : await fail("analysis");
    }

    try {
      await storeDocument(supabase, reportId, docType, explanation);
    } catch (err) {
      console.error(`[edge] document store failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("analysis");
    }

    const tokensIn = meta.tokensIn + response.tokensIn;
    const tokensOut = meta.tokensOut + response.tokensOut;
    // No patient name is kept for a document — only the date and lab/hospital.
    await supabase
      .from("reports")
      .update({
        report_date: extractReportDate(text),
        lab_name: extractLabName(text),
        panel_summary: [],
        input_kind: meta.inputKind,
        model_used: response.model,
        tokens_in: tokensIn,
        tokens_out: tokensOut,
        cost_usd: estimateCost("gemini-flash", tokensIn, tokensOut),
      })
      .eq("id", reportId);
    // Same metering + audit rules as a lab report (lib/pipeline/store.ts).
    if (r.owner_id && (await hasLongitudinalConsent(supabase, r.owner_id))) {
      await supabase.from("usage_events").insert({
        user_id: r.owner_id,
        kind: "report_analysis",
        report_id: reportId,
        period_month: periodMonth(),
      });
    }
    await supabase.from("audit_log").insert({
      user_id: r.owner_id,
      action: "report_analyzed",
      table_name: "reports",
      target_id: reportId,
      metadata: { model: response.model, doc_type: docType },
    });
    await setStatus("complete");
    console.log(`[edge] document explained report=${reportId} type=${docType}`);
    return { ok: true, status: "complete" };
  };

  /**
   * Photos the lab path could not read: transcribe each page (the image goes to
   * the model, as in the lab photo path), then explain the redacted text.
   */
  const explainPhotos = async (files: DownloadedFile[]): Promise<PipelineResult | null> => {
    if (!doTranscribe || !doExplain) return null;
    if (!(await documentsAvailable(supabase))) return null;
    const pages: string[] = [];
    let tokensIn = 0;
    let tokensOut = 0;
    for (const file of files) {
      if (file.buffer.byteLength > MAX_IMAGE_BYTES) continue;
      if (!imageHeuristicGate(file.buffer, file.mimeType).ok) continue;
      try {
        const t = await doTranscribe(file.buffer, file.mimeType);
        pages.push(t.text);
        tokensIn += t.tokensIn;
        tokensOut += t.tokensOut;
      } catch (err) {
        console.error(`[edge] document transcription failed report=${reportId}: ${(err as Error)?.name}`);
      }
    }
    const result = await explainAsDocument(pages.join("\n"), false, {
      inputKind: "image",
      tokensIn,
      tokensOut,
    });
    if (result) for (const f of files) await deleteIntake(f.path);
    return result;
  };

  // RESUME (Phase 9): a review-paused report whose user has confirmed/corrected the
  // candidates. Skip OCR/extraction entirely — run the single analysis call on the
  // (already code-flagged) candidates. Flags were recomputed in code on any
  // correction by the confirm route; the frozen flagging still owns them (9.4).
  if (stage === "analyze") {
    const rc = r.review_candidates;
    const matches = rc?.matches ?? [];
    if (!matches.length) {
      console.error(`[edge] analyze stage with no candidates report=${reportId}`);
      return await fail("extraction");
    }
    return await analyzeAndComplete(
      matches,
      { ageBand: r.age_band ?? null, sex: r.sex ?? null },
      rc?.visionUsage ?? null,
      rc?.labComments ?? [],
    );
  }

  try {
    // --- OCR: local PDF text extraction OR Gemini vision, chosen by mime type.
    // The image path (call 1) is the ONLY place PII (name/phone/doctor) is seen;
    // it is transcription only. After we have CandidateRows, the two paths
    // CONVERGE and everything downstream is identical.
    await setStatus("ocr");
    let rows: CandidateRow[];
    let reportDate: string | null = null;
    let labName: string | null = null;
    let patientName: string | null = null;
    // Phase 4 — age BAND (never exact) + sex, extracted from the report itself.
    // Absent means null (skipped), never inferred.
    let ageBand: string | null = null;
    let sex: string | null = null;
    let inputKind: "pdf" | "image" = "pdf";
    let visionUsage: VisionExtraction["usage"] | undefined;

    try {
      const files = await downloadAll(supabase, r);
      if (files.length === 0) throw new Error(`intake_missing:${reportId}`);
      intakePaths = files.map((f) => f.path);
      // A report is homogeneous: one PDF, or one-or-more images (the client only
      // allows a multi-file set of images). Classify by the first file.
      const kind = classifyInput(files[0].mimeType, files[0].filename);

      if (kind === "pdf") {
        inputKind = "pdf";
        // 7.5 — PDFs are UNCHANGED. A multi-page PDF is already one file; the
        // multi-image path never applies here.
        const file = files[0];
        const extracted = await doExtractPdf(file.buffer);
        if (!extracted.rawText || extracted.rawText.trim().length === 0) {
          // A scanned/imaged PDF yields no text — fail cleanly with a real reason.
          throw new Error(`no_text_extracted:${reportId}`);
        }
        // DOCUMENT GATE (Phase 2) — runs on the FREE unpdf text, BEFORE
        // canonicalisation and BEFORE any Gemini call. A non-lab-report PDF is
        // rejected here at ZERO AI cost. `low` confidence is a PASS (1.3).
        const gate = checkLabReportStructure(extracted.rawText);
        // Non-lab documents (0035). Lab reports fall straight through.
        if (narrativeHint(extracted.rawText, gate.isLabReport)) {
          // Text is in memory; the file goes BEFORE any model call, as below.
          await deleteIntake(file.path);
          const explained = await explainAsDocument(extracted.rawText, gate.isLabReport, {
            inputKind: "pdf",
            tokensIn: 0,
            tokensOut: 0,
          });
          if (explained) return explained;
        }
        if (!gate.isLabReport) {
          throw new DocumentGateRejection(gate, "pdf", "structure");
        }
        // Metadata parsed IN CODE (never by AI). Phase 3.8: name from PDFs too.
        reportDate = extractReportDate(extracted.rawText);
        labName = extractLabName(extracted.rawText);
        patientName = extractPatientName(extracted.rawText);
        // Age band (exact age discarded at extraction) + sex, from the text.
        const as = extractAgeSex(extracted.rawText);
        ageBand = as.ageBand;
        sex = as.sex;
        await deleteIntake(file.path);
        const ocr: OcrResult = { rawText: extracted.rawText, pages: [], avgConfidence: 1 };
        // LAYER 0 → 1 → 2 → (4 fallback). Scrub PII from the raw text BEFORE the
        // model call (X1), run schema-constrained extraction + evidence validation,
        // and fall through to the regex parser only if nothing survives (X6).
        let structuredRows: CandidateRow[] | null = null;
        if (doStructured) {
          try {
            const scrubbed = scrubForExtraction(extracted.rawText, patientName);
            mark("pdf_text");
            // 31 Dec 2026 — low thinking on the reading call is being tested: it
            // runs only for benchmark reports (a marker printed in the made-up
            // test PDFs) unless the reading_low_thinking switch is turned on for
            // everyone. Real reports keep the default until it is proven.
            const lowThinking =
              !deps.structured &&
              ((await flagOn(supabase, "reading_low_thinking", false)) ||
                (scrubbed.includes(BENCH_LOW_THINKING_MARKER) && (await flagOn(supabase, "reading_low_thinking_bench", false))));
            if (lowThinking) stageMs.reading_low_thinking = 1;
            benchExplainLow = scrubbed.includes(BENCH_EXPLAIN_LOW_MARKER);
            structuredRows = await doStructured(scrubbed, undefined, (u) => {
              readingUsage.tokensIn += u.tokensIn;
              readingUsage.tokensOut += u.tokensOut;
              readingUsage.attempts += 1;
              if (u.modelVersion) servedModel = u.modelVersion;
            }, {
              ...(lowThinking ? { thinking: "low" as const } : {}),
              pages: (extracted.perPageText ?? []).map((pg) => scrubForExtraction(pg, patientName)),
            });
            mark("reading");
          } catch (sErr) {
            console.error(`[extract2] structured path threw report=${reportId}: ${(sErr as Error)?.message}`);
            structuredRows = null;
          }
        }
        if (structuredRows && structuredRows.length > 0) {
          rows = structuredRows;
          console.log(`[extract2][path=structured] report=${reportId} rows=${rows.length}`);
          // 1 Jan 2027 — SHADOW TEST: the free reader runs beside the AI (no cost,
          // a few ms) and the comparison is stored. Users see nothing of it.
          if (!deps.structured && (await flagOn(supabase, "free_reader_shadow", false))) {
            try {
              const s0 = Date.now();
              const free = extractCandidateRows(ocr);
              const shadow = compareReaders(structuredRows, free, extracted.rawText, Date.now() - s0);
              await supabase.from("reports").update({ shadow_compare: shadow }).eq("id", reportId);
            } catch (e) {
              console.warn(`[shadow] compare failed report=${reportId}: ${(e as Error)?.message}`);
            }
          }
        } else {
          rows = doExtract(ocr);
          console.log(`[extract2][path=regex] report=${reportId} rows=${rows.length}`);
        }
      } else if (kind === "image") {
        inputKind = "image";
        try {
          // MULTIPAGE Part B — ONE vision call PER image (one image = one page). Each
          // page is tier-one gated (free) then transcribed; its rows are tagged with
          // the page number and merged. The tier-two structural gate runs ONCE on the
          // MERGED transcription (11.4 — never reject the whole report because a
          // single page happens to be a chart). Each image is deleted immediately
          // after its own transcription (8.6). ONE analysis call for the whole report.
          const perPage: VisionExtraction[] = [];
          const candidateRows: CandidateRow[] = [];
          let usageIn = 0;
          let usageOut = 0;
          let usageModel = "";
          for (let idx = 0; idx < files.length; idx++) {
            const file = files[idx];
            const pageNo = idx + 1;
            const onlyPage = files.length === 1;
            if (file.buffer.byteLength > MAX_IMAGE_BYTES) {
              // A single oversize photo fails cleanly; in a set, skip just that page.
              if (onlyPage) throw new Error(`image_too_large:${file.buffer.byteLength}`);
              await deleteIntake(file.path);
              continue;
            }
            // TIER ONE (3.1) — free heuristic. A single obviously-wrong page in a set
            // is skipped, not fatal (8 edge); the sole page of a single upload being
            // wrong IS a document-type rejection.
            const heuristic = imageHeuristicGate(file.buffer, file.mimeType);
            if (!heuristic.ok) {
              if (onlyPage) {
                throw new DocumentGateRejection(
                  { signals: heuristic.signals },
                  "image",
                  "image_heuristic",
                );
              }
              await deleteIntake(file.path);
              continue;
            }
            // CALL 1 (per page) — Gemini vision, TRANSCRIPTION ONLY (contains PII).
            let extraction: VisionExtraction;
            try {
              extraction = await doVision(file.buffer, file.mimeType);
            } catch (visErr) {
              // A page that cannot be transcribed does not fail the whole report
              // (8 edge) — unless it is the only page.
              if (onlyPage) throw visErr;
              await deleteIntake(file.path);
              continue;
            }
            // Delete this image IMMEDIATELY after its transcription (8.6 / T4).
            await deleteIntake(file.path);
            perPage.push(extraction);
            usageIn += extraction.usage?.tokensIn ?? 0;
            usageOut += extraction.usage?.tokensOut ?? 0;
            usageModel = extraction.usage?.model ?? usageModel;
            // 8.5 — metadata from WHICHEVER page yields it (first non-empty wins),
            // never page one specifically.
            if (!reportDate && extraction.reportDate) {
              reportDate = parseDateToken(extraction.reportDate);
            }
            if (!labName && extraction.labName) {
              labName = sanitizeLabName(extraction.labName);
            }
            if (!patientName && extraction.patientName) patientName = extraction.patientName;
            if (ageBand === null) {
              const ageNum = parseAgeYears(extraction.age);
              if (ageNum !== null) ageBand = ageToBand(ageNum);
            }
            if (!sex) sex = normalizeSexPrinted(extraction.sex);
            // Page-tagged candidate rows (sourcePage → review attribution, Phase 9).
            for (const c of visionRowsToCandidates(extraction.rows)) {
              candidateRows.push({ ...c, sourcePage: pageNo });
            }
          }
          // Every page failed to yield anything — a genuine OCR failure.
          if (perPage.length === 0) throw new Error(`all_pages_unreadable:${reportId}`);
          // TIER TWO (3.2 / 11.4) — the SAME structural check, on the MERGED
          // transcription, BEFORE the single (expensive) analysis call.
          const mergedText = perPage.map(visionExtractionToText).join("\n");
          const visionGate = checkLabReportStructure(mergedText);
          if (!visionGate.isLabReport) {
            throw new DocumentGateRejection(visionGate, "image", "structure");
          }
          visionUsage = { tokensIn: usageIn, tokensOut: usageOut, model: usageModel || "gemini-flash" };
          rows = candidateRows;
        } catch (labErr) {
          // Only "could not read it as a lab report" reaches the document path:
          // never a page the free image heuristic already rejected.
          const notLab =
            labErr instanceof DocumentGateRejection
              ? labErr.tier === "structure"
              : /^vision_extract_failed|^all_pages_unreadable/.test((labErr as Error)?.message ?? "");
          if (notLab) {
            const explained = await explainPhotos(files);
            if (explained) return explained;
          }
          throw labErr;
        }
      } else {
        // HEIC/HEIF or anything else — fail cleanly (the client also blocks these).
        throw new Error(`unsupported_input:${files[0].mimeType || files[0].filename}`);
      }
    } catch (err) {
      if (err instanceof DocumentGateRejection) {
        // Not an OCR failure — the document simply isn't a lab report. PII-free log.
        console.error(
          `[edge] document rejected report=${reportId} kind=${err.kind} tier=${err.tier}: ${err.gate.signals.join(",")}`,
        );
        return await failDocumentType();
      }
      console.error(`[edge] ocr failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("ocr");
    }

    // --- Extraction convergence + canonicalization (+ code-computed flags, T8).
    // Identical for both paths: canonicalise → drop noise → dedupe (a photo of a
    // multi-column report is MORE likely to yield duplicates) → code flags.
    await setStatus("extracting");
    let matches: ParameterMatch[];
    let labComments: LabComment[] = [];
    let panelSummary: string[] = [];
    try {
      // "Get help now" danger limits: only once a doctor has approved them (flag),
      // and never for someone known to be under 18 (the limits are adult limits).
      let criticalLimits = false;
      if (!deps.canonicalize && ageBand !== "under 18" && (await flagOn(supabase, "critical_limits", false))) {
        criticalLimits = true;
        if (report.member_id) {
          const { data: m } = await supabase
            .from("family_members")
            .select("is_minor")
            .eq("id", report.member_id)
            .maybeSingle();
          if (m?.is_minor) criticalLimits = false;
        }
      }
      const allMatches = await doCanon(rows, supabase, region, { resolver: nameResolver, criticalLimits });
      // Collect qualitative morphology comments BEFORE dedupe drops them (9B).
      labComments = collectLabComments(allMatches.filter(keepQualityMatch));
      matches = dedupeMatches(allMatches.filter(keepQualityMatch));
      if (!matches.length) throw new Error("no_parameters_extracted");
      panelSummary = derivePanelSummary(matches);
    } catch (err) {
      console.error(`[edge] extraction failed report=${reportId}: ${(err as Error)?.message}`);
      return await fail("extraction");
    }

    // Store the locally-derived metadata + the ENCRYPTED patient name + the input
    // modality NOW — both the review-pause and the direct-complete paths need it
    // on the report. tokens/cost are added later by analyzeAndComplete.
    await supabase
      .from("reports")
      .update({
        report_date: reportDate,
        lab_name: labName,
        panel_summary: panelSummary,
        patient_name: patientName ? encrypt(patientName) : null,
        // Phase 4 — the age BAND (never the exact age) + sex, or null when absent.
        age_band: ageBand,
        sex,
        input_kind: inputKind,
      })
      .eq("id", reportId);

    // 9.5 — the EXTRACTION REVIEW step applies to IMAGES only. Vision is the least
    // reliable path, so a photographed report PAUSES here for the user to
    // confirm/correct the transcription (the human check against a hallucination)
    // before the final analysis call. PDFs use deterministic unpdf extraction, so
    // forcing a review on every PDF is friction for no safety gain — they go
    // straight to analysis.
    if (inputKind === "image") {
      await supabase
        .from("reports")
        .update({
          review_candidates: { matches, visionUsage: visionUsage ?? null, labComments },
          status: "review",
        })
        .eq("id", reportId);
      return { ok: true, status: "review" };
    }

    return await analyzeAndComplete(matches, { ageBand, sex }, visionUsage, labComments);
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

  let body: { reportId?: string; stage?: "extract" | "analyze" };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "Invalid body" }, 400);
  }
  const reportId = body?.reportId;
  if (!reportId || typeof reportId !== "string") {
    return jsonResponse({ error: "reportId required" }, 400);
  }

  // The confirm-review route re-triggers with stage='analyze' to resume a
  // review-paused report; the INSERT webhook uses the default 'extract'.
  const stage = body?.stage === "analyze" ? "analyze" : deps.stage;
  const result = await runEdgePipeline(reportId, { ...deps, stage });
  return jsonResponse(result, 200);
}
