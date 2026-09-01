/**
 * tests/fixes6-payment-email.test.ts — FIXES6 Phase 1: ONE customer payment email.
 *
 * The founder's payment produced an ORPHANED invoice (user_id=null) because a
 * reconcile webhook event granted before subscription.activated wrote the
 * subscription id; deliverPaymentInvoice then silently no-oped. These tests drive
 * deliverPaymentInvoice against a stateful fake Supabase client and assert:
 *  - exactly ONE email regardless of how many times / from how many paths it runs
 *  - orphaned attribution is repaired before sending
 *  - the correct template (pro-welcome first, subscription-renewal on repeat)
 *  - every exit LOGS with the [deliver] prefix (E2)
 *  - a render failure still sends, stating the invoice will follow
 *  - an email failure never changes the grant (handleVerifyPayment stays granted)
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { deliverPaymentInvoice } from "@/lib/invoices/deliver";
import { renderInvoicePdf } from "@/lib/invoices/render";
import { send } from "@/lib/email/send";
import { handleVerifyPayment, type GrantResult, type DeliverCtx } from "@/lib/payments/verify-handler";
import { signedSubscriptionCallback, fakeRzp, TEST_KEY_SECRET } from "@/tests/fixtures/payments";

vi.mock("@/lib/email/send", () => ({ send: vi.fn(async () => ({ success: true })) }));
vi.mock("@/lib/invoices/render", async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import("@/lib/invoices/render");
  return { ...actual, renderInvoicePdf: vi.fn(actual.renderInvoicePdf) };
});

// ---- a small stateful fake of the Supabase service client ----
interface State {
  invoices: Record<string, unknown>[];
  payments: Record<string, unknown>[];
  markers: Record<string, unknown>[];
  users: Record<string, { email: string | null }>;
}
function matches(row: Record<string, unknown>, filters: [string, unknown][]): boolean {
  return filters.every(([k, v]) => {
    if (k.startsWith("!")) return row[k.slice(1)] !== v;
    if (k.startsWith("contains:")) {
      const col = row[k.slice("contains:".length)] as Record<string, unknown> | null;
      return col ? Object.entries(v as Record<string, unknown>).every(([kk, vv]) => col[kk] === vv) : false;
    }
    return row[k] === v;
  });
}
function tableFor(state: State, name: string): Record<string, unknown>[] {
  if (name === "invoices") return state.invoices;
  if (name === "payments") return state.payments;
  if (name === "audit_log") return state.markers;
  if (name === "profiles") return [];
  return [];
}
function makeService(state: State) {
  class Q {
    filters: [string, unknown][] = [];
    _count = false;
    _single = false;
    _insert: Record<string, unknown> | null = null;
    _update: Record<string, unknown> | null = null;
    constructor(public table: string) {}
    select(_cols?: string, opts?: { count?: string; head?: boolean }) {
      if (opts?.count) this._count = true;
      return this;
    }
    eq(k: string, v: unknown) { this.filters.push([k, v]); return this; }
    neq(k: string, v: unknown) { this.filters.push([`!${k}`, v]); return this; }
    contains(k: string, v: unknown) { this.filters.push([`contains:${k}`, v]); return this; }
    limit() { return this; }
    maybeSingle() { this._single = true; return this; }
    insert(row: Record<string, unknown>) { this._insert = row; return this; }
    update(patch: Record<string, unknown>) { this._update = patch; return this; }
    then(resolve: (r: unknown) => void) {
      const rows = tableFor(state, this.table);
      if (this._insert) { rows.push(this._insert); return resolve({ data: this._insert, error: null }); }
      if (this._update) {
        rows.filter((r) => matches(r, this.filters)).forEach((r) => Object.assign(r, this._update));
        return resolve({ data: null, error: null });
      }
      const found = rows.filter((r) => matches(r, this.filters));
      if (this._count) return resolve({ count: found.length, data: null, error: null });
      if (this._single) return resolve({ data: found[0] ?? null, error: null });
      return resolve({ data: found, error: null });
    }
  }
  return {
    from: (t: string) => new Q(t),
    auth: { admin: { getUserById: async (id: string) => ({ data: { user: state.users[id] ? { id, email: state.users[id].email } : null } }) } },
  } as never;
}

function invoiceRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    invoice_no: "RMR/26-27/0002", series: "RMR/26-27", seq: 2,
    user_id: null, payment_id: "pay_abc", subscription_id: "sub_1",
    tax_mode: "IGST", currency: "INR", gross_amount: 199, taxable_value: 168.64,
    cgst: 0, sgst: 0, igst: 30.36, fx_rate: null, fx_is_fallback: false,
    buyer_name: null, buyer_country: null, buyer_state: null, buyer_state_code: null, buyer_gstin: null,
    line_items: [{ description: "ReadMyReport Pro", sac: "998439", amount: 199 }],
    created_at: "2026-09-01T07:24:00Z",
    ...over,
  };
}
function ctx(over: Partial<DeliverCtx> = {}): DeliverCtx {
  return { invoiceNo: "RMR/26-27/0002", userId: "u1", product: "subscription", amount: 19900, currency: "INR", taxMode: "IGST", fxFallback: false, isRenewal: false, ...over };
}
function freshState(over: Partial<State> = {}): State {
  return { invoices: [invoiceRow()], payments: [{ razorpay_payment_id: "pay_abc", user_id: null }], markers: [], users: { u1: { email: "hdixit@example.com" } }, ...over };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(send).mockResolvedValue({ success: true } as never);
});

describe("FIXES6 P1 positive — one email, real PDF, logged", () => {
  it("sends exactly one pro-welcome carrying a REAL PDF, and logs [deliver] sent", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const state = freshState();
    await deliverPaymentInvoice(makeService(state), ctx());

    expect(send).toHaveBeenCalledTimes(1);
    const arg = vi.mocked(send).mock.calls[0][0];
    expect(arg.template).toBe("pro-welcome");
    expect(arg.attachments?.[0].content?.subarray(0, 5)).toEqual(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])); // %PDF-
    expect(state.markers).toHaveLength(1);
    expect(log.mock.calls.flat().join(" ")).toMatch(/\[deliver\] sent pro-welcome/);
    log.mockRestore();
  });
});

describe("FIXES6 P1 negative — exactly one email across paths + retries", () => {
  it("both paths (verify then webhook) produce ONE email, not two", async () => {
    const state = freshState();
    const svc = makeService(state);
    await deliverPaymentInvoice(svc, ctx());                 // verify
    await deliverPaymentInvoice(svc, ctx({ isRenewal: true })); // webhook backstop
    expect(send).toHaveBeenCalledTimes(1);
    expect(state.markers).toHaveLength(1);
  });

  it("four identical webhook deliveries produce ONE email (idempotent on invoice_no)", async () => {
    const state = freshState();
    const svc = makeService(state);
    for (let i = 0; i < 4; i++) await deliverPaymentInvoice(svc, ctx());
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("repairs an ORPHANED invoice (user_id=null) before sending — invoice + payment", async () => {
    const state = freshState();
    await deliverPaymentInvoice(makeService(state), ctx({ userId: "u1" }));
    expect(state.invoices[0].user_id).toBe("u1");
    expect(state.payments[0].user_id).toBe("u1");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("an orphaned invoice with NO session userId cannot email — logs loudly, no send", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const state = freshState();
    await deliverPaymentInvoice(makeService(state), ctx({ userId: null }));
    expect(send).not.toHaveBeenCalled();
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[deliver\].*orphaned/);
    err.mockRestore();
  });

  it("a send failure records NO marker, so a later path retries", async () => {
    vi.mocked(send).mockResolvedValueOnce({ success: false } as never);
    const state = freshState();
    const svc = makeService(state);
    await deliverPaymentInvoice(svc, ctx());
    expect(state.markers).toHaveLength(0);
    await deliverPaymentInvoice(svc, ctx()); // retry succeeds
    expect(send).toHaveBeenCalledTimes(2);
    expect(state.markers).toHaveLength(1);
  });

  it("an email failure never changes the grant (handleVerifyPayment stays granted:true)", async () => {
    const cb = await signedSubscriptionCallback("pay_x", "sub_x");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = vi.fn(async (): Promise<GrantResult> => ({ alreadyProcessed: false, invoiceNo: "RMR/26-27/0003", lifetimeCapped: false }));
    const deliver = vi.fn(async () => { throw new Error("email down"); });
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant, fxRate: async () => ({ rate: 83, isFallback: false, source: "t", asOf: null }), deliver },
    );
    expect(res.status).toBe(200);
    expect(res.json.granted).toBe(true);
  });
});

describe("FIXES6 P1 edge", () => {
  it("verify delivers even on an already_processed replay (the founder's exact case)", async () => {
    // handleVerifyPayment must call deliver when the grant returns already_processed.
    const cb = await signedSubscriptionCallback("pay_y", "sub_y");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = vi.fn(async (): Promise<GrantResult> => ({ alreadyProcessed: true, invoiceNo: "RMR/26-27/0002", lifetimeCapped: false }));
    const deliver = vi.fn(async () => {});
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant, fxRate: async () => ({ rate: 83, isFallback: false, source: "t", asOf: null }), deliver },
    );
    expect(deliver).toHaveBeenCalledTimes(1);
    expect(res.json.duplicate).toBe(true);
  });

  it("a prior invoice for the same subscription → renewal template", async () => {
    const state = freshState({
      invoices: [
        invoiceRow({ invoice_no: "RMR/26-27/0001", seq: 1, user_id: "u1", created_at: "2026-08-01T00:00:00Z" }),
        invoiceRow({ invoice_no: "RMR/26-27/0002", user_id: "u1" }),
      ],
    });
    await deliverPaymentInvoice(makeService(state), ctx());
    expect(vi.mocked(send).mock.calls[0][0].template).toBe("subscription-renewal");
  });

  it("a render failure still sends, stating the invoice will follow (no attachment), and logs", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(renderInvoicePdf).mockResolvedValueOnce({ ok: false, error: "invoice_render_failed" });
    const state = freshState({ invoices: [invoiceRow({ user_id: "u1" })] });
    await deliverPaymentInvoice(makeService(state), ctx());
    const arg = vi.mocked(send).mock.calls[0][0];
    expect(arg.attachments).toBeUndefined();
    expect(arg.html).toMatch(/follow/i);
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[deliver\].*render failed/);
    err.mockRestore();
  });

  it("a missing invoice row does not crash — logs and returns", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const state = freshState({ invoices: [] });
    await expect(deliverPaymentInvoice(makeService(state), ctx({ invoiceNo: "RMR/26-27/9999" }))).resolves.toBeUndefined();
    expect(send).not.toHaveBeenCalled();
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[deliver\] no invoice row/);
    err.mockRestore();
  });
});
