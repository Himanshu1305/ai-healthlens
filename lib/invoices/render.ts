/**
 * lib/invoices/render.ts — render an invoice row to a PDF via the SAME Cloudflare
 * Browser Rendering path the doctor PDF uses (no second implementation).
 *
 * On failure: RETRY ONCE, then fail loudly. NEVER return HTML masquerading as a
 * PDF (BornClock bug #4) — `renderPdfFromHtml` already verifies the %PDF- magic
 * and returns a typed error, so a failed render surfaces `{ ok: false }` and the
 * caller tells the customer the invoice will follow.
 */
import {
  renderPdfFromHtml,
  renderEnvFromProcess,
  type RenderPdfResult,
  type RenderPdfEnv,
} from "@/lib/pdf/browser-rendering";
import { buildInvoiceHtml, type InvoiceRow } from "@/lib/invoices/template";

export async function renderInvoicePdf(
  inv: InvoiceRow,
  opts: { env?: RenderPdfEnv; fetchImpl?: typeof fetch } = {},
): Promise<RenderPdfResult> {
  const env = opts.env ?? renderEnvFromProcess();
  const html = buildInvoiceHtml(inv);

  const first = await renderPdfFromHtml(html, env, { fetchImpl: opts.fetchImpl });
  if (first.ok) return first;

  // Retry once — a single transient blip should not lose the invoice.
  const second = await renderPdfFromHtml(html, env, { fetchImpl: opts.fetchImpl });
  if (!second.ok) {
    console.error(`[invoice/render] PDF failed twice for ${inv.invoice_no}: ${second.error}`);
  }
  return second;
}

/** The download filename for an invoice (slashes → dashes). */
export function invoiceFilename(invoiceNo: string): string {
  return `${invoiceNo.replace(/\//g, "-")}.pdf`;
}
