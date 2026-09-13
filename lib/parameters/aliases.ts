/**
 * lib/parameters/aliases.ts — NIGHT1 Task 1. An explicit alias → canonical map
 * that runs in the extraction pipeline BEFORE a parameter is treated as unknown.
 *
 * Indian lab reports print the same analyte under many names (full method
 * expansions, serum/plasma prefixes, ultrasensitive suffixes, trailing assay
 * methods in parentheses). Exact/synonym/fuzzy matching misses many of these, so
 * a true result gets dropped as "unknown". This curated layer resolves the known
 * collisions to the canonical `display_name` already in the parameters table.
 *
 * CRITICAL SAFETY (distinct analytes, never aliased to each other):
 *   - BUN (Blood Urea Nitrogen) and Urea are related but NOT identical — different
 *     units and different values in the same report (BUN 9 mg/dL, Urea 19.26).
 *     They cross-reference (see CROSS_REFERENCES); neither aliases to the other.
 *     BUN has no alias entry here on purpose → it passes through and is logged.
 *   - Total / Direct / Indirect Bilirubin are three distinct canonical parameters.
 *
 * Matching is EXACT on the normalized form (never substring), so "Blood Urea
 * Nitrogen" can never collapse into the "Blood Urea" → Urea alias.
 */

/**
 * Normalize a raw parameter name for alias lookup: lowercase, drop a trailing
 * parenthetical (assay method OR full-name expansion), strip serum/plasma
 * prefixes, turn punctuation (".", "-", "/") into spaces, collapse whitespace.
 */
export function normalizeAlias(raw: string | null | undefined): string {
  let s = (raw ?? "").toLowerCase();
  s = s.replace(/\s*\([^)]*\)\s*$/, " "); // trailing "(Enzymatic)" / "(Aspartate Aminotransferase)"
  s = s.replace(/^\s*(s\.|serum|plasma|p\.)\s+/i, ""); // Indian serum/plasma prefixes
  s = s.replace(/[.\-/]/g, " "); // "- Total", "Creat.", "S/Creatinine" → spaces
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

