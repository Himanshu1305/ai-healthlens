/**
 * supabase/functions/_shared/vision-extract.ts — Gemini VISION transcription of a
 * PHOTOGRAPHED lab report (call 1 of the two-call image sequence).
 *
 * This is TRANSCRIPTION, NEVER interpretation (T5). Gemini reads the numbers off
 * the page and returns them as structured rows; it must not say whether a value
 * is high or low, must not round or convert, and must flag anything it cannot
 * read confidently as `unreadable` rather than guessing. Flags are computed later
 * IN CODE by the frozen flagging path (T2) — the vision output is never trusted
 * to decide a flag.
 *
 * The image (which may contain a name, phone number and doctor's name) is sent
 * ONLY here. The downstream analysis call (call 2) receives an anonymous numeric
 * payload built by the frozen pii-strip allowlist — it never sees the image or
 * the name.
 *
 * Runs inside the Deno Edge Function AND is unit-tested in Node (vitest). The
 * Gemini call is injectable so tests never touch the live API.
 */
import { parseNumeric, parseRange, normalizeUnit } from "@/lib/pipeline/extract";
import { sanitizeUnit } from "@/lib/results/unit";
import { callGeminiVision } from "@/lib/ai/providers/gemini";

export interface VisionRow {
  rawName: string;
  rawValue: string;
  unit: string | null;
  printedRangeLow: number | null;
  printedRangeHigh: number | null;
  /** RANGES Phase 3B — the verbatim transcribed range text, so a banded range
   *  parses AND stores its bands identically to the PDF path. */
  printedRangeText?: string | null;
  /** NIGHT1B task-3 — the assay method printed for this row (HPLC, CMIA, …), or
   *  null. Captured verbatim; never inferred. */
  method?: string | null;
  unreadable: boolean; // set when the value cannot be read confidently
}

export interface VisionExtraction {
  rows: VisionRow[];
  reportDate: string | null;
  labName: string | null;
  patientName: string | null;
  /** Raw printed age (e.g. "46 years", "46") — banded in code, never stored exact. */
  age: string | null;
  /** Raw printed sex (e.g. "Male", "M") — normalised in code. */
  sex: string | null;
  /** Token usage for cost accounting (Phase 3.6). Absent on a pure parse. */
  usage?: { tokensIn: number; tokensOut: number; model: string };
}

/** One vision model invocation. Injectable so tests never call the live API. */
export type VisionModelCall = (
  system: string,
  bytes: Uint8Array,
  mimeType: string,
) => Promise<{ text: string; tokensIn: number; tokensOut: number; model: string }>;

export class VisionExtractError extends Error {
  constructor(public reason: string) {
    super(`vision_extract_failed:${reason}`);
    this.name = "VisionExtractError";
  }
}

/**
 * The transcription prompt. TRANSCRIBE, DO NOT INTERPRET. Also constrains the
 * model to the CURRENT-VISIT column only (Phase 3B.3) — a photograph of a
 * multi-column report otherwise tempts the model to read a previous-visit column
 * and attribute an old value to today.
 */
export const VISION_SYSTEM_PROMPT = `You are a precise OCR transcriber for a printed medical lab report. You TRANSCRIBE the numbers exactly as printed. You NEVER interpret them.

Return ONLY a JSON object of this exact shape:
{
  "rows": [
    { "name": string, "value": string, "unit": string|null, "reference_range": string|null, "method": string|null, "unreadable": boolean }
  ],
  "report_date": string|null,
  "lab_name": string|null,
  "patient_name": string|null,
  "age": string|null,
  "sex": string|null
}

Rules:
- Transcribe every result value EXACTLY as printed. Never round, never convert to another unit, never infer a missing digit. Keep any "<" or ">" prefix exactly as printed.
- If you cannot read a value confidently, set "unreadable": true for that row and leave "value" as your best partial reading or an empty string. NEVER guess a value.
- Transcribe the printed reference range exactly as printed (e.g. "13.0-17.0", "< 5.7"), or null if none is printed.
- Read the CURRENT-VISIT result column ONLY. If the report has previous-visit or historical columns (older dates), IGNORE them. If it is ambiguous which column is current, OMIT that value rather than attributing an old one to today.
- "report_date" is the sample-drawn/collection date if printed, else the report date, else null.
- "lab_name" is the laboratory's business name, or null.
- "patient_name" is the person the report is for, or null if not printed.
- "age" is the patient's printed age exactly as printed (e.g. "46 years", "46 Y"), or null if not printed.
- "sex" is the patient's printed sex/gender exactly as printed (e.g. "Male", "M", "Female"), or null if not printed.
- "method" is the assay/method printed for that row EXACTLY as printed (e.g. "HPLC", "CMIA", "Enzymatic", "GOD-POD", "Calculated"), or null if none is printed for that row. NEVER infer or guess a method; if it is not printed, use null.
- NEVER say whether a value is high, low, normal or abnormal. NEVER add commentary, analysis, notes or interpretation of any kind. Output the JSON object and nothing else.`;

/** Verdict / interpretation language that must never appear in a transcription. */
const INTERPRETATION_RE =
  /\bthis (value |result )?is\b|\bis (high|low|elevated|raised|decreased|increased|normal|abnormal|deficient)\b|\b(above|below|within|outside|out of|beyond)\s+(the\s+)?(normal|reference|range)\b|\b(suggest|indicat|consistent with|points to|deficien|elevated|abnormal)/i;

interface RawRow {
  name?: unknown;
  value?: unknown;
  unit?: unknown;
  reference_range?: unknown;
  method?: unknown;
  unreadable?: unknown;
}

