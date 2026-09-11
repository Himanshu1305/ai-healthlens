/**
 * content/patterns/types.ts — Session 2 Task 2. The /patterns/[slug] cluster:
 * the authoritative page for each common multi-parameter blood-test pattern
 * (e.g. low haemoglobin + low MCV). Every page is DETERMINISTIC and cited — it
 * names what doctors read together and why, what the pattern CANNOT determine,
 * and the tests a doctor may consider next. It NEVER states a diagnosis (T2).
 */

export interface PatternFaq {
  q: string;
  a: string;
}

/** One parameter in a pattern, with its direction and its /parameters slug. */
export interface PatternParam {
  /** Display label (canonical parameter name). */
  label: string;
  /** The direction that defines the pattern. */
  direction: "low" | "high" | "normal";
  /** The /parameters/[slug] this links to (must be a published parameter). */
  paramSlug: string;
}

export interface PatternSource {
  body: string;
  detail: string;
  year?: string;
}

export interface PatternPage {
  slug: string;
  /** The clinical name doctors use for the pattern (describes the shape, not a
   *  diagnosis) — e.g. "microcytic pattern". */
  patternName: string;
  /** The parameters that define the pattern, in reading order. */
  params: PatternParam[];
  /** The primary search phrase (appears in H1 + meta). */
  primaryKeyword: string;
  /** Why a doctor reads these together — one clause, no diagnosis. */
  whyTogether: string;
  /** The citing body for why they are read together. */
  source: PatternSource;
  /** The tests a doctor usually considers next (names tests only, never drugs). */
  nextTests: string;
  nextTestsSource: PatternSource;
  /** What this pattern CANNOT determine — explicit, plain, never a diagnosis. */
  cannotDetermine: string;
  /** The panel pillar this belongs to (/parameters/panels/[slug]). */
  relatedPanelSlug: string;
  /** The condition page this relates to (/conditions/[slug]), when one applies. */
  relatedConditionSlug?: string;
  /**
   * Session 3 Task 1 — opening comfort note: 1–2 sentences acknowledging that
   * seeing flagged results feels worrying, normalising the pattern as common, and
   * reassuring the reader without any clinical claim. Second person, plain, calm.
   * Passes the T2 line (no diagnosis, no prediction).
   */
  comfortNote: string;
  /**
   * Session 3 Task 1 — benign/common causes listed FIRST (the key ordering
   * decision). Each is plain-language and cited. Serious conditions are NEVER
   * listed here — this field is for reassurance only.
   */
  commonCauses: Array<{ cause: string; source: PatternSource }>;
  /**
   * Session 3 Task 1 — the food hub slug this pattern connects to, when a relevant
   * hub exists (links to /foods/[slug] via FoodSummaryCard). Absent = no food card.
   */
  foodHubSlug?: string;
  /**
   * Session 3 Task 1 — an evidence-backed lifestyle note (1–2 sentences), with a
   * named source. Only set where strong evidence exists; never prescriptive; never
   * set for CBC, thyroid or (most) kidney patterns where evidence is weak/complex.
   */
  lifestyleNote?: string;
  lifestyleSource?: PatternSource;
  faqs: PatternFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}
