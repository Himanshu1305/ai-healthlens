/**
 * tests/sessionA-verify.test.ts — Session A, Phase 4.
 *
 * The authoritative grant path. UNIT tests drive handleVerifyPayment with injected
 * fakes (signature → 403, idempotency, amount-from-Razorpay, email non-fatal). LIVE
 * tests call the real grant_payment RPC inside a ROLLED-BACK transaction so the DB
 * proves the atomic grant + invoice + idempotency + cap without permanent writes.
 */
import { describe, it, expect, afterAll, vi } from "vitest";
import postgres from "postgres";
import { handleVerifyPayment, type GrantInput, type GrantResult } from "@/lib/payments/verify-handler";
import { computeGst, seriesFor, type TaxMode } from "@/lib/invoices/gst";
import {
  fakeRzp,
  signedSubscriptionCallback,
  signedOrderCallback,
  tamperedSubscriptionCallback,
  TEST_KEY_SECRET,
} from "@/tests/fixtures/payments";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";

const FUTURE_UNIX = Math.floor(Date.parse("2027-01-01T00:00:00Z") / 1000);

function grantSpy(result: Partial<GrantResult> = {}) {
  const calls: GrantInput[] = [];
  const fn = vi.fn(async (input: GrantInput): Promise<GrantResult> => {
    calls.push(input);
    return { alreadyProcessed: false, invoiceNo: "RMR/26-27/0001", lifetimeCapped: false, ...result };
  });
  return { fn, calls };
}

const fx = async () => ({ rate: 83, isFallback: false, source: "test", asOf: null });

describe("sessionA verify — positive", () => {
  it("a valid signature grants pro; place of supply + tax mode flow to the grant", async () => {
    const cb = await signedSubscriptionCallback("pay_1", "sub_1");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: {
        status: "active",
        current_end: FUTURE_UNIX,
        notes: {
          userId: "user_1",
          buyer_country: "IN",
          buyer_state: "Telangana",
          buyer_state_code: "36",
          tax_mode: "CGST_SGST",
          product: "subscription",
        },
      },
    });
    const grant = grantSpy();
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx },
    );
    expect(res.status).toBe(200);
    expect(res.json.granted).toBe(true);
    expect(res.json.plan).toBe("pro");
    const input = grant.calls[0];
    expect(input.plan).toBe("pro");
    expect(input.taxMode).toBe("CGST_SGST");
    expect(input.buyerStateCode).toBe("36");
    expect(input.amount).toBe(19900); // authoritative, from Razorpay
    expect(input.userId).toBe("user_1");
  });
});

describe("sessionA verify — negative", () => {
  it("an INVALID signature grants nothing and returns 403 (no DB read/write)", async () => {
    const cb = await tamperedSubscriptionCallback();
    const rzp = fakeRzp({ fetchPaymentResult: { amount: 19900, currency: "INR" } });
    const grant = grantSpy();
    const fetchSpy = vi.spyOn(rzp, "fetchPayment");
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx },
    );
    expect(res.status).toBe(403);
    expect(grant.fn).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled(); // verified BEFORE any Razorpay/DB read
  });

  it("a replayed payment id does not re-grant, but still attempts idempotent delivery", async () => {
    const cb = await signedSubscriptionCallback("pay_dup", "sub_dup");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = grantSpy({ alreadyProcessed: true, invoiceNo: "RMR/26-27/0007" });
    const deliver = vi.fn(async () => {});
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, deliver },
    );
    expect(res.status).toBe(200);
    expect(res.json.duplicate).toBe(true);
    // FIXES6: verify now ALWAYS attempts delivery — even on an already_processed
    // replay — because the webhook frequently granted FIRST with an ORPHANED
    // invoice and never emailed. A second email is prevented INSIDE
    // deliverPaymentInvoice (idempotent on invoice_no; see fixes6-payment-email),
    // not by skipping the call. This replay-repair is the fix for finding B.
    expect(deliver).toHaveBeenCalledTimes(1);
  });

  it("a client-supplied amount is ignored — the grant uses Razorpay's amount", async () => {
    const cb = await signedSubscriptionCallback("pay_amt", "sub_amt");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = grantSpy();
    await handleVerifyPayment(
      { product: "subscription", ...cb, amount: 1, currency: "USD" }, // client lies
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx },
    );
    expect(grant.calls[0].amount).toBe(19900);
    expect(grant.calls[0].currency).toBe("INR");
  });

  it("an email/PDF failure leaves the plan granted and the invoice intact", async () => {
    const cb = await signedSubscriptionCallback("pay_mail", "sub_mail");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = grantSpy();
    const deliver = vi.fn(async () => {
      throw new Error("resend down");
    });
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx, deliver },
    );
    expect(res.status).toBe(200);
    expect(res.json.granted).toBe(true); // email failure never changes the grant
  });

  it("a lifetime purchase beyond the cap does not grant past the cap (flagged)", async () => {
    const cb = await signedOrderCallback("order_cap", "pay_cap");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 9900, currency: "USD", status: "captured" },
      fetchOrderResult: { notes: { userId: "u", buyer_country: "US", tax_mode: "EXPORT", product: "lifetime" } },
    });
    const grant = grantSpy({ lifetimeCapped: true });
    const res = await handleVerifyPayment(
      { product: "lifetime", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx },
    );
    expect(res.json.lifetimeCapped).toBe(true);
  });
});

