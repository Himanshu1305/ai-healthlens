/**
 * content/understand/types.ts — the "Understanding your [test] results" cluster
 * (GROWTH Tasks 8-16). These pages target the RESULT-INTENT query ("I just got
 * this test, what does the number mean?"), distinct from the parameter reference
 * page. Every numeric range/threshold rendered on a page is DERIVED from the
 * already-cited parameter data (content/parameters) — never authored here — so
 * there is no uncited figure. The Gemini-authored prose (intro, affects, FAQs)
 * carries NO numbers by contract.
 */

export interface UnderstandFaq {
  q: string;
  a: string;
}

/** A single-parameter results landing page (/understand/[slug]). */
export interface UnderstandLanding {
  kind: "landing";
  /** The /understand/[slug]. */
  slug: string;
  /** The parameter page this derives its cited facts from and links to. */
  paramSlug: string;
  /** H1 — "Understanding your X results" (distinct from the parameter H1). */
  h1: string;
  /** <title>, ≤ 60 chars. */
  title: string;
  /** Meta description, 120–155 chars. */
  metaDescription: string;
  /** Declared primary keyword (present in H1 + meta). */
  primaryKeyword: string;
  /** Gemini prose — what it measures, 2 sentences, NO numbers. */
  intro: string;
  /** Gemini prose — what affects the result, 1 sentence, NO numbers. */
  affects: string;
  /** The relevant nutrient hub, where one exists. */
  foodHubSlug?: string;
  /** Gemini FAQs (no numbers). Combined with 1 derived FAQ to reach ≥4. */
  extraFaqs: UnderstandFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}

/** A condition overview page grouping several tests (/understand/[slug]). */
export interface UnderstandCondition {
  kind: "condition";
  slug: string;
  /** H1 — "Understanding your [condition] blood tests". */
  h1: string;
  title: string;
  metaDescription: string;
  primaryKeyword: string;
  intro: string;
  /** /understand landing slugs this page groups + links to. */
  memberLandingSlugs: string[];
  /** Parameter-page links for members with no landing page (label + param slug). */
  extraParamLinks?: { label: string; paramSlug: string }[];
  /** Nutrient hubs to link prominently. */
  foodHubSlugs: string[];
  /** Other internal links (e.g. the /pregnancy pillar). */
  externalLinks?: { label: string; href: string }[];
  faqs: UnderstandFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}

/** A two-parameter comparison page (/understand/[a]-vs-[b]) — CONTENT_NIGHT Task 5. */
export interface UnderstandComparison {
  kind: "comparison";
  slug: string;
  /** H1 — "X vs Y: what's the difference?" */
  h1: string;
  title: string;
  metaDescription: string;
  primaryKeyword: string;
  intro: string;
  /** The two parameters compared (label + /parameters slug). */
  paramA: { label: string; paramSlug: string };
  paramB: { label: string; paramSlug: string };
  /** How they differ — one row per aspect (no numbers/thresholds). */
  rows: { aspect: string; a: string; b: string }[];
  /** Why a doctor orders both. */
  whyBoth: string;
  faqs: UnderstandFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}

export type UnderstandPage = UnderstandLanding | UnderstandCondition | UnderstandComparison;
