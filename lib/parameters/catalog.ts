/**
 * lib/parameters/catalog.ts — canonical parameter list + slug helpers.
 *
 * MIRRORS the frozen PARAM_ALLOWLIST canonical names in
 * lib/pipeline/pii-strip.ts (which is not exported and must not be modified).
 * Keep the two in sync. This is the source for /parameters/[slug] URLs, the
 * sitemap, and results → parameter-page links.
 */
export const PARAMETER_CANONICALS = [
  "HbA1c",
  "LDL Cholesterol",
  "HDL Cholesterol",
  "Triglycerides",
  "Total Cholesterol",
  "Hemoglobin",
  "TSH",
  "Vitamin D (25-OH)",
  "Vitamin B12",
  "Creatinine",
  "Fasting Glucose",
  "Platelet Count",
  "WBC",
  "RBC",
  "Sodium",
  "Potassium",
  "Calcium",
  "Urea",
  "Uric Acid",
  "ALT (SGPT)",
  "AST (SGOT)",
  "Total Bilirubin",
] as const;

export type ParameterCanonical = (typeof PARAMETER_CANONICALS)[number];

/** URL-safe slug, e.g. "ALT (SGPT)" → "alt-sgpt", "Vitamin D (25-OH)" → "vitamin-d-25-oh". */
export function slugifyParameter(canonical: string): string {
  return canonical
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const PARAMETER_SLUGS: string[] = PARAMETER_CANONICALS.map(slugifyParameter);

const SLUG_TO_CANONICAL = new Map<string, string>(
  PARAMETER_CANONICALS.map((c) => [slugifyParameter(c), c]),
);
const CANONICAL_SET = new Set<string>(PARAMETER_CANONICALS);

export function canonicalFromSlug(slug: string): string | null {
  return SLUG_TO_CANONICAL.get(slug) ?? null;
}

/** Returns the parameter page slug for a canonical name, or null if unknown. */
export function slugFromCanonical(canonical: string): string | null {
  return CANONICAL_SET.has(canonical) ? slugifyParameter(canonical) : null;
}
