/**
 * lib/payments/checkout.ts — the pure checkout decision (currency integrity).
 *
 * CURRENCY INTEGRITY (Phase 3.6 — a real refund/trust vector). The charge MUST
 * match what the user was shown, and the invoice currency MUST equal the payment
 * currency. The rules, enforced here so they are unit-testable without a network:
 *
 *   - The currency is decided SERVER-SIDE from the region the user DECLARED in the
 *     checkout modal — never from a client currency parameter.
 *   - The plan chosen always matches that currency (an INR plan can never be used
 *     for a USD checkout, by construction — the currency picks the plan).
 *   - If a displayed currency and the declared region disagree, the DECLARED
 *     REGION WINS (the caller re-renders the price before opening checkout).
 *   - The invoice currency equals the payment currency, always.
 */
import {
  planIdFor,
  amountFor,
  lifetimeAmountFor,
  type PayCurrency,
  type BillingCycle,
} from "@/lib/payments/plans";
import { selectTaxMode, type TaxMode } from "@/lib/invoices/gst";

/** The place of supply the user declared in the checkout modal. */
export interface DeclaredRegion {
  /** ISO country code (e.g. 'IN', 'US'). */
  country: string;
  /** GST state code — required for India, ignored elsewhere. */
  stateCode: string | null;
}

/**
 * The payment currency for a DECLARED country. India → INR, everywhere else →
 * USD. This is the ONLY function that maps region → currency at checkout, and it
 * never reads a client-supplied currency.
 */
export function currencyForDeclaredRegion(country: string): PayCurrency {
  return country?.trim().toUpperCase() === "IN" ? "INR" : "USD";
}

/** The state code that matters for tax — India only; null for the rest. */
function taxStateCode(region: DeclaredRegion): string | null {
  return currencyForDeclaredRegion(region.country) === "INR" ? region.stateCode : null;
}

export interface SubscriptionCheckoutPlan {
  planId: string;
  amount: number; // smallest unit (paise/cents)
  currency: PayCurrency;
  taxMode: TaxMode;
}

/**
 * The subscription plan/amount/currency/tax-mode for a declared region + cycle at
 * time `now`. The currency drives the plan, so they can never disagree.
 */
export function planSubscriptionCheckout(
  region: DeclaredRegion,
  cycle: BillingCycle,
  now?: Date,
): SubscriptionCheckoutPlan {
  const currency = currencyForDeclaredRegion(region.country);
  return {
    planId: planIdFor(currency, cycle, now),
    amount: amountFor(currency, cycle, now),
    currency,
    taxMode: selectTaxMode({ currency, stateCode: taxStateCode(region) }),
  };
}

export interface LifetimeCheckoutPlan {
  amount: number;
  currency: PayCurrency;
  taxMode: TaxMode;
}

/** The lifetime one-time amount/currency/tax-mode for a declared region. */
export function planLifetimeCheckout(region: DeclaredRegion): LifetimeCheckoutPlan {
  const currency = currencyForDeclaredRegion(region.country);
  return {
    amount: lifetimeAmountFor(currency),
    currency,
    taxMode: selectTaxMode({ currency, stateCode: taxStateCode(region) }),
  };
}

/** For an INR checkout we explicitly prefer UPI Autopay; USD has no UPI rail. */
export function preferredMethodFor(currency: PayCurrency): "upi" | undefined {
  return currency === "INR" ? "upi" : undefined;
}

/**
 * Is the declared region complete enough to issue a correct tax invoice? India
 * REQUIRES a state code (place of supply); everywhere else the country suffices.
 */
export function isRegionComplete(region: DeclaredRegion): boolean {
  if (!region.country?.trim()) return false;
  if (currencyForDeclaredRegion(region.country) === "INR") {
    return !!region.stateCode?.trim();
  }
  return true;
}
