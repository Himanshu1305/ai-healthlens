/**
 * lib/payments/plans.ts — the SINGLE SOURCE OF TRUTH for Razorpay plan selection.
 *
 * No other file in the codebase may contain a Razorpay plan ID. Checkout reads
 * the right plan from here based on currency, billing cycle, and the date (the
 * founding window). All amounts are stored in the SMALLEST currency unit (paise
 * for INR, cents for USD) so the money is integer-exact.
 *
 * FOUNDING WINDOW (final — do not deviate). A subscriber who signs up on or
 * before 30 September 2026 (IST, inclusive) gets the founding price for the LIFE
 * of the subscription — Razorpay enforces the lock because the subscription stays
 * bound to its plan ID. The only logic here is choosing the right plan at
 * checkout. From 1 October 2026 (IST) onward, checkout uses the standard plans.
 *
 * TEST MODE ONLY. Every plan ID below is a Razorpay *test* credential. Going live
 * is a separate, deliberate step by the founder.
 *
 * NOTE: two plans exist in the Razorpay account but must NEVER be referenced and
 * deliberately do NOT appear anywhere in this file — a superseded ₹2,499 plan and
 * a mis-created "Monthly" plan that actually bills yearly. Their IDs are omitted
 * on purpose so they can never be selected by accident.
 */

export type BillingCycle = "monthly" | "annual";
export type PayCurrency = "INR" | "USD";

/**
 * The founding window closes at the end of 30 September 2026, IST (inclusive).
 * Stored as an ISO-8601 instant with the +05:30 offset so the boundary is an
 * absolute point in time — never a local-clock interpretation.
 */
export const FOUNDING_WINDOW_ENDS = "2026-09-30T23:59:59+05:30";
const FOUNDING_WINDOW_END_MS = Date.parse(FOUNDING_WINDOW_ENDS);

/** Founding plan IDs (test mode). Used on or before 30 Sep 2026 IST. */
// Exported so tests assert against the single source of truth instead of
// re-hardcoding IDs that could drift out of sync again (CLEANUP C7).
export const FOUNDING_PLAN_IDS: Record<PayCurrency, Record<BillingCycle, string>> = {
  INR: { monthly: "plan_TX3i2btTQXMW15", annual: "plan_TX3iyx930gGzol" },
  USD: { monthly: "plan_TX3k17GWy1oE0Q", annual: "plan_TX3lG3BC2NMWyY" },
};

/** Standard plan IDs (test mode). Used from 1 Oct 2026 IST. */
export const STANDARD_PLAN_IDS: Record<PayCurrency, Record<BillingCycle, string>> = {
  INR: { monthly: "plan_TUkaosL2L34XFT", annual: "plan_TX3o1kmxtvVPLf" },
  USD: { monthly: "plan_TX3p09b2GbVABG", annual: "plan_TX3uerna04UgzL" },
};

/**
 * Founding amounts in the smallest unit (paise / cents), GST-inclusive.
 *   India:  ₹199 monthly · ₹1,499 annual
 *   Global: $4.99 monthly · $39.99 annual
 */
const FOUNDING_AMOUNTS: Record<PayCurrency, Record<BillingCycle, number>> = {
  INR: { monthly: 19_900, annual: 149_900 },
  USD: { monthly: 499, annual: 3_999 },
};

/**
 * Standard amounts in the smallest unit (paise / cents), GST-inclusive.
 *   India:  ₹299 monthly · ₹1,999 annual
 *   Global: $7.99 monthly · $49 annual
 */
const STANDARD_AMOUNTS: Record<PayCurrency, Record<BillingCycle, number>> = {
  INR: { monthly: 29_900, annual: 199_900 },
  USD: { monthly: 799, annual: 4_900 },
};

/**
 * Founding-lifetime one-time amounts (smallest unit). This is a one-time Order,
 * NOT a subscription — capped at 100 seats total (lifetime_seats).
 *   ₹4,999 → 499900 paise · $99 → 9900 cents
 */
