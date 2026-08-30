/**
 * content/parameters/one-liners.ts — plain-language one-liners for parameters
 * that are seeded in the dictionary but have NO full content page (finding 9).
 *
 * The founder's report showed the Absolute Monocyte / Eosinophil / Basophil
 * counts under "Other results" with no explanation, because those three are in
 * the dictionary without a parameter page — so ParameterCard's content lookup
 * returned nothing. A one-liner does NOT need a full page (no SEO route, no FAQ);
 * it is just the one sentence saying what the parameter IS. Each line here holds
 * to S1–S8: one idea, ≤20 words, no digits, no parentheses, plain words.
 *
 * These are a FALLBACK only — a parameter with a real content page always uses
 * that page's `inPlainWords`. A name here never gets a "Learn about" link (there
 * is no page to link to), which is correct: a one-liner without a broken link.
 */

const EXTRA_ONE_LINERS: Record<string, string> = {
  "Absolute Monocyte Count":
    "This is the actual number of monocytes, white blood cells that clear out germs and dead cells.",
  "Absolute Eosinophil Count":
    "This is the actual number of eosinophils, white blood cells active in allergies and fighting parasites.",
  "Absolute Basophil Count":
    "This is the actual number of basophils, the rarest white blood cells, involved in allergic reactions.",
};

/** Normalise a name for tolerant matching (case, spacing, punctuation). */
function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const BY_NORM = new Map<string, string>(
  Object.entries(EXTRA_ONE_LINERS).map(([k, v]) => [normKey(k), v]),
);

/**
 * The fallback one-liner for a page-less parameter, matched tolerantly by name.
 * Returns null when there is no fallback (the card then shows an honest note).
 */
export function extraOneLinerFor(canonical: string | null | undefined): string | null {
  if (!canonical) return null;
  return EXTRA_ONE_LINERS[canonical] ?? BY_NORM.get(normKey(canonical)) ?? null;
}
