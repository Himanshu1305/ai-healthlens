/**
 * lib/invoices/template.ts — the invoice DATA CONTRACT (types only).
 *
 * FIXES5 Phase 1: the invoice PDF is drawn IN-RUNTIME with pdf-lib
 * (`lib/invoices/invoice-pdf.ts`), following the working doctor-summary path. The
 * previous HTML template + Cloudflare Browser Rendering are gone — a GST invoice
 * must not depend on a third party being reachable. This module now only defines
 * the `InvoiceRow` shape the renderer draws from (still imported widely), so the
 * renderer draws ONLY stored values and never recomputes tax at render time.
 */
export type InvoiceTaxMode = "CGST_SGST" | "IGST" | "EXPORT";

export interface InvoiceLineItem {
  description: string;
  sac?: string;
  amount: number;
}

export interface InvoiceRow {
  invoice_no: string;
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
  line_items: InvoiceLineItem[];
  created_at: string;
  /** Document label — "TAX INVOICE" (default) or "CREDIT NOTE". */
  docLabel?: string;
  // --- INVOICE session: shown in the INVOICE DETAILS / BILLED TO columns. -----
  // subscription_id + payment_id are stored on the invoices row (select *). The
  // account email is NOT stored on the row (not a tax value) — the route/deliver
  // inject it at render time from the authenticated user, for display only.
  subscription_id?: string | null;
  payment_id?: string | null;
  buyer_email?: string | null;
}
