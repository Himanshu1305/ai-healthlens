/**
 * content/i18n/pattern-types.ts — NIGHT5 Group E. The shared shape for a
 * natively-written language pattern page (Spanish, Portuguese, …). Mirrors the
 * Hindi pattern model; the slug is the English pattern's slug (hreflang counterpart).
 */
export interface LangPatternFaq {
  q: string;
  a: string;
}

export interface LangPatternPage {
  /** Same slug as the English pattern page (hreflang counterpart). */
  slug: string;
  h1: string;
  metaDescription: string;
  comfortNote: string;
  whyTogether: string;
  /** Benign/common causes first, each cited to a named body. */
  commonCauses: Array<{ cause: string; sourceBody: string }>;
  cannotDetermine: string;
  faqs: LangPatternFaq[];
  lastReviewed: string;
}
