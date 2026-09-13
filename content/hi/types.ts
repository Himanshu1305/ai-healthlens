/**
 * content/hi/types.ts — the Hindi parameter-page content model (GROWTH Tasks 6-7).
 */
export interface HindiFaq {
  q: string;
  a: string;
}

export interface HindiParameterPage {
  /** /hi/parameters/[slug]. */
  slug: string;
  /** The English parameter route (hreflang alternate + "English version" link). */
  enSlug: string;
  /** The English test name, kept in-text as users search it (HbA1c, TSH). */
  testName: string;
  /** H1 in Devanagari. */
  h1: string;
  /** Hindi meta description, 120–155 chars. */
  metaDescription: string;
  intro: string;
  whatItMeasures: string;
  /** The fixed, already-cited range fact (verbatim from the English page). */
  rangeFact: string;
  /** The bracket citation, e.g. "[ICMR-NIN, 2020]". */
  citation: string;
  lowMeans: string;
  highMeans: string;
  /** NIGHT4 — plain-Hindi "what this test alone cannot tell you" note. Optional so
   *  the 44 pre-existing pages keep their exact shape; rendered when present. */
  cannotTellYou?: string;
  /** Iron-foods nutrition note (haemoglobin), cited. */
  foodsNote?: string;
  /** The nutrient hub the foods note links to (English hub). */
  foodHubSlug?: string;
  faqs: HindiFaq[];
  lastReviewed: string;
}
