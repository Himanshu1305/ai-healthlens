/**
 * tests/fixes5-invoice-pdf.test.ts — FIXES5 Phase 1: the invoice PDF via pdf-lib.
 *
 * Supersedes the old sessionA-invoice-pdf.test.ts (which tested the removed HTML +
 * Cloudflare Browser Rendering path). Every scenario intent is preserved and made
 * STRONGER — asserted against the ACTUAL rendered PDF text (unpdf), not an HTML
 * string. INVOICE session: the invoice now embeds DejaVu Sans (which contains
 * U+20B9), so INR amounts render the Rupee sign — "₹199.00"; USD reads "$99.00".
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { renderInvoicePdf } from "@/lib/invoices/render";
import { renderInvoicePdfLib } from "@/lib/invoices/invoice-pdf";
import { invoiceAccess } from "@/lib/invoices/access";
import type { InvoiceRow } from "@/lib/invoices/template";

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

async function textOf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/\s+/g, " ");
}
const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;

describe("fixes5 invoice PDF — positive", () => {
  it("a domestic Telangana invoice renders CGST and SGST, not IGST", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).toContain("CGST 9%");
    expect(t).toContain("SGST 9%");
    expect(t).toContain("₹15.18");
    expect(t).not.toContain("IGST 18%");
  });

  it("a domestic other-state invoice renders IGST", async () => {
    const t = await textOf(
      await renderInvoicePdfLib(row({ tax_mode: "IGST", buyer_state: "Maharashtra", buyer_state_code: "27", cgst: 0, sgst: 0, igst: 30.36 })),
    );
    expect(t).toContain("IGST 18%");
    expect(t).toContain("₹30.36");
    expect(t).not.toContain("CGST 9%");
  });

  it("an export invoice renders the LUT block and the FX row", async () => {
    const t = await textOf(
      await renderInvoicePdfLib(row({
        tax_mode: "EXPORT", currency: "USD", gross_amount: 99, taxable_value: 99,
        cgst: 0, sgst: 0, igst: 0, fx_rate: 83.2, buyer_country: "US", buyer_state: null, buyer_state_code: null,
      })),
    );
    expect(t).toContain("AD360726011878N");
    expect(t).toContain("27/07/2026");
    expect(t).toMatch(/Section 16/);
    expect(t).toContain("1 USD = ₹83.2");
    expect(t).toContain("$99.00");
  });

  it("the output begins with %PDF- and contains the invoice number", async () => {
    const bytes = await renderInvoicePdfLib(row());
    expect(isPdf(bytes)).toBe(true);
    expect(await textOf(bytes)).toContain("RMR/26-27/0001");
  });

  it("renderInvoicePdf returns { ok, bytes } and the bytes are a real PDF", async () => {
    const r = await renderInvoicePdf(row());
    expect(r.ok).toBe(true);
    if (r.ok) expect(isPdf(r.bytes)).toBe(true);
  });

  it("verifies against the founder's real invoice — Sahil Sharma, Telangana, IGST", async () => {
    const t = await textOf(
      await renderInvoicePdfLib(row({
        tax_mode: "IGST", buyer_name: "Sahil Sharma", buyer_state: "Telangana", buyer_state_code: "36",
        cgst: 0, sgst: 0, igst: 30.36, taxable_value: 168.64, gross_amount: 199,
      })),
    );
    expect(t).toContain("Sahil Sharma");
    expect(t).toContain("Telangana");
    expect(t).toContain("₹199.00");
    expect(t).toContain("₹168.64");
    expect(t).toContain("₹30.36");
  });
});

describe("fixes5 invoice PDF — negative (critical)", () => {
  it("no import of browser-rendering remains and the module is gone", () => {
    expect(existsSync(join(process.cwd(), "lib/pdf/browser-rendering.ts"))).toBe(false);
    for (const f of ["lib/invoices/render.ts", "lib/invoices/invoice-pdf.ts", "lib/invoices/template.ts"]) {
      const src = readFileSync(join(process.cwd(), f), "utf8");
      expect(src, `${f} must not import browser-rendering`).not.toMatch(/from ["']@\/lib\/pdf\/browser-rendering["']/);
    }
    // And the renderer draws with pdf-lib.
    expect(readFileSync(join(process.cwd(), "lib/invoices/invoice-pdf.ts"), "utf8")).toMatch(/from ["']pdf-lib["']/);
  });

  it("renders STORED tax values — it never recomputes tax at render time", async () => {
    // Deliberately inconsistent: a recomputation of 199 would give 15.18/15.18, but
    // the stored values are 1.00/2.00. The PDF must show the STORED ones.
    const t = await textOf(await renderInvoicePdfLib(row({ cgst: 1.0, sgst: 2.0, taxable_value: 196.0 })));
    expect(t).toContain("₹1.00");
    expect(t).toContain("₹2.00");
    expect(t).toContain("₹196.00");
    expect(t).not.toContain("₹15.18");
  });

  it("a render failure returns a typed error, never HTML masquerading as a PDF", async () => {
    // Force a bug: a row shape the renderer cannot draw (null poisoned line_items).
    const bad = { ...row(), line_items: null as unknown as InvoiceRow["line_items"], gross_amount: NaN };
    // line_items null falls back to a default item, so instead corrupt a required
    // numeric via a getter that throws when read.
    const poisoned = row();
    Object.defineProperty(poisoned, "gross_amount", { get() { throw new Error("boom"); } });
    const r = await renderInvoicePdf(poisoned);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error).toMatch(/invoice_render/);
      expect(r.error).not.toMatch(/<html/i);
    }
    void bad;
  });

  it("another user's invoice returns 403; missing 404; unauthenticated 401", () => {
    expect(invoiceAccess({ user_id: "owner" }, "someone_else")).toBe(403);
    expect(invoiceAccess({ user_id: "owner" }, "owner")).toBe(200);
    expect(invoiceAccess(null, "owner")).toBe(404);
    expect(invoiceAccess({ user_id: "owner" }, null)).toBe(401);
  });
});

describe("fixes5 invoice PDF — edge", () => {
  it("a null buyer name renders honestly (a dash, never the string 'null')", async () => {
    // INVOICE Phase 2: a null buyer name renders as a dash, not "null" (and not
    // "Customer" — the reference layout uses a dash).
    const t = await textOf(await renderInvoicePdfLib(row({ buyer_name: null })));
    expect(t).toContain("—");
    expect(t).not.toMatch(/\bnull\b/);
  });

  it("a very long buyer name wraps and does not break the layout (still a PDF)", async () => {
    const bytes = await renderInvoicePdfLib(row({ buyer_name: "Averyverylongbuyername ".repeat(20).trim() }));
    expect(isPdf(bytes)).toBe(true);
    expect((await textOf(bytes))).toContain("Averyverylongbuyername");
  });

  it("a non-ASCII buyer name degrades cleanly (non-encodable glyphs dropped, never throws)", async () => {
    // The DejaVu subset cannot encode Devanagari/Cyrillic; safe() drops them. The
    // ASCII portion still renders and the document is a valid PDF.
    const bytes = await renderInvoicePdfLib(row({ buyer_name: "Ramesh रमेश Kумar" }));
    expect(isPdf(bytes)).toBe(true);
    expect(await textOf(bytes)).toContain("Ramesh");
  });

  it("a five-digit sequence (9999 → 10000) renders the full invoice number intact", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ invoice_no: "RMR/26-27/10000" })));
    expect(t).toContain("RMR/26-27/10000");
  });
});
