/**
 * lib/invoices/render.ts — render an invoice row to a PDF IN-RUNTIME with pdf-lib
 * (FIXES5 Phase 1). No Cloudflare Browser Rendering, no network call, no token:
 * a GST invoice must not depend on a third party being reachable. This follows
 * the working doctor-summary-pdf.ts. The Browser Rendering module has been
 * deleted; nothing imports it anymore.
 *
 * Contract preserved for callers (the invoice route + deliver.ts):
 * `{ ok: true, bytes } | { ok: false, error }`. With pdf-lib there is no network,
 * so the only failure mode is a code bug — which surfaces loudly rather than
 * returning HTML masquerading as a PDF.
 */
import { renderInvoicePdfLib } from "@/lib/invoices/invoice-pdf";
import type { InvoiceRow } from "@/lib/invoices/template";

export type RenderPdfResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; error: string };

export async function renderInvoicePdf(inv: InvoiceRow): Promise<RenderPdfResult> {
  try {
    const bytes = await renderInvoicePdfLib(inv);
    // Belt-and-suspenders: never hand back anything that is not a real PDF.
    if (!bytes || bytes.length < 5 || bytes[0] !== 0x25 /* % */) {
      return { ok: false, error: "invoice_render_not_a_pdf" };
    }
    return { ok: true, bytes };
  } catch (err) {
    console.error(`[invoice/render] PDF render failed for ${inv.invoice_no}: ${(err as Error)?.message}`);
    return { ok: false, error: "invoice_render_failed" };
  }
}

/** The download filename for an invoice (slashes → dashes). */
export function invoiceFilename(invoiceNo: string): string {
  return `${invoiceNo.replace(/\//g, "-")}.pdf`;
}
