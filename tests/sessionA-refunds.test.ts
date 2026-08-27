/**
 * tests/sessionA-refunds.test.ts — Session A, Phase 8B.
 *
 * GST credit notes for refunds. Pure tests cover the breakdown (full copies the
 * original, partial re-computes, export is zero-tax with FX carried). Live tests
 * (rolled back) cover the issue_credit_note RPC: numbering, idempotency, the
 * "cannot exceed the original" constraint, and unknown-invoice rejection.
 */
import { describe, it, expect, afterAll } from "vitest";
import postgres from "postgres";
import { buildCreditNotePayload, type OriginalInvoice } from "@/lib/invoices/credit-note";
import { computeGst, seriesFor, type TaxMode } from "@/lib/invoices/gst";

function original(o: Partial<OriginalInvoice> = {}): OriginalInvoice {
  return {
    invoice_no: "RMR/26-27/0001",
    payment_id: "pay_orig",
    user_id: null,
    tax_mode: "CGST_SGST",
    currency: "INR",
    gross_amount: 199,
    taxable_value: 168.64,
    cgst: 15.18,
    sgst: 15.18,
    igst: 0,
    fx_rate: null,
    fx_is_fallback: false,
    buyer_name: null,
    buyer_country: "IN",
    buyer_state: "Telangana",
    buyer_state_code: "36",
    buyer_gstin: null,
    ...o,
  };
}

describe("phase8B credit note — pure breakdown", () => {
  it("a full refund copies the original invoice's exact tax breakdown", () => {
    const p = buildCreditNotePayload(original());
    expect(p.gross).toBe(199);
    expect(p.taxable).toBe(168.64);
    expect(p.cgst).toBe(15.18);
    expect(p.sgst).toBe(15.18);
    expect(p.tax_mode).toBe("CGST_SGST");
    expect(p.original_invoice_no).toBe("RMR/26-27/0001");
  });

  it("a partial refund re-computes GST on the partial amount", () => {
    const p = buildCreditNotePayload(original(), { amount: 100 });
    const g = computeGst(100, "CGST_SGST");
    expect(p.gross).toBe(g.gross);
    expect(p.taxable).toBe(g.taxable);
    expect(p.cgst).toBe(g.cgst);
    expect(p.sgst).toBe(g.sgst);
  });

  it("an export refund is zero-tax with the FX rate carried across", () => {
    const p = buildCreditNotePayload(
      original({
        invoice_no: "RMR/EXP/26-27/0001",
        tax_mode: "EXPORT",
        currency: "USD",
        gross_amount: 99,
        taxable_value: 99,
        cgst: 0,
        sgst: 0,
        igst: 0,
        fx_rate: 83.2,
      }),
    );
    expect(p.gross).toBe(99);
    expect(p.taxable).toBe(99);
    expect(p.cgst).toBe(0);
    expect(p.igst).toBe(0);
    expect(p.fx_rate).toBe(83.2);
    expect(p.tax_mode).toBe("EXPORT");
  });
});

// ── Live issue_credit_note RPC (rolled back) ────────────────────────────────
const DB_URL = process.env.SUPABASE_DB_URL;
const hasDb = !!DB_URL;
const sql = hasDb ? postgres(DB_URL!, { max: 3, ssl: "require", onnotice: () => {} }) : null;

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

/** Create an original invoice inside the txn, return its invoice_no + payment_id. */
async function makeInvoice(tx: postgres.TransactionSql, paymentId: string, taxMode: TaxMode = "CGST_SGST") {
  const gross = taxMode === "EXPORT" ? 99 : 199;
  const b = taxMode === "EXPORT" ? { taxable: 99, cgst: 0, sgst: 0, igst: 0 } : computeGst(gross, taxMode);
  const [inv] = await tx`select invoice_no from public.issue_invoice(
    ${paymentId}, ${seriesFor(taxMode)}, ${null}, ${null}, ${null}, ${taxMode},
    ${taxMode === "EXPORT" ? "USD" : "INR"}, ${gross}, ${b.taxable}, ${b.cgst}, ${b.sgst}, ${b.igst},
    ${taxMode === "EXPORT" ? 83 : null}, ${null}, ${"IN"}, ${null}, ${null}, ${null},
    ${tx.json([{ description: "ReadMyReport Pro", amount: gross }] as postgres.JSONValue)})`;
  return { invoiceNo: (inv as { invoice_no: string }).invoice_no, gross };
}

async function issueCredit(tx: postgres.TransactionSql, payload: Record<string, unknown>) {
  const [row] = await tx`select * from public.issue_credit_note(${tx.json(payload as postgres.JSONValue)})`;
  return row as unknown as Record<string, unknown>;
}

afterAll(async () => {
  if (sql) await sql.end();
});

