/**
 * supabase/functions/_shared/document-gate.ts — the shared, ZERO-COST structural
 * detector that decides whether extracted text is a blood/urine LAB REPORT before
 * the pipeline spends money on canonicalisation + the Gemini analysis call.
 *
 * WHY (economic design): classification must gate extraction, never follow it.
 * On the PDF path this runs on FREE unpdf text, so a non-lab-report costs nothing.
 * On the image path this runs on the vision TRANSCRIPTION (after the unavoidable
 * transcription call) but BEFORE the expensive analysis call. The SAME function
 * serves both paths so their behaviour can never diverge.
 *
 * CALIBRATED against the real report text seen in this project's fixtures — the
 * units (g/dL, mg/dL, %, fL, million/µL, mmol/L, ng/mL, mIU/L, µIU/mL, …) and the
 * range shapes ("13.0 - 17.0", "4.0 - 5.7", "12 to 15", "< 5.7") that actually
 * appear, not guessed thresholds.
 *
 * PRINCIPLE (1.3): this is a REJECTOR of obviously-wrong documents, NOT a strict
 * validator. When signals are ambiguous it returns `low` confidence and PASSES —
 * a borderline case failing further downstream (0 parameters matched) is an
 * already-handled outcome, and is far better than rejecting a legitimate report
 * in an unfamiliar format. Pure function: no I/O, no model, no PII stored.
 *
 * Runs in BOTH Deno (Edge Function) and Node (vitest): no Deno-only globals, no
 * `.ts` extensions, imports only via the `@/…` alias if needed (none here).
 */

export interface GateResult {
  /** Whether the text carries the structural signature of a lab report. */
  isLabReport: boolean;
  /** `low` = borderline PASS (logged for review); `high` = a confident decision. */
  confidence: "high" | "low";
  /** Human-readable signal breakdown, for debugging/logging (never PII). */
  signals: string[];
}

/**
 * Lab units that embed a slash (mg/dL, IU/L, million/µL, …). These are highly
 * specific — a slash-unit almost never appears in narrative prose — so each match
 * is a strong lab signal. Ordered longest-first only for readability; the count
 * is by occurrence, overlaps are fine.
 */
const SLASH_UNIT_RE =
  /(mg\/dl|mg\/l|g\/dl|gm\/dl|µg\/dl|ug\/dl|ng\/ml|ng\/dl|pg\/ml|µg\/l|ug\/l|mmol\/l|µmol\/l|umol\/l|miu\/ml|µiu\/ml|uiu\/ml|miu\/l|iu\/l|u\/l|meq\/l|ml\/min|cells\/µl|cells\/ul|million\/µl|million\/ul|lakh[s]?\/µl|lakh[s]?\/ul|\/µl|\/ul|\/hpf|\/cumm|\/cmm)/gi;

/**
 * Bare (slash-less) lab units — weaker individually (a stray "%" appears in
 * non-lab text) but meaningful in aggregate (a CBC differential is dense in %,
 * fL, pg). Counted toward the unit total, but the decision rules never let a
 * SINGLE bare unit alone pass.
 */
const BARE_UNIT_RE = /(\bfl\b|\bpg\b|\bfemtoliters?\b|%)/gi;

/** A numeric reference range: "13.0 - 17.0", "12–15", "3.5-5.5" (both sides numeric). */
const RANGE_DASH_RE = /\d+(?:\.\d+)?\s*[-–—]\s*\d+(?:\.\d+)?/g;
/** "12 to 15" worded ranges. */
const RANGE_TO_RE = /\d+(?:\.\d+)?\s+to\s+\d+(?:\.\d+)?/gi;
/** One-sided thresholds printed as a range: "< 5.7", "> 40", "≤ 200". */
const RANGE_THRESHOLD_RE = /[<>≤≥]\s*\d+(?:\.\d+)?/g;
/** Explicit range/interval vocabulary. */
const RANGE_KEYWORD_RE =
  /(reference\s*range|reference\s*interval|ref\.?\s*range|normal\s*range|bio\.?\s*ref\.?\s*interval|reference\s*value|normal\s*:|reference\s*:)/gi;