/** Strip a ```json fence if the model wrapped its JSON. */
function stripFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

function asStringOrNull(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length ? t : null;
}

export type VisionParseResult =
  | { ok: true; value: VisionExtraction }
  | { ok: false; reason: string };

/**
 * Parse + VALIDATE a raw vision response (pure — no model, no I/O). Rejects:
 *   - malformed JSON / wrong shape
 *   - any interpretation language (T5 / T2)
 *   - a row with a value but no parameter name
 *   - a readable row whose value is not numeric-parseable
 *   - an empty extraction (zero readable rows) — never complete with none
 */
export function parseVisionResponse(text: string): VisionParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(stripFence(text ?? ""));
  } catch {
    return { ok: false, reason: "malformed_json" };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, reason: "not_an_object" };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.rows)) {
    return { ok: false, reason: "missing_rows" };
  }

  const rows: VisionRow[] = [];
  let readableCount = 0;
  for (const r of obj.rows as RawRow[]) {
    if (!r || typeof r !== "object") continue;
    const name = asStringOrNull(r.name);
    const value = typeof r.value === "string" ? r.value.trim() : r.value == null ? "" : String(r.value);
    const unit = asStringOrNull(r.unit);
    const rangeStr = asStringOrNull(r.reference_range);
    const unreadable = r.unreadable === true;

    // A value with no parameter name is never valid.
    if (!name && value) return { ok: false, reason: "value_without_name" };
    if (!name) continue; // an empty row object → skip

    // No interpretation language anywhere in the transcription (T5 / T2).
    const scan = `${name} ${value} ${unit ?? ""} ${rangeStr ?? ""}`;
    if (INTERPRETATION_RE.test(scan)) {
      return { ok: false, reason: "interpretation_detected" };
    }

    if (!unreadable) {
      // A readable row MUST carry a numeric-parseable value.
      if (parseNumeric(value) === null) {
        return { ok: false, reason: "non_numeric_value" };
      }
      readableCount++;
    }

    const range = parseRange(rangeStr);
    // EXTRACTION E4/5.3 — the vision unit goes through the SAME normalisation as the
    // PDF path: repair the whitespace Gemini can leave in a compound unit
    // ("Millions/ cumm"), canonicalise the Indian haematology units, and strip any
    // band label. A unit that parses from a PDF now parses from a photo too.
    const cleanUnit = unit ? sanitizeUnit(normalizeUnit(unit)) || null : null;
    rows.push({
      rawName: name,
      rawValue: value,
      unit: cleanUnit,
      printedRangeLow: range.low ?? null,
      printedRangeHigh: range.high ?? null,
      printedRangeText: (rangeStr ?? "").trim() || null,
      // NIGHT1B task-3 — the printed method verbatim, or null. Never inferred.
      method: (asStringOrNull(r.method) ?? "").trim() || null,
      unreadable,
    });
  }

  // Reject an empty extraction — never complete a report with zero parameters.
  if (rows.length === 0 || readableCount === 0) {
    return { ok: false, reason: "empty_extraction" };
  }

  return {
    ok: true,
    value: {
      rows,
      reportDate: asStringOrNull(obj.report_date),
      labName: asStringOrNull(obj.lab_name),
      patientName: asStringOrNull(obj.patient_name),
      age: asStringOrNull(obj.age),
      sex: asStringOrNull(obj.sex),
    },
  };
}

/** Default model call: same key/aliases/failover as the analysis path (flash → pro). */
const defaultVisionCall: VisionModelCall = async (system, bytes, mimeType) => {
  try {
    const r = await callGeminiVision(system, bytes, mimeType, "flash");
    return { ...r, model: "gemini-flash" };
  } catch {
    const r = await callGeminiVision(system, bytes, mimeType, "pro");
    return { ...r, model: "gemini-pro" };
  }
};

export interface ExtractFromImageOptions {
  call?: VisionModelCall;
}

/**
 * Transcribe a photographed report. Validates the vision output; on a validation
 * failure it retries ONCE with a corrective instruction, then fails cleanly at
 * the OCR stage (throws VisionExtractError) rather than completing with garbage.
 */
export async function extractFromImage(
  bytes: Uint8Array,
  mimeType: string,
  opts: ExtractFromImageOptions = {},
): Promise<VisionExtraction> {
  const call = opts.call ?? defaultVisionCall;

  let tokensIn = 0;
  let tokensOut = 0;
  let modelUsed = "";
  let lastReason = "unknown";

  for (let attempt = 0; attempt < 2; attempt++) {
    const system =
      attempt === 0
        ? VISION_SYSTEM_PROMPT
        : `${VISION_SYSTEM_PROMPT}\n\nYour previous response was rejected (${lastReason}). Respond again with ONLY the JSON object described. Transcribe values exactly as printed, flag anything unreadable with "unreadable": true, and add NO interpretation.`;

    let text: string;
    try {
      const r = await call(system, bytes, mimeType);
      text = r.text;
      tokensIn += r.tokensIn;
      tokensOut += r.tokensOut;
      modelUsed = r.model;
    } catch (err) {
      // A model/transport error is not a transcription we can validate — fail.
      throw new VisionExtractError(`model_error:${(err as Error)?.message ?? "unknown"}`);
    }

    const parsed = parseVisionResponse(text);
    if (parsed.ok) {
      return {
        ...parsed.value,
        usage: { tokensIn, tokensOut, model: modelUsed },
      };
    }
    lastReason = parsed.reason;
  }

  throw new VisionExtractError(lastReason);
}
