/**
 * tests/sessionA-invoice-pdf.test.ts — Session A, Phase 6.
 *
 * The invoice template renders ONLY stored values (never recomputes tax), the
 * render path fails loudly (never HTML-as-PDF), and access is owner-only.
 */
import { describe, it, expect } from "vitest";
import { buildInvoiceHtml, type InvoiceRow } from "@/lib/invoices/template";
import { renderInvoicePdf } from "@/lib/invoices/render";
import { invoiceAccess } from "@/lib/invoices/access";
import { looksLikePdf } from "@/lib/pdf/browser-rendering";

function row(over: Partial<InvoiceRow> = {}): InvoiceRow {
  return {
    invoice_no: "RMR/26-27/0001",
    tax_mode: "CGST_SGST",
    currency: "INR",
    gross_amount: 199,
    taxable_value: 168.64,
    cgst: 15.18,
    sgst: 15.18,
    igst: 0,
    fx_rate: null,
    fx_is_fallback: false,
    buyer_name: "Asha K",
    buyer_country: "IN",
    buyer_state: "Telangana",
    buyer_state_code: "36",
    buyer_gstin: null,
    line_items: [{ description: "ReadMyReport Pro", sac: "998439", amount: 199 }],
    created_at: "2026-08-27T10:00:00Z",
    ...over,
  };
}

const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4
function okFetch() {
  return (async () => new Response(PDF_BYTES, { status: 200 })) as unknown as typeof fetch;
}
const ENV = { accountId: "acct", token: "tok" };

describe("sessionA invoice PDF — positive", () => {
  it("a domestic Telangana invoice renders CGST and SGST rows", () => {
    const html = buildInvoiceHtml(row());
    expect(html).toContain("CGST 9%");
    expect(html).toContain("SGST 9%");
    expect(html).toContain("₹15.18");
    expect(html).not.toContain("IGST 18%");
  });

  it("a domestic other-state invoice renders IGST", () => {
    const html = buildInvoiceHtml(
      row({ tax_mode: "IGST", buyer_state: "Maharashtra", buyer_state_code: "27", cgst: 0, sgst: 0, igst: 30.36 }),
    );
    expect(html).toContain("IGST 18%");
    expect(html).toContain("₹30.36");
    expect(html).not.toContain("CGST 9%");
  });

  it("an export invoice renders the LUT block and the FX row", () => {
    const html = buildInvoiceHtml(
      row({
        tax_mode: "EXPORT",
        currency: "USD",
        gross_amount: 99,
        taxable_value: 99,
        cgst: 0,
        sgst: 0,
        igst: 0,
        fx_rate: 83.2,
        buyer_country: "US",
        buyer_state: null,
        buyer_state_code: null,
      }),
    );
    expect(html).toContain("AD360726011878N");
    expect(html).toContain("27/07/2026");
    expect(html).toMatch(/Section 16/);
    expect(html).toContain("1 USD = ₹83.2");
    expect(html).toContain("$99.00");
  });

  it("the invoice number appears in the document and the PDF begins with %PDF-", async () => {
    const html = buildInvoiceHtml(row());
    expect(html).toContain("RMR/26-27/0001");
    const r = await renderInvoicePdf(row(), { env: ENV, fetchImpl: okFetch() });
    expect(r.ok).toBe(true);
    if (r.ok) expect(looksLikePdf(r.bytes)).toBe(true);
  });
});

describe("sessionA invoice PDF — negative", () => {
  it("the template does NOT recompute tax — it renders the stored (even inconsistent) values", () => {
    // Deliberately inconsistent: a recomputation of ₹199 would give 15.18/15.18,
    // but the stored values are 1.00/2.00. The template must show the STORED ones.
    const html = buildInvoiceHtml(row({ cgst: 1.0, sgst: 2.0, taxable_value: 196.0 }));
    expect(html).toContain("₹1.00");
    expect(html).toContain("₹2.00");
    expect(html).toContain("₹196.00");
    expect(html).not.toContain("₹15.18");
  });

  it("a Browser Rendering failure returns an error and NEVER an HTML body as a PDF", async () => {
    let calls = 0;
    const htmlFetch = (async () => {
      calls += 1;
      return new Response("<html>error</html>", { status: 200, headers: { "content-type": "text/html" } });
    }) as unknown as typeof fetch;
    const r = await renderInvoicePdf(row(), { env: ENV, fetchImpl: htmlFetch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("pdf_render_not_a_pdf");
    expect(calls).toBe(2); // retried once, then failed loudly
  });

  it("another user's invoice returns 403; missing 404; unauthenticated 401", () => {
    expect(invoiceAccess({ user_id: "owner" }, "someone_else")).toBe(403);
    expect(invoiceAccess({ user_id: "owner" }, "owner")).toBe(200);
    expect(invoiceAccess(null, "owner")).toBe(404);
    expect(invoiceAccess({ user_id: "owner" }, null)).toBe(401);
  });
});

describe("sessionA invoice PDF — edge", () => {
  it("a single line item renders correctly", () => {
    const html = buildInvoiceHtml(row({ line_items: [{ description: "ReadMyReport Pro", amount: 199 }] }));
    expect(html).toContain("ReadMyReport Pro");
    expect(html).toContain("₹199.00");
  });

  it("a buyer with no GSTIN shows Unregistered", () => {
    const html = buildInvoiceHtml(row({ buyer_gstin: null }));
    expect(html).toContain("Unregistered");
  });

  it("a very long buyer name does not break rendering (escaped, still present)", () => {
    const longName = "A".repeat(300) + " <script>";
    const html = buildInvoiceHtml(row({ buyer_name: longName }));
    expect(html).toContain("A".repeat(300));
    expect(html).not.toContain("<script>"); // escaped, never injected
  });

  it("an export invoice with a fallback FX rate states plainly it is a fallback", () => {
    const html = buildInvoiceHtml(
      row({
        tax_mode: "EXPORT",
        currency: "USD",
        gross_amount: 99,
        taxable_value: 99,
        cgst: 0,
        sgst: 0,
        igst: 0,
        fx_rate: 83,
        fx_is_fallback: true,
        buyer_country: "US",
        buyer_state: null,
      }),
    );
    expect(html.toLowerCase()).toContain("fallback");
  });
});
