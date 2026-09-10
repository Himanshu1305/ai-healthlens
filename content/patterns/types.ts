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
  faqs: PatternFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}
