/**
 * content/i18n/types.ts — the native-language parameter-page model (CONTENT_NIGHT
 * Task 2) for the new languages (Telugu, Kannada, Malayalam). Written natively,
 * never translated. Numeric ranges are fixed, already-cited facts. Hindi keeps its
 * own model (content/hi) for backward compatibility; this covers the staging langs.
 */
export interface LangFaq {
  q: string;
  a: string;
}

/** In-language UI labels for the page chrome (generated once per language). */
export interface LangLabels {
  normalRange: string;
  /** Heading used instead of normalRange on cut-off tests (Widal, ASO…). */
  cutoffRange?: string;
  whatItMeasures: string;
  lowMeans: string;
  highMeans: string;
  /** Heading for cannotTellYou; needed once a page carries that note. */
  cannotTellYou?: string;
  foods: string;
  faq: string;
  source: string;
  labsVary: string;
  readInEnglish: string;
  fullInfoEnglish: string;
  /** The share and language bar under the intro. */
  shareRow: string;
  langRow: string;
  shareWhatsApp: string;
}

export interface LangParameterPage {
  /** BCP-47 code: te | kn | ml. */
  lang: string;
  /** The URL slug under /[lang]/parameters/[slug]. */
  slug: string;
  /** The English parameter route (hreflang alternate + reciprocal link). */
  enSlug: string;
  /** English test name, kept in-text as users search it (HbA1c, TSH). */
  testName: string;
  /** H1 in the native script. */
  h1: string;
  metaDescription: string;
  intro: string;
  whatItMeasures: string;
  /** The fixed, already-cited range fact (verbatim from the English page).
   *  "" when the English page has no clean range: the range box is then hidden. */
  rangeFact: string;
  citation: string;
  lowMeans: string;
  highMeans: string;
  /** "What this test alone cannot tell you", when the page carries it. */
  cannotTellYou?: string;
  foodsNote?: string;
  foodHubSlug?: string;
  faqs: LangFaq[];
  lastReviewed: string;
  /** 'staging' until a reviewer confirms the writing reads naturally. */
  publishEnv?: "staging" | "production";
}

export interface LangConfig {
  /** BCP-47 code. */
  code: string;
  /** The html lang attribute. */
  htmlLang: string;
  /** English name of the language (for the report / diagnostics). */
  name: string;
  /** Native script name. */
  script: string;
}