describe("sessionA verify — edge", () => {
  it("a subscription and an order callback both verify with their correct signature shapes", async () => {
    // Subscription (payment_id|subscription_id)
    const sub = await signedSubscriptionCallback("pay_s", "sub_s");
    const rzpS = fakeRzp({
      fetchPaymentResult: { amount: 149900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const gS = grantSpy();
    const rS = await handleVerifyPayment({ product: "subscription", ...sub }, { keySecret: TEST_KEY_SECRET, rzp: rzpS, grant: gS.fn, fxRate: fx });
    expect(rS.status).toBe(200);
    expect(gS.calls[0].product).toBe("subscription");

    // Order/lifetime (order_id|payment_id) → EXPORT, plan unlimited
    const ord = await signedOrderCallback("order_o", "pay_o");
    const rzpO = fakeRzp({
      fetchPaymentResult: { amount: 9900, currency: "USD", status: "captured" },
      fetchOrderResult: { notes: { userId: "u", buyer_country: "US", tax_mode: "EXPORT", product: "lifetime" } },
    });
    const gO = grantSpy();
    const rO = await handleVerifyPayment({ product: "lifetime", ...ord }, { keySecret: TEST_KEY_SECRET, rzp: rzpO, grant: gO.fn, fxRate: fx });
    expect(rO.status).toBe(200);
    expect(gO.calls[0].plan).toBe("unlimited");
    expect(gO.calls[0].taxMode).toBe("EXPORT");
    expect(gO.calls[0].fxRate).toBe(83);
  });

  it("a payment for a user who has since deleted their account does not crash", async () => {
    const cb = await signedSubscriptionCallback("pay_del", "sub_del");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      // notes carry no userId (the account is gone)
      fetchSubscriptionResult: { status: "active", notes: { tax_mode: "IGST", product: "subscription" } },
    });
    const grant = grantSpy();
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant: grant.fn, fxRate: fx },
    );
    expect(res.status).toBe(200);
    expect(grant.calls[0].userId).toBeNull();
  });
});

// ── Live grant_payment RPC (rolled back) ────────────────────────────────────
const DB_URL = process.env.SUPABASE_DB_URL;
const hasDb = !!DB_URL && hasFixtureDb();
const sql = hasDb ? postgres(DB_URL!, { max: 3, ssl: "require", onnotice: () => {} }) : null;
const seeded: SeededUser[] = [];

class Rollback extends Error {}
async function inRollback<T>(fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
  let out: T;
  try {
    await sql!.begin(async (tx) => {
      out = await fn(tx as unknown as postgres.TransactionSql);
      throw new Rollback();
    });
  } catch (e) {
    if (!(e instanceof Rollback)) throw e;
  }
  return out!;
}

function grantPayload(userId: string | null, o: Record<string, unknown> = {}) {
  const product = (o.product as string) ?? "subscription";
  const taxMode = (o.tax_mode as TaxMode) ?? "IGST";
  const currency = (o.currency as string) ?? "INR";
  const gross = (o.gross as number) ?? 199;
  const b =
    taxMode === "EXPORT"
      ? { gross, taxable: gross, cgst: 0, sgst: 0, igst: 0 }
      : computeGst(gross, taxMode);
  return {
    payment_id: (o.payment_id as string) ?? `pay_live_${Date.now()}_${Math.random().toString(36).slice(2)}`,
    user_id: userId,
    product,
    plan: product === "lifetime" ? "unlimited" : "pro",
    series: seriesFor(taxMode),
    tax_mode: taxMode,
    currency,
    subscription_id: product === "lifetime" ? null : (o.subscription_id ?? "sub_live_1"),
    order_id: product === "lifetime" ? (o.order_id ?? "order_live_1") : null,
    subscription_status: product === "lifetime" ? null : "active",
    period_end: product === "lifetime" ? null : "2027-01-01T00:00:00Z",
    amount: (o.amount as number) ?? gross * 100,
    status: "captured",
    buyer_country: (o.buyer_country as string) ?? "IN",
    buyer_state: (o.buyer_state as string) ?? "Telangana",
    buyer_state_code: (o.buyer_state_code as string) ?? "36",
    buyer_name: null,
    buyer_gstin: null,
    gross: b.gross,
    taxable: b.taxable,
    cgst: b.cgst,
    sgst: b.sgst,
    igst: b.igst,
    fx_rate: taxMode === "EXPORT" ? 83 : null,
    line_items: [{ description: "ReadMyReport Pro", sac: "998439", amount: b.gross }],
    ...o,
  };
}

