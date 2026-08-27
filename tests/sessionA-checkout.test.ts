/**
 * tests/sessionA-checkout.test.ts — Session A, Phase 3.
 *
 * The checkout decision (currency integrity), HMAC verification, and the Razorpay
 * request construction. The server ALWAYS decides currency/plan/amount from the
 * DECLARED region; a client-supplied amount/currency is ignored; the key secret
 * never reaches the browser.
 */
import { describe, it, expect } from "vitest";
import {
  verifyHmacHex,
  signHmacHex,
  subscriptionMessage,
  orderMessage,
} from "@/lib/payments/crypto";
import {
  buildSubscriptionCheckout,
  buildLifetimeCheckout,
} from "@/lib/payments/checkout-handlers";
import { planIdFor, amountFor, lifetimeAmountFor } from "@/lib/payments/plans";
import { createRazorpayClient } from "@/lib/payments/razorpay";
import { fakeRzp, TEST_KEY_SECRET } from "@/tests/fixtures/payments";

const KEY_ID = "rzp_test_PUBLICKEY";
const BEFORE = new Date("2026-08-27T12:00:00+05:30"); // founding window open
const AFTER = new Date("2026-10-15T12:00:00+05:30"); // standard window

function deps(rzp = fakeRzp(), extra: Record<string, unknown> = {}) {
  return {
    keyId: KEY_ID,
    rzp,
    persistRegion: async () => {},
    now: BEFORE,
    ...extra,
  };
}

describe("sessionA checkout — positive", () => {
  it("creates a subscription with the correct plan for the date and currency", async () => {
    const rzp = fakeRzp();
    const res = await buildSubscriptionCheckout(
      "user_1",
      { cycle: "monthly", country: "IN", stateCode: "36" },
      deps(rzp),
    );
    expect(res.status).toBe(200);
    expect(rzp.calls.subscription[0].planId).toBe(planIdFor("INR", "monthly", BEFORE));
    expect(res.json.currency).toBe("INR");
    expect(res.json.amount).toBe(amountFor("INR", "monthly", BEFORE));
    // INR → UPI Autopay preferred.
    expect(res.json.preferredMethod).toBe("upi");
  });

  it("the subscription notes carry the tax mode and place of supply", async () => {
    const rzp = fakeRzp();
    await buildSubscriptionCheckout(
      "user_1",
      { cycle: "monthly", country: "IN", stateCode: "36" },
      deps(rzp),
    );
    const notes = rzp.calls.subscription[0].notes;
    expect(notes.tax_mode).toBe("CGST_SGST");
    expect(notes.buyer_country).toBe("IN");
    expect(notes.buyer_state_code).toBe("36");
    expect(notes.product).toBe("subscription");
  });

  it("a lifetime order is created with the right amount", async () => {
    const rzp = fakeRzp();
    const res = await buildLifetimeCheckout(
      "user_1",
      { country: "IN", stateCode: "36" },
      deps(rzp, { readSeats: async () => ({ claimed: 5, cap: 100 }) }),
    );
    expect(res.status).toBe(200);
    expect(rzp.calls.order[0].amount).toBe(lifetimeAmountFor("INR"));
    expect(res.json.currency).toBe("INR");
  });

  it("HMAC verification returns true for a correctly signed message", async () => {
    const msg = subscriptionMessage("pay_1", "sub_1");
    const sig = await signHmacHex(TEST_KEY_SECRET, msg);
    expect(await verifyHmacHex(TEST_KEY_SECRET, msg, sig)).toBe(true);
  });
});