// Human-readable aliases; normalized into the lookup map at module load so the
// source stays readable. LHS = printed name variant, RHS = canonical display_name.
const RAW_ALIASES: Array<[string, string]> = [
  // ── AST / SGOT ──
  ["AST", "AST (SGOT)"],
  ["SGOT", "AST (SGOT)"],
  ["SGOT (Aspartate Aminotransferase)", "AST (SGOT)"],
  ["Aspartate Aminotransferase", "AST (SGOT)"],
  // ── ALT / SGPT ──
  ["ALT", "ALT (SGPT)"],
  ["SGPT", "ALT (SGPT)"],
  ["SGPT (Alanine Transaminase)", "ALT (SGPT)"],
  ["Alanine Transaminase", "ALT (SGPT)"],
  ["Alanine Aminotransferase", "ALT (SGPT)"],
  // ── eGFR ──
  ["eGFR", "eGFR"],
  ["Glomerular Filtration Rate (estimated)", "eGFR"],
  ["Estimated Glomerular Filtration Rate", "eGFR"],
  ["GFR Estimated", "eGFR"],
  // ── TSH ──
  ["TSH", "TSH"],
  ["Thyroid Stimulating Hormone", "TSH"],
  ["Thyroid Stimulating Hormone - Ultrasensitive", "TSH"],
  ["Thyroid Stimulating Hormone Ultrasensitive", "TSH"],
  // ── Creatinine (NOT BUN / Urea) ──
  ["Creatinine", "Creatinine"],
  ["Creat", "Creatinine"],
  // ── GGT ──
  ["GGT", "GGT"],
  ["Gamma Glutamyl Transferase", "GGT"],
  ["Gamma Glutamyltransferase (GGT)", "GGT"],
  ["Gamma GT", "GGT"],
  // ── Uric Acid ──
  ["Uric Acid", "Uric Acid"],
  // ── Urea (distinct from BUN) ──
  ["Urea", "Urea"],
  ["Blood Urea", "Urea"],
  // ── Bilirubin subtypes — each a distinct canonical parameter ──
  ["Total Bilirubin", "Total Bilirubin"],
  ["Bilirubin - Total", "Total Bilirubin"],
  ["Bilirubin Total", "Total Bilirubin"],
  ["Direct Bilirubin", "Direct Bilirubin"],
  ["Bilirubin - Direct", "Direct Bilirubin"],
  ["Bilirubin Direct", "Direct Bilirubin"],
  ["Conjugated Bilirubin", "Direct Bilirubin"],
  ["Indirect Bilirubin", "Indirect Bilirubin"],
  ["Bilirubin - Indirect", "Indirect Bilirubin"],
  ["Bilirubin Indirect", "Indirect Bilirubin"],
  ["Unconjugated Bilirubin", "Indirect Bilirubin"],
  // ── NIGHT23 Task 3 — CBC Indian-lab names → existing canonicals ──
  // normalizeAlias lowercases, strips a trailing "(…)", S./Serum/Plasma prefixes
  // and punctuation — so "TLC", "tlc", "TLC." and "S. TLC" all reach "tlc".
  ["TLC", "WBC"],
  ["Total Leukocyte Count", "WBC"],
  ["Total Leucocyte Count", "WBC"],
  ["Total Leukocyte Count (TLC)", "WBC"],
  ["PCV", "Hematocrit (PCV)"],
  ["Packed Cell Volume", "Hematocrit (PCV)"],
  ["Packed Cell Volume (PCV)", "Hematocrit (PCV)"],
  ["ANC", "Absolute Neutrophil Count"],
  ["Absolute Neutrophil Count (ANC)", "Absolute Neutrophil Count"],
  ["ALC", "Absolute Lymphocyte Count"],
  ["Absolute Lymphocyte Count (ALC)", "Absolute Lymphocyte Count"],
  // ── NIGHT23 Task 4 — absolute differential counts (pages created this task) ──
  ["AMC", "Absolute Monocyte Count"],
  ["Absolute Monocyte Count (AMC)", "Absolute Monocyte Count"],
  ["AEC", "Absolute Eosinophil Count"],
  ["Absolute Eosinophil Count (AEC)", "Absolute Eosinophil Count"],
  ["ABC", "Absolute Basophil Count"],
  ["Absolute Basophil Count (ABC)", "Absolute Basophil Count"],
  // ── NIGHT23 Task 13 — coagulation panel ──
  ["PT", "PT (Prothrombin Time)"],
  ["Prothrombin Time", "PT (Prothrombin Time)"],
  ["International Normalised Ratio", "INR"],
  ["International Normalized Ratio", "INR"],
  ["APTT", "aPTT"],
  ["Activated Partial Thromboplastin Time", "aPTT"],
  ["PTT", "aPTT"],
  ["D dimer", "D-dimer"],
  ["D-Dimer", "D-dimer"],
  // ── NIGHT23 Task 21 — CA 72-4 ──
  ["CA72-4", "CA 72-4"],
  ["TAG-72", "CA 72-4"],
  ["Cancer Antigen 72-4", "CA 72-4"],
];

export const ALIAS_TO_CANONICAL: Map<string, string> = new Map(
  RAW_ALIASES.map(([alias, canonical]) => [normalizeAlias(alias), canonical]),
);

/**
 * Related-but-distinct parameters that must be cross-referenced, never aliased
 * into one another. Used for the "see also" network, and as the explicit record
 * of why BUN≠Urea and the bilirubin subtypes are kept separate.
 */
export const CROSS_REFERENCES: Record<string, string[]> = {
  BUN: ["Urea"],
  Urea: ["BUN"],
  "Total Bilirubin": ["Direct Bilirubin", "Indirect Bilirubin"],
  "Direct Bilirubin": ["Total Bilirubin", "Indirect Bilirubin"],
  "Indirect Bilirubin": ["Total Bilirubin", "Direct Bilirubin"],
};

/**
 * Resolve a printed parameter name to its canonical display_name via the curated
 * alias map, or null when there is no alias (the caller then falls through to
 * synonym/fuzzy matching, and ultimately to unmatched-logging — never a guess).
 */
export function resolveAlias(raw: string | null | undefined): string | null {
  const key = normalizeAlias(raw);
  if (!key) return null;
  return ALIAS_TO_CANONICAL.get(key) ?? null;
}
