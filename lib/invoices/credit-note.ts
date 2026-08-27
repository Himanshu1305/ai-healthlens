/**
 * lib/invoices/credit-note.ts — build the issue_credit_note payload from an
 * original invoice. Pure, so the refund logic is testable without a DB.
 *
 * A FULL refund copies the original's exact tax breakdown (so the credit note
 * foots identically). A PARTIAL refund re-computes GST on the partial amount with
 * the SAME tax mode. EXPORT credit notes are zero-tax with the FX rate carried
 * across from the original.
 */
import { computeGst } from "@/lib/invoices/gst";
import type { InvoiceTaxMode } from "@/lib/invoices/template";

export interface OriginalInvoice {
  invoice_no: string;
  payment_id: string;
  user_id: string | null;
  tax_mode: InvoiceTaxMode;
  currency: "INR" | "USD";
  gross_amount: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  fx_rate: number | null;
  fx_is_fallback?: boolean;
  buyer_name: string | null;
  buyer_country: string | null;
  buyer_state: string | null;
  buyer_state_code: string | null;
  buyer_gstin: string | null;
}

export function buildCreditNotePayload(
  inv: OriginalInvoice,
  opts: { amount?: number; reason?: string | null } = {},
): Record<string, unknown> {
  const amount = opts.amount ?? inv.gross_amount; // full refund by default
  const isFull = amount >= Number(inv.gross_amount) - 0.001;

  const b = isFull
    ? {
        gross: Number(inv.gross_amount),
        taxable: Number(inv.taxable_value),
        cgst: Number(inv.cgst),
        sgst: Number(inv.sgst),
        igst: Number(inv.igst),
      }
    : (() => {
        const g = computeGst(amount, inv.tax_mode, { fxRate: inv.fx_rate });
        return { gross: g.gross, taxable: g.taxable, cgst: g.cgst, sgst: g.sgst, igst: g.igst };
      })();

  return {
    payment_id: inv.payment_id,
    original_invoice_no: inv.invoice_no,
    user_id: inv.user_id,
    reason: opts.reason ?? null,
    tax_mode: inv.tax_mode,
    currency: inv.currency,
    gross: b.gross,
    taxable: b.taxable,
    cgst: b.cgst,
    sgst: b.sgst,
    igst: b.igst,
    fx_rate: inv.fx_rate,
    fx_is_fallback: !!inv.fx_is_fallback,
    buyer_name: inv.buyer_name,
    buyer_country: inv.buyer_country,
    buyer_state: inv.buyer_state,
    buyer_state_code: inv.buyer_state_code,
    buyer_gstin: inv.buyer_gstin,
    line_items: [
      {
        description: `Refund against ${inv.invoice_no}${opts.reason ? ` — ${opts.reason}` : ""}`,
        sac: "998439",
        amount: b.gross,
      },
    ],
  };
}
