/**
 * lib/content/synthesis-safety.ts — the T2 line between SYNTHESIS and DIAGNOSIS.
 *
 * The report-level summary (Phase 1) connects flagged parameters and says which
 * a doctor reads together. That is exactly where a health product starts
 * sounding like a doctor. These PURE predicates draw the line and are shared by
 * three callers so there is no drift:
 *   - scripts/verify-content.ts  — scans glossary + the deterministic synthesis
 *     templates (build-time gate)
 *   - lib/results/synthesis.ts   — the deterministic builder self-checks its own
 *     output (defense in depth)
 *   - lib/ai/validate.ts (v3)    — rejects AI output that infers a condition
 *
 * The rule (T2): you may describe WHAT a doctor looks at together and WHY they
 * are read together. You may NEVER say what a pattern MEANS clinically — i.e.
 * name a condition as an inference from values. "suggests metabolic syndrome",
 * "consistent with insulin resistance", "points to hypothyroidism" are all
 * banned; "doctors read the lipid markers together" is fine.
 */

/** Condition nouns that must never be NAMED as an inference from values (T2). */
export const CONDITION_NOUNS = [
  "metabolic syndrome",
  "insulin resistance",
  "insulin-resistance",
  "prediabetes",
  "pre-diabetes",
  "diabetes",
  "diabetic",
  "hypertension",
  "hypertensive",
  "an?emia",
  "an?aemia",
  "an?emic",
  "hypothyroidism",
  "hyperthyroidism",
  "thyroid disorder",
  "thyroid disease",
  "subclinical hypothyroidism",
  "kidney disease",
  "chronic kidney disease",
  "renal failure",
  "liver disease",
  "fatty liver",
  "hepatitis",
  "cirrhosis",
  "heart disease",
  "cardiovascular disease",
  "coronary artery disease",
  "atherosclerosis",
  "dyslipidaemia",
  "dyslipidemia",
  "osteoporosis",
  "cancer",
  "malignancy",
  "infection",
] as const;

/**
 * Inference phrases: a value/pattern being said to MEAN or POINT TO a condition.
 * These are the verbs that turn a description into a diagnosis when a condition
 * noun follows within a short window.
 */
export const INFERENCE_PHRASES = [
  "suggest",
  "suggests",
  "suggesting",
  "suggestive of",
  "indicate",
  "indicates",
  "indicating",
  "indicative of",
  "consistent with",
  "point to",
  "points to",
  "pointing to",
  "signs of",
  "sign of",
  "evidence of",
  "diagnostic of",
  "characteristic of",
  "typical of",
  "hallmark of",
  "in keeping with",
  "may indicate",
  "could indicate",
  "may mean you have",
  "means you have",
  "a marker of",
] as const;

/** Prediction phrases — nothing about what WILL happen to the reader (T3). */
export const PREDICTION_PHRASES = [
  "will develop",
  "will cause",
  "will get",
  "you will get",
  "will lead to",
  "you will have",
  "you will suffer",
  "is going to",
  "are going to",
  "guaranteed to",
  "inevitably",
  "over time you will",
] as const;

const WORD = "[A-Za-z][A-Za-z'-]*";
const CONDITION_ALT = CONDITION_NOUNS.join("|");
const INFERENCE_ALT = INFERENCE_PHRASES.map((p) => p.replace(/\s+/g, "\\s+")).join("|");

/**
 * How many words may sit between an inference phrase and a condition noun before
 * we stop treating them as one clause. "suggests early metabolic syndrome" → 1.
 */
const WINDOW_WORDS = 6;

const INFERENCE_CONDITION_RE = new RegExp(
  `\\b(?:${INFERENCE_ALT})\\b(?:\\s+${WORD}){0,${WINDOW_WORDS}}\\s+(?:a|an|the|early|likely|possible|probable|some)?\\s*\\b(?:${CONDITION_ALT})\\b`,
  "gi",
);

/**
 * Does the text NAME a condition as an inference from values (T2 violation)?
 * Returns each offending snippet (empty = clean).
 */
export function diagnosticInferenceViolations(text: string): string[] {
  const t = text ?? "";
  if (!t.trim()) return [];
  const out: string[] = [];
  INFERENCE_CONDITION_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = INFERENCE_CONDITION_RE.exec(t)) !== null) {
    out.push(m[0].replace(/\s+/g, " ").trim());
    if (m.index === INFERENCE_CONDITION_RE.lastIndex) INFERENCE_CONDITION_RE.lastIndex++;
  }
  return out;
}

/** Does the text predict what will happen to the reader (T3 violation)? */
export function predictionViolations(text: string): string[] {
  const t = (text ?? "").toLowerCase();
  if (!t.trim()) return [];
  return PREDICTION_PHRASES.filter((p) => t.includes(p));
}

/** A citation marker like "[NCEP/ATP III]" or "[ADA, 2024]". */
const CITATION_MARKER_RE = /\[[^\]]+\]/;

export function hasCitationMarker(text: string): boolean {
  return CITATION_MARKER_RE.test(text ?? "");
}

/**
 * Full synthesis-safety scan of a single block of text. Returns a flat list of
 * human-readable violation strings. `requireCitation` enforces T7 (every
 * cross-parameter statement carries a citation).
 */
export function synthesisSafetyViolations(
  text: string,
  opts: { requireCitation?: boolean } = {},
): string[] {
  const out: string[] = [];
  for (const v of diagnosticInferenceViolations(text))
    out.push(`names a condition as an inference (T2): "${v}"`);
  for (const v of predictionViolations(text))
    out.push(`prediction phrasing (T3): "${v}"`);
  if (opts.requireCitation && text.trim() && !hasCitationMarker(text))
    out.push("cross-parameter statement has no [citation] (T7)");
  return out;
}
