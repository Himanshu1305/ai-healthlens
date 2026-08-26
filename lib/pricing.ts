/**
 * lib/pricing.ts — pricing tiers as constants (single source of truth).
 *
 * INR + USD, honest feature lists, no dark patterns. Prices are indicative
 * during early access (see the pricing page copy). Safety information is never
 * paywalled — that is a product rule, not a tier feature.
 */
export interface PricingTier {
  id: "free" | "pro" | "unlimited";
  name: string;
  priceINR: number;
  priceUSD: number;
  tagline: string;
  features: string[];
  highlight?: boolean;
}

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    priceINR: 0,
    priceUSD: 0,
    tagline: "Understand a report, at no cost.",
    features: [
      "1 report per month",
      "Your first report analyzed in full depth",
      "Plain-language explanations",
      "Questions to bring to your doctor",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    priceINR: 299,
    priceUSD: 4.99,
    tagline: "For keeping track over time.",
    highlight: true,
    features: [
      "10 reports per month",
      "Family profiles",
      "Timeline & trends across reports",
      "Downloadable PDF summaries",
      "Everything in Free",
    ],
  },
  {
    id: "unlimited",
    name: "Unlimited",
    priceINR: 799,
    priceUSD: 12.99,
    tagline: "For deeper, ongoing questions.",
    features: [
      "Unlimited reports",
      "Grounded chat about your results",
      "Everything in Pro",
    ],
  },
];

/**
 * Report-count limits per plan (Batch 2, Phase 1).
 *
 * The free tier is capped; paid tiers scale up; `unlimited` (and the internal
 * `admin` plan) BYPASS the monthly report-count limit entirely — `null` means
 * "no cap". This is the single place the bypass condition lives, so the founder
 * account (plan = 'unlimited') can upload as many reports as needed for testing.
 * `admin` is a valid plan value (widened via scripts/allow-admin-plan.sql) and
 * also bypasses, so the admin account is never blocked by a quota.
 */
export type PlanId = "free" | "pro" | "unlimited" | "admin";

/** Monthly report allowance per plan. `null` = unlimited (bypasses the limit). */
export const REPORT_LIMITS: Record<PlanId, number | null> = {
  free: 1,
  pro: 10,
  unlimited: null,
  admin: null,
};

/**
 * Does this plan bypass the monthly report-count limit entirely?
 * True only for plans with no cap (`unlimited`, `admin`). An unknown/invalid
 * plan value is treated as the most restrictive case (no bypass).
 */
export function planBypassesReportLimit(
  plan: string | null | undefined,
): boolean {
  return REPORT_LIMITS[(plan ?? "free") as PlanId] === null;
}

/**
 * May a user on `plan` who has already used `usedThisMonth` reports this month
 * submit another? Unlimited/admin plans always may (they bypass the cap); an
 * unknown plan is treated as having no allowance (fails closed).
 */
export function isWithinReportLimit(
  plan: string | null | undefined,
  usedThisMonth: number,
): boolean {
  const limit = REPORT_LIMITS[(plan ?? "free") as PlanId];
  if (limit === null) return true; // unlimited / admin — bypass
  if (limit === undefined) return false; // unknown plan — fail closed
  return usedThisMonth < limit;
}

export function formatINR(amount: number): string {
  return amount === 0 ? "Free" : `₹${amount}`;
}

export function formatUSD(amount: number): string {
  return amount === 0 ? "Free" : `$${amount.toFixed(2)}`;
}
