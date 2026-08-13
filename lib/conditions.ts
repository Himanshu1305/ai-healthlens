/**
 * lib/conditions.ts — known-conditions allowlist for the family-member UI.
 *
 * This MIRRORS the frozen CONDITION_ALLOWLIST in lib/pipeline/pii-strip.ts
 * (which is not exported and must not be modified). Keep the two in sync: the
 * safety layer silently drops any condition not on its list, so the UI must only
 * offer values that will actually pass through.
 */
export const CONDITION_ALLOWLIST = [
  "diabetes",
  "type 1 diabetes",
  "type 2 diabetes",
  "prediabetes",
  "hypertension",
  "hypothyroidism",
  "hyperthyroidism",
  "high cholesterol",
  "dyslipidemia",
  "anemia",
  "asthma",
  "copd",
  "chronic kidney disease",
  "fatty liver",
  "pcos",
  "pcod",
  "coronary artery disease",
  "heart disease",
  "stroke",
  "obesity",
  "gout",
  "arthritis",
  "rheumatoid arthritis",
  "osteoporosis",
  "vitamin d deficiency",
  "vitamin b12 deficiency",
  "iron deficiency",
  "gerd",
  "migraine",
  "depression",
] as const;

export type KnownCondition = (typeof CONDITION_ALLOWLIST)[number];

/** Title-case for display (the stored value stays the normalized lowercase). */
export function conditionLabel(c: string): string {
  return c.replace(/\b\w/g, (ch) => ch.toUpperCase());
}
