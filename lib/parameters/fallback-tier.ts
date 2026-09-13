/**
 * lib/parameters/fallback-tier.ts — NIGHT23 Task 6. The three-tier display
 * decision for a results-card parameter. Pure.
 *
 *  Tier 1 — a content page exists (oneLiner present) → full explanation.
 *  Tier 2 — no page, but a T2-passed fallback description is available → one-liner.
 *  Tier 3 — no page, no fallback → the rewritten, non-dead-end message.
 */
export type FallbackTier = 1 | 2 | 3;

export interface TierResult {
  tier: FallbackTier;
  text: string;
}

/** The Tier-3 message (replaces the old flat "no description" dead-end). */
export function tier3Message(parameterName: string): string {
  return `${parameterName} — we don't recognise this test in our library yet. Make a note to ask your doctor what it measures and whether your value is in the expected range for you.`;
}

/**
 * NIGHT23 Task 7 — the set of parameters still UNEXPLAINED (Tier 3): no content
 * page AND no fallback description. A parameter that gained a Tier-2 description is
 * excluded, so any "we couldn't explain these" count/teaser reflects Tier 3 only.
 */
export function unexplainedParameters(
  params: { canonical: string; hasPage: boolean }[],
  fallbackByCanonical: Map<string, string>,
): string[] {
  return params
    .filter((p) => !p.hasPage && !(fallbackByCanonical.get(p.canonical)?.trim()))
    .map((p) => p.canonical);
}

export function fallbackTier(args: {
  parameterName: string;
  oneLiner?: string | null;
  fallbackDescription?: string | null;
}): TierResult {
  const oneLiner = (args.oneLiner ?? "").trim();
  if (oneLiner) return { tier: 1, text: oneLiner };
  const fb = (args.fallbackDescription ?? "").trim();
  if (fb) return { tier: 2, text: fb };
  return { tier: 3, text: tier3Message(args.parameterName) };
}