describe.runIf(hasDb)("phase8B credit note — live RPC", () => {
  it("a refund issues a credit note with the next number in the RMR/CN/26-27 series and the same breakdown", async () => {
    const cn = await inRollback(async (tx) => {
      const { invoiceNo } = await makeInvoice(tx, `pay_cn_${Date.now()}`, "CGST_SGST");
      const inv = original({ invoice_no: invoiceNo, payment_id: `pay_cn_${Date.now()}_x` });
      const payload = buildCreditNotePayload(inv);
      // point payload at the just-created invoice + a fresh payment id
      payload.original_invoice_no = invoiceNo;
      payload.payment_id = `pay_cnref_${Date.now()}`;
      return issueCredit(tx, payload);
    });
    expect((cn as { credit_note_no: string }).credit_note_no).toBe("RMR/CN/26-27/0001");
    expect(Number((cn as { cgst: number }).cgst)).toBeCloseTo(15.18, 2);
    expect(Number((cn as { sgst: number }).sgst)).toBeCloseTo(15.18, 2);
  });

  it("refunding the same payment twice issues exactly ONE credit note", async () => {
    const out = await inRollback(async (tx) => {
      const { invoiceNo } = await makeInvoice(tx, `pay_idem_${Date.now()}`, "CGST_SGST");
      const pid = `pay_cn_idem_${Date.now()}`;
      const payload = buildCreditNotePayload(original({ invoice_no: invoiceNo }));
      payload.original_invoice_no = invoiceNo;
      payload.payment_id = pid;
      const a = await issueCredit(tx, payload);
      const b = await issueCredit(tx, payload);
      const [{ count }] = await tx`select count(*)::int as count from public.credit_notes where payment_id = ${pid}`;
      return { a, b, count: Number(count) };
    });
    expect((out.a as { credit_note_no: string }).credit_note_no).toBe((out.b as { credit_note_no: string }).credit_note_no);
    expect(out.count).toBe(1);
  });

  it("a credit note cannot exceed the original invoice amount", async () => {
    await expect(
      inRollback(async (tx) => {
        const { invoiceNo } = await makeInvoice(tx, `pay_exceed_${Date.now()}`, "IGST");
        const payload = buildCreditNotePayload(original({ invoice_no: invoiceNo, tax_mode: "IGST", cgst: 0, sgst: 0, igst: 30.36 }));
        payload.original_invoice_no = invoiceNo;
        payload.payment_id = `pay_cn_exceed_${Date.now()}`;
        payload.gross = 999; // way over the ₹199 invoice
        payload.taxable = 846.61;
        payload.igst = 152.39;
        return issueCredit(tx, payload);
      }),
    ).rejects.toThrow(/exceeds original invoice/i);
  });

  it("a credit note for a non-existent invoice is rejected", async () => {
    await expect(
      inRollback((tx) => {
        const payload = buildCreditNotePayload(original({ invoice_no: "RMR/26-27/9999" }));
        payload.original_invoice_no = "RMR/26-27/9999";
        payload.payment_id = `pay_cn_missing_${Date.now()}`;
        return issueCredit(tx, payload);
      }),
    ).rejects.toThrow(/unknown original invoice/i);
  });

  it("a partial refund issues a credit note for the partial amount", async () => {
    const cn = await inRollback(async (tx) => {
      const { invoiceNo } = await makeInvoice(tx, `pay_partial_${Date.now()}`, "CGST_SGST");
      const payload = buildCreditNotePayload(original({ invoice_no: invoiceNo }), { amount: 100 });
      payload.original_invoice_no = invoiceNo;
      payload.payment_id = `pay_cn_partial_${Date.now()}`;
      return issueCredit(tx, payload);
    });
    expect(Number((cn as { gross_amount: number }).gross_amount)).toBe(100);
  });

  it("a refund on an EXPORT invoice produces a zero-tax credit note with the FX rate", async () => {
    const cn = await inRollback(async (tx) => {
      const pid = `pay_exp_${Date.now()}`;
      const { invoiceNo } = await makeInvoice(tx, pid, "EXPORT");
      const payload = buildCreditNotePayload(
        original({
          invoice_no: invoiceNo,
          tax_mode: "EXPORT",
          currency: "USD",
          gross_amount: 99,
          taxable_value: 99,
          cgst: 0,
          sgst: 0,
          igst: 0,
          fx_rate: 83,
        }),
      );
      payload.original_invoice_no = invoiceNo;
      payload.payment_id = `pay_cn_exp_${Date.now()}`;
      return issueCredit(tx, payload);
    });
    expect(Number((cn as { igst: number }).igst)).toBe(0);
    expect(Number((cn as { fx_rate: number }).fx_rate)).toBe(83);
  });
});