describe("sessionA checkout — negative", () => {
  it("HMAC returns false for a tampered message", async () => {
    const msg = orderMessage("order_1", "pay_1");
    const sig = await signHmacHex(TEST_KEY_SECRET, msg);
    expect(await verifyHmacHex(TEST_KEY_SECRET, orderMessage("order_1", "pay_TAMPERED"), sig)).toBe(false);
  });

  it("HMAC returns false — not a throw — for malformed hex", async () => {
    await expect(verifyHmacHex(TEST_KEY_SECRET, "any", "not-hex!!")).resolves.toBe(false);
    await expect(verifyHmacHex(TEST_KEY_SECRET, "any", "abc")).resolves.toBe(false); // odd length
    await expect(verifyHmacHex(TEST_KEY_SECRET, "any", "")).resolves.toBe(false);
  });

  it("an unauthenticated checkout request is rejected", async () => {
    const sub = await buildSubscriptionCheckout(null, { cycle: "monthly", country: "IN", stateCode: "36" }, deps());
    const life = await buildLifetimeCheckout(null, { country: "IN", stateCode: "36" }, deps());
    expect(sub.status).toBe(401);
    expect(life.status).toBe(401);
  });

  it("the key secret never appears in any client payload", async () => {
    const rzp = fakeRzp();
    const res = await buildSubscriptionCheckout(
      "user_1",
      { cycle: "monthly", country: "IN", stateCode: "36" },
      deps(rzp),
    );
    const body = JSON.stringify(res.json);
    expect(body).toContain(KEY_ID); // the PUBLIC key is fine
    expect(body).not.toContain(TEST_KEY_SECRET);
    expect(body.toLowerCase()).not.toContain("secret");
  });

  it("a lifetime order is refused when seats are exhausted", async () => {
    const rzp = fakeRzp();
    const res = await buildLifetimeCheckout(
      "user_1",
      { country: "IN", stateCode: "36" },
      deps(rzp, { readSeats: async () => ({ claimed: 100, cap: 100 }) }),
    );
    expect(res.status).toBe(409);
    expect(res.json.error).toBe("sold_out");
    expect(rzp.calls.order).toHaveLength(0); // no order created when sold out
  });

  it("a client-supplied amount/currency is ignored — the server uses its own", async () => {
    const rzp = fakeRzp();
    const res = await buildSubscriptionCheckout(
      "user_1",
      { cycle: "monthly", country: "IN", stateCode: "36", amount: 1, currency: "USD" },
      deps(rzp),
    );
    // Declared region is IN → INR; the client's amount:1 / currency:USD are ignored.
    expect(res.json.currency).toBe("INR");
    expect(res.json.amount).toBe(amountFor("INR", "monthly", BEFORE));
    expect(rzp.calls.subscription[0].planId).toBe(planIdFor("INR", "monthly", BEFORE));
  });

  it("the Razorpay client sends HTTP Basic auth (key id : secret) to Razorpay, not to the browser", async () => {
    let captured: { url: string; headers: Record<string, string> } | null = null;
    const fakeFetch = (async (url: string, init: RequestInit) => {
      captured = { url: String(url), headers: init.headers as Record<string, string> };
      return new Response(JSON.stringify({ id: "sub_x", status: "created" }), { status: 200 });
    }) as unknown as typeof fetch;
    const client = createRazorpayClient({ keyId: "rzp_test_id", keySecret: "sekret" }, fakeFetch);
    await client.createSubscription({ planId: "plan_x", userId: "u", notes: {} });
    expect(captured!.url).toContain("/v1/subscriptions");
    expect(captured!.headers.Authorization).toBe(`Basic ${btoa("rzp_test_id:sekret")}`);
  });
});

describe("sessionA checkout — edge", () => {
  it("a subscription at 23:59:59 IST on 30 Sep uses the founding plan; at 00:00:01 IST on 1 Oct uses standard", async () => {
    const rzpF = fakeRzp();
    await buildSubscriptionCheckout(
      "u",
      { cycle: "monthly", country: "IN", stateCode: "36" },
      deps(rzpF, { now: new Date("2026-09-30T23:59:59+05:30") }),
    );
    expect(rzpF.calls.subscription[0].planId).toBe(planIdFor("INR", "monthly", BEFORE));

    const rzpS = fakeRzp();
    await buildSubscriptionCheckout(
      "u",
      { cycle: "monthly", country: "IN", stateCode: "36" },
      deps(rzpS, { now: new Date("2026-10-01T00:00:01+05:30") }),
    );
    expect(rzpS.calls.subscription[0].planId).toBe(planIdFor("INR", "monthly", AFTER));
  });

  it("a user with no cf-ipcountry can still complete checkout by choosing manually", async () => {
    const rzp = fakeRzp();
    // No detected country; the user picked US in the modal.
    const res = await buildSubscriptionCheckout("u", { cycle: "annual", country: "US" }, deps(rzp));
    expect(res.status).toBe(200);
    expect(res.json.currency).toBe("USD");
  });

  it("Telangana gets CGST_SGST, any other Indian state gets IGST, USD with no state gets EXPORT", async () => {
    const tg = fakeRzp();
    await buildSubscriptionCheckout("u", { cycle: "monthly", country: "IN", stateCode: "36" }, deps(tg));
    expect(tg.calls.subscription[0].notes.tax_mode).toBe("CGST_SGST");

    const mh = fakeRzp();
    await buildSubscriptionCheckout("u", { cycle: "monthly", country: "IN", stateCode: "27" }, deps(mh));
    expect(mh.calls.subscription[0].notes.tax_mode).toBe("IGST");

    const us = fakeRzp();
    await buildSubscriptionCheckout("u", { cycle: "monthly", country: "US" }, deps(us));
    expect(us.calls.subscription[0].notes.tax_mode).toBe("EXPORT");
  });

  it("India without a state is rejected (a correct tax invoice needs the place of supply)", async () => {
    const res = await buildSubscriptionCheckout("u", { cycle: "monthly", country: "IN" }, deps());
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("state_required");
  });
});