/**
 * Lab-report vocabulary — helps a value/range table that uses an unfamiliar unit
 * still read as a lab report. Never REQUIRED, only a corroborating signal.
 */
const LAB_VOCAB_RE =
  /(h[ae]moglobin|h[ae]matocrit|leucocyte|leukocyte|erythrocyte|platelet|cholesterol|triglyceride|glucose|creatinine|bilirubin|albumin|globulin|thyroid|\bt[s]?h\b|\bhba1c\b|\bwbc\b|\brbc\b|\bmcv\b|\bmch\b|\bldl\b|\bhdl\b|serum|plasma|specimen|\bcbc\b|complete blood count|lipid profile|differential count|\bresult\b|\bunits?\b|\bflag\b)/gi;

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

/** A token that is numeric-only (optionally a comparator prefix, no letters). */
const NUMERIC_TOKEN_RE = /^[<>≤≥]?\d[\d.,:%/–—-]*$/;

/**
 * Decide whether `rawText` has the structural signature of a lab report.
 *
 * Thresholds (calibrated against the real fixtures):
 *   - STRONG (isLabReport, `high`): two or more unit tokens AND at least one
 *     range pattern; OR three+ unit tokens; OR a dense value/range table
 *     (≥3 ranges AND numeric density ≥0.18). These are unmistakably lab reports —
 *     every real fixture (single- and multi-panel) lands here.
 *   - WEAK (isLabReport, `low`): a plausible-but-thin combination — ≥2 units, or
 *     one unit WITH a range, or one unit in number-dense text, or ≥2 ranges in
 *     number-dense text. Borderline → PASS + `low` (1.3), logged for review.
 *   - REJECT (`high`): none of the above — no lab signature. Empty/near-empty
 *     text, or narrative prose with at most an incidental number, lands here.
 */
export function checkLabReportStructure(rawText: string): GateResult {
  const text = (rawText ?? "").trim();
  const tokens = text.length ? text.split(/\s+/) : [];

  // Empty / near-empty — never a lab report.
  if (text.length < 12 || tokens.length < 5) {
    return {
      isLabReport: false,
      confidence: "high",
      signals: [`empty:len=${text.length},tokens=${tokens.length}`],
    };
  }

  const lower = text.toLowerCase();
  const unitCount = countMatches(lower, SLASH_UNIT_RE) + countMatches(lower, BARE_UNIT_RE);
  const rangeCount =
    countMatches(text, RANGE_DASH_RE) +
    countMatches(text, RANGE_TO_RE) +
    countMatches(text, RANGE_THRESHOLD_RE) +
    countMatches(lower, RANGE_KEYWORD_RE);
  const vocabCount = countMatches(lower, LAB_VOCAB_RE);
  const numericTokens = tokens.filter((t) => NUMERIC_TOKEN_RE.test(t)).length;
  const numericDensity = numericTokens / tokens.length;

  const signals = [
    `units:${unitCount}`,
    `ranges:${rangeCount}`,
    `labVocab:${vocabCount}`,
    `numericDensity:${numericDensity.toFixed(2)}`,
    `tokens:${tokens.length}`,
  ];

  const strong =
    (unitCount >= 2 && rangeCount >= 1) ||
    unitCount >= 3 ||
    (rangeCount >= 3 && numericDensity >= 0.18);

  if (strong) {
    return { isLabReport: true, confidence: "high", signals };
  }

  const weak =
    unitCount >= 2 ||
    (unitCount >= 1 && rangeCount >= 1) ||
    (unitCount >= 1 && numericDensity >= 0.15) ||
    (rangeCount >= 2 && numericDensity >= 0.15 && vocabCount >= 1);

  if (weak) {
    return { isLabReport: true, confidence: "low", signals };
  }

  return { isLabReport: false, confidence: "high", signals };
}
