/**
 * tests/fixtures/payments.ts — shared payment fixtures (Session A).
 *
 * Payment tests need signed and tampered Razorpay callbacks (built with a KNOWN
 * test secret) plus users in specific states. User seeding reuses the Session B
 * helpers (seedUser/cleanupUsers) — NEVER the founder account, which is live and
 * `unlimited`. Every real API call is mocked; the only real Razorpay calls are in
 * the Phase 9 manual verification with test keys.
 */
import {
  signHmacHex,
  subscriptionMessage,
  orderMessage,
} from "@/lib/payments/crypto";
import type { RazorpayClient } from "@/lib/payments/razorpay";

/** A known test secret — NEVER a live Razorpay secret. */
export const TEST_KEY_SECRET = "rzp_test_secret_KNOWN_FIXTURE_0001";
export const TEST_WEBHOOK_SECRET = "whsec_test_KNOWN_FIXTURE_0002";
export const TEST_KEY_ID = "rzp_test_KNOWN_FIXTURE";

export interface SubscriptionCallback {
  razorpay_payment_id: string;
  razorpay_subscription_id: string;
  razorpay_signature: string;
}
export interface OrderCallback {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

/** A subscription callback with a VALID signature over payment_id|subscription_id. */
export async function signedSubscriptionCallback(
  paymentId = "pay_TEST123",
  subscriptionId = "sub_TEST123",
  secret = TEST_KEY_SECRET,
): Promise<SubscriptionCallback> {
  const sig = await signHmacHex(secret, subscriptionMessage(paymentId, subscriptionId));
  return {
    razorpay_payment_id: paymentId,
    razorpay_subscription_id: subscriptionId,
    razorpay_signature: sig,
  };
}

/** An order callback with a VALID signature over order_id|payment_id. */
export async function signedOrderCallback(
  orderId = "order_TEST123",
  paymentId = "pay_TEST123",
  secret = TEST_KEY_SECRET,
): Promise<OrderCallback> {
  const sig = await signHmacHex(secret, orderMessage(orderId, paymentId));
  return {
    razorpay_payment_id: paymentId,
    razorpay_order_id: orderId,
    razorpay_signature: sig,
  };
}

/** A subscription callback whose signature is TAMPERED (invalid). */
export async function tamperedSubscriptionCallback(): Promise<SubscriptionCallback> {
  const good = await signedSubscriptionCallback();
  return { ...good, razorpay_signature: good.razorpay_signature.replace(/.$/, "0") + "ff" };
}

/**
 * A fake Razorpay client that records calls and returns canned ids. Lets tests
 * assert the plan/amount/notes the server sent WITHOUT any network.
 */
export interface FakeRzp extends RazorpayClient {
  calls: {
    subscription: Array<{ planId: string; userId: string; notes: Record<string, string> }>;
    order: Array<{ amount: number; currency: string; notes: Record<string, string> }>;
    cancel: Array<{ id: string; cancelAtCycleEnd?: boolean }>;
  };
  fetchPaymentResult?: Record<string, unknown>;
  fetchSubscriptionResult?: Record<string, unknown>;
  fetchOrderResult?: Record<string, unknown>;
}

export function fakeRzp(overrides: Partial<FakeRzp> = {}): FakeRzp {
  const calls: FakeRzp["calls"] = { subscription: [], order: [], cancel: [] };
  return {
    calls,
    async createSubscription(a) {
      calls.subscription.push({ planId: a.planId, userId: a.userId, notes: a.notes });
      return { id: "sub_FAKE", status: "created" };
    },
    async createOrder(a) {
      calls.order.push({ amount: a.amount, currency: a.currency, notes: a.notes });
      return { id: "order_FAKE", status: "created", amount: a.amount, currency: a.currency };
    },
    async fetchSubscription() {
      return overrides.fetchSubscriptionResult ?? {};
    },
    async fetchPayment() {
      return overrides.fetchPaymentResult ?? {};
    },
    async fetchOrder() {
      return overrides.fetchOrderResult ?? {};
    },
    async cancelSubscription(id, opts) {
      calls.cancel.push({ id, cancelAtCycleEnd: opts?.cancelAtCycleEnd });
      return { id, status: "cancelled" };
    },
    ...overrides,
  } as FakeRzp;
}
