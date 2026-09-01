/**
 * tests/invoice-layout.test.ts — INVOICE Phase 2: the layout matches the USD
 * Vision AI reference (hearlog/BornClock), with ReadMyReport's identity and the
 * botanical-green accent. Asserted against the ACTUAL extracted PDF text (unpdf).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractText, getDocumentProxy } from "unpdf";
import { renderInvoicePdfLib } from "@/lib/invoices/invoice-pdf";
import { amountInWords, formatIndianAmount, integerToIndianWords } from "@/lib/invoices/amount-words";
import type { InvoiceRow } from "@/lib/invoices/template";

function row(over: Partial<InvoiceRow> = {}): InvoiceRow {
  return {
    invoice_no: "RMR/26-27/0001", tax_mode: "IGST", currency: "INR",
    gross_amount: 199, taxable_value: 168.64, cgst: 0, sgst: 0, igst: 30.36,
    fx_rate: null, fx_is_fallback: false,
    buyer_name: "Sahil Sharma", buyer_email: "sahil@example.com", buyer_country: "IN",
    buyer_state: "Telangana", buyer_state_code: "36", buyer_gstin: null,
    subscription_id: "sub_TWOpvwkaVL1Sfb", payment_id: "pay_ABC123",
    line_items: [{ description: "ReadMyReport Pro — Monthly subscription", sac: "998439", amount: 199 }],
    created_at: "2026-08-27T10:00:00Z",
    ...over,
  };
}
async function textOf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.replace(/\s+/g, " ");
}

describe("invoice layout — positive (every reference section present)", () => {
  it("contains the three column headings + AMOUNT IN WORDS + the logo product name", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    for (const h of ["SUPPLIER", "BILLED TO", "INVOICE DETAILS", "AMOUNT IN WORDS"]) expect(t).toContain(h);
    expect(t).toContain("ReadMyReport");
    expect(t).toContain("A product of USD Vision AI LLP");
    expect(t).toContain("Tax invoice");
  });

  it("shows the supplier identifiers, registered office and the readmyreport.com footer", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).toContain("36AAJFU0315K1Z5"); // GSTIN
    expect(t).toContain("ACR-6615"); // LLPIN
    expect(t).toContain("998439"); // SAC
    expect(t).toContain("Aparna Sarovar Zenith"); // registered office
    expect(t).toContain("readmyreport.com");
    expect(t).toContain("Razorpay"); // gateway
    expect(t).toContain("Issued electronically"); // signature block
    expect(t).toContain("Qty"); // items table has Qty + Unit value columns
    expect(t).toContain("Unit value");
  });

  it("intra-state (Telangana) shows CGST and SGST as two columns", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ tax_mode: "CGST_SGST", cgst: 15.18, sgst: 15.18, igst: 0 })));
    expect(t).toContain("CGST 9%");
    expect(t).toContain("SGST 9%");
    expect(t).not.toContain("IGST 18%");
  });

  it("inter-state shows IGST as one column", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ buyer_state: "Maharashtra", buyer_state_code: "27" })));
    expect(t).toContain("IGST 18%");
    expect(t).not.toContain("CGST 9%");
  });

  it("export shows the LUT declaration + FX rate with ₹", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({
      tax_mode: "EXPORT", currency: "USD", gross_amount: 99, taxable_value: 99, igst: 0,
      fx_rate: 83.2, buyer_country: "US", buyer_state: null, buyer_state_code: null,
    })));
    expect(t).toContain("AD360726011878N");
    expect(t).toMatch(/Section 16/);
    expect(t).toContain("1 USD = ₹83.2");
    expect(t).toContain("$99.00");
  });

  it("the product description differs per plan", async () => {
    const monthly = await textOf(await renderInvoicePdfLib(row({ line_items: [{ description: "ReadMyReport Pro — Monthly subscription", amount: 199 }] })));
    expect(monthly).toContain("Monthly subscription");
    expect(monthly).toContain("Delivered electronically.");
    const lifetime = await textOf(await renderInvoicePdfLib(row({ line_items: [{ description: "ReadMyReport founding lifetime access", amount: 4999 }], gross_amount: 4999, taxable_value: 4236.44, igst: 762.56 })));
    expect(lifetime).toContain("founding lifetime access");
    expect(lifetime).toContain("Founding member pricing.");
  });
});

describe("invoice layout — negative (critical)", () => {
  it("renders STORED tax values — it never recomputes tax", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ tax_mode: "CGST_SGST", cgst: 1.0, sgst: 2.0, taxable_value: 196.0, igst: 0 })));
    expect(t).toContain("₹1.00");
    expect(t).toContain("₹2.00");
    expect(t).toContain("₹196.00");
    expect(t).not.toContain("₹15.18");
  });

  it("no Browser Rendering import, and no red colour token in the renderer", () => {
    const src = readFileSync(join(process.cwd(), "lib/invoices/invoice-pdf.ts"), "utf8");
    expect(src).not.toMatch(/browser-rendering/);
    // Red is reserved for critical medical values — never on an invoice.
    expect(src).not.toMatch(/\bRED\b/);
    expect(src.toLowerCase()).not.toMatch(/rgb\(0\.[7-9]\d*,\s*0\.[0-1]/); // a strong red rgb()
    expect(src).toContain("0x0f / 255"); // the botanical-green accent
  });

  it("the totals foot exactly: taxable + taxes = gross (stored)", async () => {
    const r = row({ tax_mode: "CGST_SGST", cgst: 15.18, sgst: 15.18, igst: 0 });
    expect(Number((r.taxable_value + r.cgst + r.sgst).toFixed(2))).toBe(r.gross_amount);
    const t = await textOf(await renderInvoicePdfLib(r));
    expect(t).toContain("Total INR");
    expect(t).toContain("₹199.00");
  });

  it("verifies against the founder's real invoice", async () => {
    const t = await textOf(await renderInvoicePdfLib(row()));
    expect(t).toContain("Sahil Sharma");
    expect(t).toContain("Telangana");
    expect(t).toContain("₹199.00");
    expect(t).toContain("₹168.64");
    expect(t).toContain("₹30.36");
    expect(t).toContain("RMR/26-27/0001");
  });
});

describe("credit note — shares the same layout + font (INVOICE 4.2)", () => {
  it("a CREDIT NOTE renders with the same green sections, DejaVu ₹, and its label in the header", async () => {
    // scripts/issue-refund.ts renders exactly this: the invoice row with a
    // docLabel of 'CREDIT NOTE'. It must reuse the invoice layout + font.
    const t = await textOf(await renderInvoicePdfLib(row({
      invoice_no: "RMR/CN/26-27/0001", docLabel: "CREDIT NOTE",
      line_items: [{ description: "Refund against RMR/26-27/0001", sac: "998439", amount: 199 }],
    })));
    expect(t).toContain("CREDIT NOTE");
    expect(t).not.toContain("Tax invoice"); // the label is replaced, not appended
    expect(t).toContain("SUPPLIER");
    expect(t).toContain("AMOUNT IN WORDS");
    expect(t).toContain("₹199.00"); // same DejaVu ₹ path
    expect(t).toContain("RMR/CN/26-27/0001");
  });
});

describe("invoice layout — edge", () => {
  it("a null buyer name renders as a dash, not 'null'", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ buyer_name: null })));
    expect(t).toContain("—");
    expect(t).not.toMatch(/\bnull\b/);
  });

  it("a very long buyer name does not break the render (still a PDF)", async () => {
    const bytes = await renderInvoicePdfLib(row({ buyer_name: "Averyverylongbuyername ".repeat(15).trim() }));
    expect(bytes[0]).toBe(0x25);
    expect(await textOf(bytes)).toContain("Averyverylongbuyername");
  });

  it("a multi-line description renders", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({
      line_items: [{ description: "ReadMyReport Pro annual subscription with an extended descriptive line that must wrap across the description cell", amount: 199 }],
    })));
    expect(t).toContain("annual subscription");
  });

  it("a five-digit sequence (10000) renders intact", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ invoice_no: "RMR/26-27/10000" })));
    expect(t).toContain("RMR/26-27/10000");
  });

  it("a ₹1,00,000 amount renders with Indian grouping and correct words", async () => {
    const t = await textOf(await renderInvoicePdfLib(row({ gross_amount: 100000, taxable_value: 84745.76, igst: 15254.24, line_items: [{ description: "ReadMyReport founding lifetime access", amount: 100000 }] })));
    expect(t).toContain("₹1,00,000.00");
    expect(t).toContain("One Lakh");
  });
});

describe("amount-words helper (pure)", () => {
  it("Indian words: positive", () => {
    expect(amountInWords(199, "INR")).toBe("Indian Rupees One Hundred Ninety Nine Only");
    expect(integerToIndianWords(100000)).toBe("One Lakh");
    expect(integerToIndianWords(10000000)).toBe("One Crore");
    expect(integerToIndianWords(123456)).toBe("One Lakh Twenty Three Thousand Four Hundred Fifty Six");
  });
  it("paise / cents and USD", () => {
    expect(amountInWords(199.5, "INR")).toBe("Indian Rupees One Hundred Ninety Nine and Fifty Paise Only");
    expect(amountInWords(99, "USD")).toBe("US Dollars Ninety Nine Only");
  });
  it("negative / zero", () => {
    expect(integerToIndianWords(0)).toBe("Zero");
    expect(amountInWords(0, "INR")).toBe("Indian Rupees Zero Only");
    expect(integerToIndianWords(-5)).toBe("Zero");
  });
  it("Indian grouping: edge", () => {
    expect(formatIndianAmount(100000)).toBe("1,00,000.00");
    expect(formatIndianAmount(199)).toBe("199.00");
    expect(formatIndianAmount(1234567.5)).toBe("12,34,567.50");
  });
});
