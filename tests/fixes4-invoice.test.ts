/**
 * FIXES4 Phase 1 — invoice attribution (findings A, B).
 *
 * The orphaned invoice: a per-charge order/payment carries NO Razorpay notes, so
 * `notes.userId`/buyer were empty and the invoice was issued with a null user_id.
 * The fix resolves the paying user from the request SESSION (authoritative) and
 * sources the buyer name + place of supply from the profile. These unit tests
 * prove the grant now always carries a non-null user_id + buyer name when a
 * session is known, even with empty notes — the orphan can't recur.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect, vi } from "vitest";
import {
  handleVerifyPayment,
  type GrantInput,
  type GrantResult,
  type SessionAttribution,
} from "@/lib/payments/verify-handler";
import { buildSubscriptionCheckout } from "@/lib/payments/checkout-handlers";
import {
  fakeRzp,
  signedSubscriptionCallback,
  TEST_KEY_SECRET,
} from "@/tests/fixtures/payments";

function grantSpy(result: Partial<GrantResult> = {}) {
  const calls: GrantInput[] = [];
  const fn = vi.fn(async (input: GrantInput): Promise<GrantResult> => {
    calls.push(input);
    return { alreadyProcessed: false, invoiceNo: "RMR/26-27/0002", lifetimeCapped: false, ...result };
  });
  return { fn, calls };
}
const fx = async () => ({ rate: 83, isFallback: false, source: "test", asOf: null });

const SESSION: SessionAttribution = {
  userId: "user_session",
  buyerName: "Sahil Sharma",
  buyerCountry: "IN",
  buyerState: "Telangana",
  buyerStateCode: "36",
};

describe("FIXES4 P1 positive: attribution from the session", () => {
  it("a new payment grants with a non-null user_id + buyer name from the session", async () => {
    const cb = await signedSubscriptionCallback("pay_a", "sub_a");
    // The per-charge entities carry NO notes (the orphan scenario).
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: {} },
    });
    const grant = grantSpy();
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, session: SESSION },
    );
    expect(res.status).toBe(200);
    const input = grant.calls[0];
    expect(input.userId).toBe("user_session"); // never null
    expect(input.buyerName).toBe("Sahil Sharma"); // sourced, no longer hardcoded null
    expect(input.buyerState).toBe("Telangana");
    expect(input.buyerStateCode).toBe("36");
  });

  it("the session is PREFERRED over Razorpay notes", async () => {
    const cb = await signedSubscriptionCallback("pay_b", "sub_b");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: {
        status: "active",
        notes: { userId: "notes_user", buyer_state: "Goa", buyer_state_code: "30" },
      },
    });
    const grant = grantSpy();
    await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, session: SESSION },
    );
    expect(grant.calls[0].userId).toBe("user_session"); // session wins over notes_user
    expect(grant.calls[0].buyerState).toBe("Telangana");
  });
});

describe("FIXES4 P1 negative (critical)", () => {
  it("with a session, the grant NEVER receives a null user_id (orphan cannot recur)", async () => {
    const cb = await signedSubscriptionCallback("pay_c", "sub_c");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: {} }, // empty notes
    });
    const grant = grantSpy();
    await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, session: SESSION },
    );
    expect(grant.calls[0].userId).not.toBeNull();
  });

  it("an invalid signature still grants NOTHING even with a session (M-2 unchanged)", async () => {
    const cb = await signedSubscriptionCallback("pay_d", "sub_d");
    const grant = grantSpy();
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb, razorpay_signature: "deadbeef" },
      { keySecret: TEST_KEY_SECRET, rzp: fakeRzp({}), grant: grant.fn, fxRate: fx, session: SESSION },
    );
    expect(res.status).toBe(403);
    expect(grant.fn).not.toHaveBeenCalled();
  });

  it("the backfill never invents a buyer name (uses decryptName, falls back to null)", () => {
    const src = readFileSync(
      fileURLToPath(new URL("../scripts/backfill-invoice-attribution.ts", import.meta.url)),
      "utf8",
    );
    expect(src).toContain("decryptName(payer.display_name) || null");
    expect(src).toMatch(/never invented|not invented/i);
    // Conservative 1:1 attribution guard — no guessing when ambiguous.
    expect(src).toMatch(/orphans\.length !== 1 \|\| payers\.length !== 1/);
  });
});

describe("FIXES4 P1 edge", () => {
  it("checkout without a place of supply is refused — no incomplete invoice is issued", async () => {
    const deps = {
      keyId: "rzp_test_key",
      rzp: fakeRzp({}) as never,
      persistRegion: async () => {},
    };
    // India with no state → state_required (a GST invoice needs the place of supply).
    const res = await buildSubscriptionCheckout(
      "user_1",
      { cycle: "monthly", country: "IN", stateCode: null },
      deps,
    );
    expect(res.status).toBe(400);
    expect(res.json.error).toBe("state_required");
  });

  it("a guest checkout (no user) is refused before any Razorpay call", async () => {
    const res = await buildSubscriptionCheckout(
      null,
      { cycle: "monthly", country: "IN", stateCode: "36" },
      { keyId: "k", rzp: fakeRzp({}) as never, persistRegion: async () => {} },
    );
    expect(res.status).toBe(401); // attribution requires an authenticated user
  });

  it("with NO session and empty notes, user_id is null (a guest has no attribution)", async () => {
    // Documents the intended behaviour: without a session or notes there is no one
    // to attribute to. In production /api/checkout refuses a guest (401 above), so
    // this branch is only reachable by an unauthenticated replay.
    const cb = await signedSubscriptionCallback("pay_e", "sub_e");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: {} },
    });
    const grant = grantSpy();
    await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, session: null },
    );
    expect(grant.calls[0].userId).toBeNull();
    expect(grant.calls[0].buyerName).toBeNull();
  });
});
