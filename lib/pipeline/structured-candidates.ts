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
import { scrubNarrative } from "@/lib/pipeline/scrub";
import { normalizeUnit } from "@/lib/pipeline/extract";
import { sanitizeUnit } from "@/lib/results/unit";
import { structuredExtract, type StructuredInvoke } from "@/lib/pipeline/structured-extract";
import { validateEvidence } from "@/lib/pipeline/evidence-validator";
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";

const CONFIDENCE_SCORE: Record<ExtractedRow["confidence"], number> = {
  high: 1,
  medium: 0.8,
  low: 0.5,
};

/**
 * LAYER 0 (text path). Redact PII from the raw report text before any model call.
 * scrubNarrative (frozen) removes emails, URLs, Aadhaar/PAN, phones, DOB,
 * honorific-prefixed names and address lines; we ALSO redact the code-extracted
 * patient name (which may be printed with no honorific) so it can never reach
 * Gemini. Lab values, units and ranges are untouched.
 */
export function scrubForExtraction(rawText: string, patientName: string | null): string {
  let clean = scrubNarrative(rawText).clean;
  const name = (patientName ?? "").trim();
  if (name.length >= 3) {
    // Redact the whole name and each of its word tokens (case-insensitive), so a
    // "Name: RAMESH KUMAR" line is stripped even without an honorific.
    const tokens = [name, ...name.split(/\s+/).filter((t) => t.length >= 3)];
    for (const t of tokens) {
      const re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      clean = clean.replace(re, "[redacted]");
    }
  }
  return clean;
}

/** Convert one validated ExtractedRow into the pipeline's CandidateRow shape. */
export function toCandidateRow(row: ExtractedRow, index: number): CandidateRow {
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
  if (row.resultType === "qualitative" || row.value === null) qualityFlags.push("qualitative");
  return {
    rawName: row.name.trim(),
    rawValue,
    unit,
    printedRangeLow: low == null ? undefined : low,
    printedRangeHigh: high == null ? undefined : high,
    printedRangeText: (row.refText ?? "").trim() || undefined,
    confidence: CONFIDENCE_SCORE[row.confidence] ?? 0.7,
    sourceLocation: `structured:${index}`,
    qualityFlags,
  };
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
): Promise<CandidateRow[] | null> {
  const rows = await structuredExtract(documentText, invoke);
  if (rows === null) return null; // Layer 1 exhausted its retries
  const { valid } = validateEvidence(rows, documentText);
  if (valid.length === 0) return null; // nothing survived → fallback
  return valid.map(toCandidateRow);
}
