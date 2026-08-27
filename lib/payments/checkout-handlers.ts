/**
 * lib/payments/checkout-handlers.ts — the checkout orchestration, injectable and
 * pure enough to unit-test without Next/Supabase. The route handlers extract the
 * authenticated user + parse the body, then delegate here.
 *
 * INVARIANTS asserted by tests:
 *   - an unauthenticated request is rejected (401) before anything else
 *   - the currency is derived SERVER-SIDE from the declared region, never the
 *     client; a client-supplied amount/currency is ignored
 *   - the response NEVER contains the key secret — only the public key id
 *   - a lifetime order is refused when seats are exhausted
 */
import { stateNameForCode, isValidStateCode } from "@/lib/invoices/india-states";
import type { BillingCycle } from "@/lib/payments/plans";
import type { RazorpayClient, RzpNotes } from "@/lib/payments/razorpay";
import {
  planSubscriptionCheckout,
  planLifetimeCheckout,
  isRegionComplete,
  preferredMethodFor,
  type DeclaredRegion,
} from "@/lib/payments/checkout";

export interface CheckoutResult {
  status: number;
  json: Record<string, unknown>;
}

export interface PersistedRegion {
  buyer_country: string;
  buyer_state: string | null;
  buyer_state_code: string | null;
}

export interface CheckoutDeps {
  /** The PUBLIC key id (never the secret). */
  keyId: string | undefined;
  rzp: RazorpayClient;
  /** Persist the declared place of supply to the user's profile. */
  persistRegion: (region: PersistedRegion) => Promise<void>;
  /** Read the lifetime seat counter (lifetime only). */
  readSeats?: () => Promise<{ claimed: number; cap: number } | null>;
  now?: Date;
}

interface RawBody {
  cycle?: unknown;
  country?: unknown;
  stateCode?: unknown;
  // A client may send these; the server MUST ignore them.
  amount?: unknown;
  currency?: unknown;
}

/** Parse + validate the declared region from an untrusted body. */
function parseRegion(body: RawBody): { region: DeclaredRegion } | { error: CheckoutResult } {
  const country = typeof body.country === "string" ? body.country.trim().toUpperCase() : "";
  if (!country) {
    return { error: { status: 400, json: { error: "region_required" } } };
  }
  const stateCodeRaw = typeof body.stateCode === "string" ? body.stateCode.trim() : "";
  const region: DeclaredRegion = { country, stateCode: stateCodeRaw || null };

  if (country === "IN") {
    if (!region.stateCode || !isValidStateCode(region.stateCode)) {
      return { error: { status: 400, json: { error: "state_required" } } };
    }
  }
  if (!isRegionComplete(region)) {
    return { error: { status: 400, json: { error: "region_incomplete" } } };
  }
  return { region };
}

function persistedFrom(region: DeclaredRegion): PersistedRegion {
  return {
    buyer_country: region.country,
    buyer_state: region.country === "IN" ? stateNameForCode(region.stateCode) : null,
    buyer_state_code: region.country === "IN" ? region.stateCode : null,
  };
}

function notesFrom(region: DeclaredRegion, taxMode: string, product: string, userId: string): RzpNotes {
  const persisted = persistedFrom(region);
  return {
    userId,
    buyer_country: persisted.buyer_country,
    buyer_state: persisted.buyer_state ?? "",
    buyer_state_code: persisted.buyer_state_code ?? "",
    tax_mode: taxMode,
    product,
  };
}

/** Subscription checkout: pick the plan by currency+cycle, create it, return ids. */
export async function buildSubscriptionCheckout(
  userId: string | null,
  body: RawBody,
  deps: CheckoutDeps,
): Promise<CheckoutResult> {
  if (!userId) return { status: 401, json: { error: "unauthenticated" } };
  if (!deps.keyId) return { status: 503, json: { error: "payments_unconfigured" } };

  const cycle = body.cycle;
  if (cycle !== "monthly" && cycle !== "annual") {
    return { status: 400, json: { error: "invalid_cycle" } };
  }
  const parsed = parseRegion(body);
  if ("error" in parsed) return parsed.error;
  const { region } = parsed;

  // Currency + plan are derived SERVER-SIDE from the declared region. Any
  // client-supplied amount/currency in `body` is ignored entirely.
  const plan = planSubscriptionCheckout(region, cycle as BillingCycle, deps.now);

  await deps.persistRegion(persistedFrom(region));

  const sub = await deps.rzp.createSubscription({
    planId: plan.planId,
    userId,
    notes: notesFrom(region, plan.taxMode, "subscription", userId),
  });

  return {
    status: 200,
    json: {
      subscriptionId: sub.id,
      keyId: deps.keyId, // PUBLIC key only — never the secret
      currency: plan.currency,
      amount: plan.amount,
      preferredMethod: preferredMethodFor(plan.currency),
    },
  };
}

/** Lifetime checkout: check the seat cap, create a one-time order, return ids. */
export async function buildLifetimeCheckout(
  userId: string | null,
  body: RawBody,
  deps: CheckoutDeps,
): Promise<CheckoutResult> {
  if (!userId) return { status: 401, json: { error: "unauthenticated" } };
  if (!deps.keyId) return { status: 503, json: { error: "payments_unconfigured" } };

  const parsed = parseRegion(body);
  if ("error" in parsed) return parsed.error;
  const { region } = parsed;

  // Seat gate BEFORE creating the order — refuse cleanly when sold out.
  const seats = deps.readSeats ? await deps.readSeats() : null;
  if (seats && seats.claimed >= seats.cap) {
    return { status: 409, json: { error: "sold_out", cap: seats.cap } };
  }

  const plan = planLifetimeCheckout(region);
  await deps.persistRegion(persistedFrom(region));

  const order = await deps.rzp.createOrder({
    amount: plan.amount,
    currency: plan.currency,
    notes: notesFrom(region, plan.taxMode, "lifetime", userId),
  });

  return {
    status: 200,
    json: {
      orderId: order.id,
      keyId: deps.keyId,
      currency: plan.currency,
      amount: plan.amount,
    },
  };
}
