/**
 * lib/pricing.ts — pricing tiers + canonical price amounts (single source of truth).
 *
 * INR + USD, honest feature lists, no dark patterns. Safety information is never
 * paywalled — that is a product rule, not a tier feature.
 *
 * Report-count limits are NOT duplicated here — they are derived from
 * `lib/entitlements.ts` (the single source of truth for what each plan unlocks).
 */
import { entitlementsFor, canUploadReport } from "@/lib/entitlements";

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
      "1 report every month, kept until you delete it",
      "Doctor-visit PDF",
      "Every value, unit, range and flag in full",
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
      "Unlimited reports",
      "Family profiles (up to 4)",
      "Trend summary across your reports",
      "Summary PDF for your doctor",
      "Grounded results assistant",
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

/**
 * Report allowance per plan, DERIVED from `lib/entitlements.ts` (never a
 * duplicated literal). `null` = unlimited (bypasses the limit). Jan 2027: the free
 * tier is 1 report per calendar month (was 2 EVER); pro and up are unlimited.
 */
export const REPORT_LIMITS: Record<PlanId, number | null> = {
  free: entitlementsFor("free").maxReports,
  pro: entitlementsFor("pro").maxReports,
  unlimited: entitlementsFor("unlimited").maxReports,
  admin: entitlementsFor("admin").maxReports,
};

/**
 * Does this plan bypass the report-count limit entirely?
 * True only for plans with no cap (`pro`, `unlimited`, `admin`). An
 * unknown/invalid plan value is treated as the most restrictive case (no bypass).
 */
export function planBypassesReportLimit(
  plan: string | null | undefined,
): boolean {
  return entitlementsFor(plan).maxReports === null;
}

/**
 * May a user on `plan` who already stores `used` reports submit another?
 * Delegates to the entitlements source of truth. Unlimited/admin/pro plans
 * always may; an unknown plan fails closed to free entitlements.
 */
export function isWithinReportLimit(
  plan: string | null | undefined,
  used: number,
): boolean {
  return canUploadReport(plan, used);
}

export function formatINR(amount: number): string {
  return amount === 0 ? "Free" : `₹${amount}`;
}

export function formatUSD(amount: number): string {
  return amount === 0 ? "Free" : `$${amount.toFixed(2)}`;
}

// --- Canonical price amounts (Session B, Phase 1.3). -------------------------
/**
 * Amounts are stored in the SMALLEST currency unit (paise for INR, cents for
 * USD) as the canonical value; display strings are derived from these — never
 * formatted-then-parsed. This keeps the money integer-exact.
 *
 *   India:  monthly ₹299   annual ₹2,499   lifetime ₹4,999
 *   Global: monthly $7.99  annual $59      lifetime $99
 */
export type Currency = "INR" | "USD";
export type BillingInterval = "monthly" | "annual" | "lifetime";

/** Canonical prices in minor units (paise / cents), keyed by currency. */
export const PRICE_MINOR: Record<Currency, Record<BillingInterval, number>> = {
  INR: { monthly: 29_900, annual: 249_900, lifetime: 499_900 },
  USD: { monthly: 799, annual: 5_900, lifetime: 9_900 },
};

/** The founding-lifetime cohort is capped at this many seats. A real cap. */
export const LIFETIME_SEAT_CAP = 100;

/** The currency symbol for a currency. */
export function currencySymbol(currency: Currency): string {
  return currency === "INR" ? "₹" : "$";
}

/**
 * Format a canonical minor-unit amount for display. INR uses Indian digit
 * grouping and no decimals for whole rupees; USD shows cents only when present.
 */
export function formatMinor(currency: Currency, minor: number): string {
  const major = minor / 100;
  if (currency === "INR") {
    return `₹${major.toLocaleString("en-IN")}`;
  }
  return Number.isInteger(major) ? `$${major}` : `$${major.toFixed(2)}`;
}

/** Honest annual saving vs paying monthly for a year, as a rounded percentage. */
export function annualSavingsPercent(currency: Currency): number {
  const m = PRICE_MINOR[currency];
  const yearlyIfMonthly = m.monthly * 12;
  if (yearlyIfMonthly <= 0) return 0;
  return Math.round(((yearlyIfMonthly - m.annual) / yearlyIfMonthly) * 100);
}