export const LIFETIME_AMOUNTS: Record<PayCurrency, number> = {
  INR: 499_900,
  USD: 9_900,
};

const CURRENCIES: readonly PayCurrency[] = ["INR", "USD"];
const CYCLES: readonly BillingCycle[] = ["monthly", "annual"];

function assertValid(currency: PayCurrency, cycle: BillingCycle): void {
  if (!CURRENCIES.includes(currency)) {
    throw new Error(`unknown pay currency: ${String(currency)}`);
  }
  if (!CYCLES.includes(cycle)) {
    throw new Error(`unknown billing cycle: ${String(cycle)}`);
  }
}

/**
 * Is the founding window open at `now`? Inclusive of the boundary instant
 * (2026-09-30T23:59:59+05:30). Compares absolute instants, so a date supplied in
 * any timezone is interpreted correctly — the classic off-by-one (treating an IST
 * boundary as UTC) cannot happen.
 */
export function isFoundingWindowOpen(now: Date = new Date()): boolean {
  return now.getTime() <= FOUNDING_WINDOW_END_MS;
}

/**
 * The Razorpay plan ID to charge for a currency + cycle at time `now`. Founding
 * plan on/before 30 Sep 2026 IST; standard plan from 1 Oct 2026 IST.
 */
export function planIdFor(
  currency: PayCurrency,
  cycle: BillingCycle,
  now: Date = new Date(),
): string {
  assertValid(currency, cycle);
  const table = isFoundingWindowOpen(now) ? FOUNDING_PLAN_IDS : STANDARD_PLAN_IDS;
  return table[currency][cycle];
}

/**
 * The amount to charge for a currency + cycle at time `now`, in the SMALLEST
 * currency unit (paise / cents). Matches the plan `planIdFor` returns.
 */
export function amountFor(
  currency: PayCurrency,
  cycle: BillingCycle,
  now: Date = new Date(),
): number {
  assertValid(currency, cycle);
  const table = isFoundingWindowOpen(now) ? FOUNDING_AMOUNTS : STANDARD_AMOUNTS;
  return table[currency][cycle];
}

/** The one-time founding-lifetime amount for a currency (smallest unit). */
export function lifetimeAmountFor(currency: PayCurrency): number {
  if (!CURRENCIES.includes(currency)) {
    throw new Error(`unknown pay currency: ${String(currency)}`);
  }
  return LIFETIME_AMOUNTS[currency];
}

export interface PlanDisplayAmounts {
  /** Whether the founding window is open at `now`. */
  founding: boolean;
  /** Per-currency amounts (smallest unit) for the price cards. */
  amounts: Record<PayCurrency, { monthly: number; annual: number; lifetime: number }>;
  /** Per-currency annual saving vs 12× monthly, as a rounded percent. */
  annualSavingsPercent: Record<PayCurrency, number>;
}

/**
 * REGRESSIONS finding G: the ONE source of truth for what the pricing PAGE shows.
 * Reads the SAME founding/standard tables `amountFor` charges from, so the
 * displayed price can never diverge from checkout — and it is window-aware, so it
 * is correct on BOTH sides of FOUNDING_WINDOW_ENDS. No hardcoded price ever lives
 * on the page again.
 */
export function planAmountsForDisplay(now: Date = new Date()): PlanDisplayAmounts {
  const founding = isFoundingWindowOpen(now);
  const table = founding ? FOUNDING_AMOUNTS : STANDARD_AMOUNTS;
  const build = (c: PayCurrency) => ({
    monthly: table[c].monthly,
    annual: table[c].annual,
    lifetime: LIFETIME_AMOUNTS[c],
  });
  const savings = (c: PayCurrency) =>
    Math.round((1 - table[c].annual / (table[c].monthly * 12)) * 100);
  return {
    founding,
    amounts: { INR: build("INR"), USD: build("USD") },
    annualSavingsPercent: { INR: savings("INR"), USD: savings("USD") },
  };
}
