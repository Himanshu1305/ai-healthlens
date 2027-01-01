/**
 * lib/pipeline/structured-candidates.ts — the glue that runs Layer 1 (structured
 * extraction) → Layer 2 (evidence validation) → CandidateRow[], the shape the rest
 * of the pipeline (canonicalise → dedupe → flagging → store) already consumes.
 *
 * Also LAYER 0 for the text path: `scrubForExtraction` removes PII from the raw
 * document text BEFORE it reaches Gemini (X1 — the patient name never reaches the
 * model). It calls the FROZEN scrubNarrative redactor and additionally redacts the
 * code-extracted patient name token (a bare name with no honorific).
 */
import type { CandidateRow } from "@/lib/types";
import { normalizeUnit } from "@/lib/pipeline/extract";
import { sanitizeUnit } from "@/lib/results/unit";
import {
  structuredExtract,
  type ReadingOptions,
  type StructuredInvoke,
  type StructuredUsage,
} from "@/lib/pipeline/structured-extract";
import { compactForMatch, pageOfSource, validateEvidence, X3_REASON } from "@/lib/pipeline/evidence-validator";

/** At most this many tests are read a second time (time and cost cap). */
export const MAX_SECOND_READ = 12;
const nameKey = (n: string) => (n ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";

const CONFIDENCE_SCORE: Record<ExtractedRow["confidence"], number> = {
  high: 1,
  medium: 0.8,
  low: 0.5,
};

const REDACT = "[redacted]";
// PII patterns for the extraction path that CANNOT collide with a numeric lab
// value/range (alphabetic identifiers only). Deliberately EXCLUDES the narrative
// scrubber's numeric patterns (date dd-mm-yy, phone, Aadhaar 12-digit, PAN),
// because a reference range like "8.8-10.6" reads as a date to the date regex and
// gets corrupted to "[redacted].6". Structured numeric data must NOT pass through
// the narrative scrubber (it is validated instead by the Layer 2 evidence check).
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const URL_RE = /\b(?:https?:\/\/|www\.)[^\s]+/gi;
const HONORIFIC_NAME_RE = /\b(?:Dr|Mr|Mrs|Ms|Miss|Shri|Smt|Prof)\.?(?:\s+(?:[A-Z][a-zA-Z]+|[ऀ-ॿ]+)){1,3}/g;

/**
 * LAYER 0 (text path). Redact the PATIENT NAME (X1) + emails/URLs/honorific names
 * from the raw report text before the model call. It does NOT run the frozen
 * narrative scrubber's NUMERIC patterns over the document, because those corrupt
 * reference ranges (a decimal range reads as a date). This cannot leak PII into
 * stored data: (1) the patient name is redacted here; (2) every stored structured
 * field (value/refLow/refHigh) is a NUMBER that Layer 2 verifies is grounded
 * verbatim in the source, so a name/phone/ID/DOB can never become a numeric field;
 * (3) any row whose NAME is a phone/ID/brand is rejected by the Layer 2
 * NOT_A_PARAMETER net and a no-value/no-range/no-unit row is dropped in dedupe;
 * (4) the downstream analysis/Meera payload is built by the FROZEN pii-strip
 * allowlist (verify:pii 22/22, unchanged). Residual header numbers the transcription
 * call sees are the SAME accepted position as the vision path (it sends the raw image).
 */
export function scrubForExtraction(rawText: string, patientName: string | null): string {
  let clean = (rawText ?? "")
    .replace(EMAIL_RE, REDACT)
    .replace(URL_RE, REDACT)
    .replace(HONORIFIC_NAME_RE, REDACT);
  const name = (patientName ?? "").trim();
  if (name.length >= 3) {
    // Redact the whole name and each of its word tokens (case-insensitive), so a
    // "Name: RAMESH KUMAR" line is stripped even without an honorific.
    // 1 Jan 2027 — WHOLE WORDS only: a patient called "Test" must not turn
    // "Testosterone" into "[redacted]osterone". A name token that is also a common
    // report word ("Test", "Sample", "Patient") is not redacted on its own; the
    // full name still is.
    const tokens = [
      name,
      ...name
        .split(/\s+/)
        .filter((t) => t.length >= 3 && !NAME_TOKEN_STOPWORDS.has(t.toLowerCase())),
    ];
    for (const t of tokens) {
      const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`, "giu");
      clean = clean.replace(re, REDACT);
    }
  }
  return clean;
}

/** Report words that may appear in a (test or real) name but are never identifying alone. */
const NAME_TOKEN_STOPWORDS = new Set([
  "test", "tests", "patient", "sample", "report", "blood", "male", "female", "self", "name",
]);

/** Convert one validated ExtractedRow into the pipeline's CandidateRow shape. */
export function toCandidateRow(row: ExtractedRow, index: number, page: number | null = null): CandidateRow {
  const unit = sanitizeUnit(normalizeUnit(row.unit ?? ""));
  // rawValue preserves the printed form: "<0.005" (detection limit) and
  // "Non-Reactive" (qualitative) are kept verbatim so display never loses the
  // operator or coerces text to a number. Downstream parseNumeric derives the
  // number for code-flagging; a qualitative row yields null → no flag.
  const rawValue = (row.valueText ?? (row.value !== null ? String(row.value) : "")).trim();
  const low = row.refLow;
  const high = row.refHigh;
  const qualityFlags: string[] = [];
  if (!unit) qualityFlags.push("missing_unit");
  if (low == null && high == null) qualityFlags.push("missing_range");
  else if (row.rangeFromTable) qualityFlags.push("range_from_table");
  if (row.resultType === "qualitative" || row.value === null) qualityFlags.push("qualitative");
  // Display fields (FINAL task-2): keep the printed form + operator as PLAINTEXT
  // so the card can show "<0.005" / "Non-Reactive". A qualitative row carries its
  // word; a plain numeric leaves valueText null and operator "none".
  const isQualitative = row.resultType === "qualitative" || row.value === null;
  const valueText = isQualitative
    ? ((row.valueText ?? "").trim() || null)
    : row.valueOperator && row.valueOperator !== "none"
      ? ((row.valueText ?? "").trim() || null)
      : null;
  return {
    rawName: row.name.trim(),
    rawValue,
    unit,
    printedRangeLow: low == null ? undefined : low,
    printedRangeHigh: high == null ? undefined : high,
    printedRangeText: (row.refText ?? "").trim() || undefined,
    confidence: CONFIDENCE_SCORE[row.confidence] ?? 0.7,
    // 31 Dec 2026 — ";page:N" lets the card say which PDF page the test is on.
    sourceLocation: page ? `structured:${index};page:${page}` : `structured:${index}`,
    qualityFlags,
    valueText,
    valueOperator: row.valueOperator ?? "none",
    labNote: cleanLabNote(row.labNote),
  };
}

/** A lab's printed note for one test: trimmed, capped, null when blank or tiny. */
export function cleanLabNote(note: string | null | undefined): string | null {
  const t = (note ?? "").replace(/\s+/g, " ").trim();
  if (t.length < 15) return null;
  return t.length > 700 ? `${t.slice(0, 697).trimEnd()}…` : t;
}

/**
 * Run Layer 1 + Layer 2 and return CandidateRow[] — or null when Layer 1 failed
 * OR every row failed evidence validation. Null is the signal to fall through to
 * Layer 4 (the regex parser). `documentText` MUST already be PII-scrubbed
 * (scrubForExtraction) by the caller.
 */
export async function extractStructuredRows(
  documentText: string,
  invoke?: StructuredInvoke,
  onUsage?: (u: StructuredUsage) => void,
  opts: ReadingOptions = {},
): Promise<CandidateRow[] | null> {
  const rows = await structuredExtract(documentText, invoke, "flash", onUsage, opts);
  if (rows === null) return null; // Layer 1 exhausted its retries
  const { valid, rejected } = validateEvidence(rows, documentText);
  // 31 Dec 2026 — a row dropped only because its copied text did not match is
  // usually a real test: read those tests once more, instead of losing them.
  const missed = rejected
    .filter((r) => r.reason === X3_REASON)
    .map((r) => r.row.name)
    .filter((n, i, a) => n && a.indexOf(n) === i)
    .slice(0, MAX_SECOND_READ);
  if (missed.length > 0) {
    try {
      const again = await structuredExtract(documentText, invoke, "flash", onUsage, { ...opts, onlyNames: missed });
      if (again && again.length) {
        const have = new Set(valid.map((r) => nameKey(r.name)));
        const second = validateEvidence(
          again.filter((r) => !have.has(nameKey(r.name))),
          documentText,
        );
        console.log(`[extract2][second-read] asked=${missed.length} recovered=${second.valid.length}`);
        valid.push(...second.valid);
      }
    } catch (err) {
      console.error(`[extract2][second-read] failed: ${(err as Error)?.message ?? "unknown"}`);
    }
  }
  if (valid.length === 0) return null; // nothing survived → fallback
  const pagesCompact = (opts.pages ?? []).map(compactForMatch);
  return valid.map((row, i) => toCandidateRow(row, i, pageOfSource(row.sourceText, pagesCompact)));
}