async function callGrant(tx: postgres.TransactionSql, payload: Record<string, unknown>) {
  const [row] = await tx`select public.grant_payment(${tx.json(payload as postgres.JSONValue)}) as r`;
  return (row as { r: Record<string, unknown> }).r;
}

afterAll(async () => {
  if (hasDb) await cleanupUsers(serviceClient(), seeded);
  if (sql) await sql.end();
});

describe.runIf(hasDb)("sessionA verify — live grant_payment RPC", () => {
  it("grants pro on profiles.id (the correct key column) and issues invoice 0001", async () => {
    const user = await seedUser(serviceClient(), { plan: "free" });
    seeded.push(user);
    const { plan, invoiceNo, currency, subId } = await inRollback(async (tx) => {
      const r = await callGrant(tx, grantPayload(user.id, { payment_id: `pay_live_grant_${Date.now()}` }));
      void r;
      const [p] = await tx`select plan, subscription_id, buyer_state_code from public.profiles where id = ${user.id}`;
      const [i2] = await tx`select invoice_no, currency from public.invoices where user_id = ${user.id} order by created_at desc limit 1`;
      return {
        plan: (p as { plan: string }).plan,
        subId: (p as { subscription_id: string }).subscription_id,
        invoiceNo: (i2 as { invoice_no: string }).invoice_no,
        currency: (i2 as { currency: string }).currency,
      };
    });
    expect(plan).toBe("pro"); // granted on profiles.id, read back on profiles.id
    expect(subId).toBe("sub_live_1");
    expect(invoiceNo).toBe("RMR/26-27/0001");
    expect(currency).toBe("INR"); // invoice currency == payment currency
  });

  it("a replayed payment grants once — same invoice, no second usage row", async () => {
    const user = await seedUser(serviceClient(), { plan: "free" });
    seeded.push(user);
    const pid = `pay_live_replay_${Date.now()}`;
    const out = await inRollback(async (tx) => {
      const a = await callGrant(tx, grantPayload(user.id, { payment_id: pid }));
      const b = await callGrant(tx, grantPayload(user.id, { payment_id: pid }));
      const [{ invoices }] = await tx`select count(*)::int as invoices from public.invoices where payment_id = ${pid}`;
      const [{ usage }] = await tx`select count(*)::int as usage from public.usage_events where user_id = ${user.id} and kind = 'subscription'`;
      const [{ payments }] = await tx`select count(*)::int as payments from public.payments where razorpay_payment_id = ${pid}`;
      return { a, b, invoices: Number(invoices), usage: Number(usage), payments: Number(payments) };
    });
    expect((out.a as { already_processed: boolean }).already_processed).toBe(false);
    expect((out.b as { already_processed: boolean }).already_processed).toBe(true);
    expect(out.invoices).toBe(1);
    expect(out.usage).toBe(1);
    expect(out.payments).toBe(1);
  });

  it("a lifetime purchase beyond the cap does not increment past cap", async () => {
    const user = await seedUser(serviceClient(), { plan: "free" });
    seeded.push(user);
    const capped = await inRollback(async (tx) => {
      await tx`update public.lifetime_seats set claimed = cap where id = 'founding'`;
      const r = await callGrant(
        tx,
        grantPayload(user.id, {
          product: "lifetime",
          currency: "USD",
          tax_mode: "EXPORT",
          gross: 99,
          amount: 9900,
          buyer_country: "US",
          buyer_state: null,
          buyer_state_code: null,
          payment_id: `pay_live_cap_${Date.now()}`,
        }),
      );
      const [{ claimed, cap }] = await tx`select claimed, cap from public.lifetime_seats where id = 'founding'`;
      return { r, claimed: Number(claimed), cap: Number(cap) };
    });
    expect((capped.r as { lifetime_capped: boolean }).lifetime_capped).toBe(true);
    expect(capped.claimed).toBe(capped.cap); // never past the cap
  });

  it("a grant for a null user (deleted account) does not crash and still invoices", async () => {
    const out = await inRollback(async (tx) => {
      const r = await callGrant(tx, grantPayload(null, { payment_id: `pay_live_null_${Date.now()}` }));
      return r as { invoice_no: string; already_processed: boolean };
    });
    expect(out.already_processed).toBe(false);
    expect(out.invoice_no).toMatch(/^RMR\/26-27\/\d{4,}$/);
  });
});
