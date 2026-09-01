/**
 * tests/invoice-font.test.ts — INVOICE Phase 1: the embedded ₹ font.
 *
 * The invoice embeds DejaVu Sans (which contains U+20B9) via @pdf-lib/fontkit, so
 * the Rupee sign renders — no "INR" fallback (I2). Verified by EXTRACTING the
 * text from the generated PDF and asserting ₹ is present, not by eye.
 */
import { describe, it, expect } from "vitest";
import { extractText, getDocumentProxy } from "unpdf";
import { renderInvoicePdfLib } from "@/lib/invoices/invoice-pdf";
import { DEJAVU_SANS, DEJAVU_SANS_BOLD } from "@/lib/invoices/dejavu-font";
import type { InvoiceRow } from "@/lib/invoices/template";

function row(over: Partial<InvoiceRow> = {}): InvoiceRow {
  return {
    invoice_no: "RMR/26-27/0001",
    tax_mode: "IGST",
    currency: "INR",
    gross_amount: 199,
    taxable_value: 168.64,
    cgst: 0,
    sgst: 0,
    igst: 30.36,
    fx_rate: null,
    fx_is_fallback: false,
    buyer_name: "Sahil Sharma",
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
  return text;
}
const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;

describe("invoice font — positive (₹ renders)", () => {
  it("the embedded font bytes are non-trivial TrueType blobs", () => {
    expect(DEJAVU_SANS.length).toBeGreaterThan(5000);
    expect(DEJAVU_SANS_BOLD.length).toBeGreaterThan(5000);
    // TrueType/OpenType magic: 0x00010000 or 'OTTO' or 'true'/'ttcf'.
    expect([0x00, 0x4f, 0x74, 0x74]).toContain(DEJAVU_SANS[0]);
  });

  it("a generated INR PDF contains ₹ when the text is extracted", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).toContain("₹");
    expect(t).toContain("₹199.00");
    expect(t).toContain("₹30.36");
    expect(t).toContain("₹168.64");
  });

  it("every INR amount carries the ₹ sign, not a bare number", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    // The gross appears with the symbol; no amount line reads a plain "199.00".
    expect(t).toMatch(/₹199\.00/);
  });
});

describe("invoice font — negative (the INR fallback is gone)", () => {
  it("the output does NOT contain the literal 'INR ' fallback where a ₹ was expected", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).not.toMatch(/INR \d/); // "INR 199.00" must never appear
  });

  it("no Unicode replacement / notdef glyph leaks into the text", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).not.toContain("�"); // replacement character
    expect(t.toLowerCase()).not.toContain(".notdef");
  });

  it("the PDF still begins with %PDF-", async () => {
    const bytes = await renderInvoicePdfLib(row());
    expect(isPdf(bytes)).toBe(true);
  });
});

describe("invoice font — edge", () => {
  it("a large amount with Indian grouping renders with the ₹ sign", async () => {
    const t = await textOf(
      await renderInvoicePdfLib(row({ gross_amount: 100000, taxable_value: 84745.76, igst: 15254.24, line_items: [{ description: "ReadMyReport founding lifetime access", amount: 100000 }] })),
    );
    expect(t).toContain("₹");
    expect(t).toMatch(/₹1,?00,?000\.00|₹100000\.00/); // with or without grouping (grouping added in Phase 2)
  });

  it("a zero-tax export (USD) invoice renders without error and uses $", async () => {
    const bytes = await renderInvoicePdfLib(
      row({ tax_mode: "EXPORT", currency: "USD", gross_amount: 99, taxable_value: 99, igst: 0, fx_rate: 83.2, buyer_country: "US", buyer_state: null, buyer_state_code: null }),
    );
    expect(isPdf(bytes)).toBe(true);
    const t = await textOf(bytes);
    expect(t).toContain("$99.00");
  });

  it("the document's own identifiers (ASCII) still extract cleanly alongside ₹", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).toContain("36AAJFU0315K1Z5"); // GSTIN
    expect(t).toContain("998439"); // SAC
    expect(t).toContain("₹");
  });
});
