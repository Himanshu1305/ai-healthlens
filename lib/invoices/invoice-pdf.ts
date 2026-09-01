/**
 * lib/invoices/invoice-pdf.ts — render a GST tax invoice to a PDF ENTIRELY
 * IN-RUNTIME with pdf-lib (FIXES5 Phase 1).
 *
 * WHY THIS REPLACES BROWSER RENDERING. The invoice previously depended on
 * Cloudflare Browser Rendering, which was never configured and returned HTTP 400
 * — the founder's real `pdf_render_http_400` on RMR/26-27/0001. It is the SECOND
 * path that dependency broke (the doctor PDF was the first). This generator has NO
 * external dependency and NO browser, so a GST invoice never depends on a third
 * party being reachable. It follows the working doctor-summary-pdf.ts.
 *
 * It renders ONLY the values already stored on the invoice row — it NEVER
 * recomputes tax at render time (asserted in tests). INVOICE session: the ₹ sign
 * (U+20B9) is absent from Helvetica's WinAnsi encoding, so the invoice now embeds
 * DejaVu Sans (which contains it) via @pdf-lib/fontkit. The Rupee sign renders —
 * no "INR" fallback (I2).
 */
import { PDFDocument, rgb, type PDFPage, type PDFFont, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { SUPPLIER } from "@/lib/invoices/constants";
import { DEJAVU_SANS, DEJAVU_SANS_BOLD } from "@/lib/invoices/dejavu-font";
import type { InvoiceRow, InvoiceLineItem } from "@/lib/invoices/template";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MX = 40;
const CONTENT_W = PAGE_W - 2 * MX;

const NAVY = rgb(0x15 / 255, 0x2d / 255, 0x4a / 255); // #152d4a
const GOLD = rgb(0xc9 / 255, 0xa9 / 255, 0x61 / 255); // #c9a961
const INK = rgb(0.11, 0.17, 0.23);
const GREY = rgb(0.36, 0.4, 0.45);
const WHITE = rgb(1, 1, 1);
const LIGHT = rgb(0.79, 0.83, 0.89);
const HAIRLINE = rgb(0.84, 0.87, 0.91);

/**
 * Keep only characters the embedded DejaVu Sans subset can draw — ASCII, Latin-1,
 * the punctuation ranges, and currency (incl. ₹ U+20B9). Anything else (emoji,
 * CJK, Devanagari) is dropped so drawing never throws. The Rupee sign is KEPT.
 */
function safe(s: unknown): string {
  return String(s ?? "").replace(
    /[^\x20-\x7E -ÿ‐-‧‰-⁞₠-₿™−]/g,
    "",
  );
}

/** Money with the correct currency sign: "₹199.00" / "$99.00". The ₹ renders via
 * the embedded DejaVu Sans (I2 — no "INR" fallback). */
function money(currency: string, n: number): string {
  const amount = Number(n).toFixed(2);
  return currency === "INR" ? `₹${amount}` : `$${amount}`;
}

function fmtDate(iso: string): string {
  const d = String(iso ?? "").slice(0, 10).split("-");
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(iso ?? "");
}

interface Ctx {
  font: PDFFont;
  bold: PDFFont;
  page: PDFPage;
  y: number;
}

function text(
  ctx: Ctx,
  s: string,
  x: number,
  opts: { size?: number; bold?: boolean; color?: RGB } = {},
) {
  const size = opts.size ?? 9.5;
  ctx.page.drawText(safe(s), {
    x,
    y: ctx.y - size,
    size,
    font: opts.bold ? ctx.bold : ctx.font,
    color: opts.color ?? INK,
  });
}

/** Right-align `s` so its right edge sits at `xRight`. */
function textRight(
  ctx: Ctx,
  s: string,
  xRight: number,
  opts: { size?: number; bold?: boolean; color?: RGB } = {},
) {
  const size = opts.size ?? 9.5;
  const font = opts.bold ? ctx.bold : ctx.font;
  const w = font.widthOfTextAtSize(safe(s), size);
  ctx.page.drawText(safe(s), { x: xRight - w, y: ctx.y - size, size, font, color: opts.color ?? INK });
}

function wrap(s: string, font: PDFFont, size: number, width: number): string[] {
  const words = safe(s).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(trial, size) > width && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = trial;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

/** A wrapped paragraph from the current y, advancing y. Returns lines drawn. */
function paragraph(ctx: Ctx, s: string, x: number, width: number, opts: { size?: number; bold?: boolean; color?: RGB } = {}) {
  const size = opts.size ?? 9;
  const lh = size * 1.35;
  for (const line of wrap(s, opts.bold ? ctx.bold : ctx.font, size, width)) {
    ctx.page.drawText(line, {
      x,
      y: ctx.y - size,
      size,
      font: opts.bold ? ctx.bold : ctx.font,
      color: opts.color ?? INK,
    });
    ctx.y -= lh;
  }
}

interface Column {
  header: string;
  width: number;
  align: "left" | "right";
}

/** Columns for the items table, per tax mode (widths sum to CONTENT_W). */
function columnsFor(mode: InvoiceRow["tax_mode"]): Column[] {
  const base = (): Column[] => [
    { header: "#", width: 22, align: "left" },
    { header: "Description", width: 150, align: "left" },
    { header: "SAC", width: 52, align: "left" },
    { header: "Taxable value", width: 82, align: "right" },
  ];
  if (mode === "CGST_SGST") {
    return [
      ...base(),
      { header: "CGST 9%", width: 68, align: "right" },
      { header: "SGST 9%", width: 68, align: "right" },
      { header: "Total", width: 73, align: "right" },
    ];
  }
  if (mode === "EXPORT") {
    return [
      ...base(),
      { header: "Rate", width: 44, align: "right" },
      { header: "Zero-rated", width: 84, align: "right" },
      { header: "Total", width: 81, align: "right" },
    ];
  }
  return [
    ...base(),
    { header: "IGST 18%", width: 82, align: "right" },
    { header: "Total", width: 87, align: "right" },
  ];
}

/** The cell values for a line item at row `i` — tax shown on the first row only. */
function cellsFor(inv: InvoiceRow, it: InvoiceLineItem, i: number): string[] {
  const first = i === 0;
  const base = [String(i + 1), it.description ?? "", it.sac ?? SUPPLIER.sac, money(inv.currency, it.amount)];
  if (inv.tax_mode === "CGST_SGST") {
    return [...base, first ? money(inv.currency, inv.cgst) : "", first ? money(inv.currency, inv.sgst) : "", first ? money(inv.currency, inv.gross_amount) : ""];
  }
  if (inv.tax_mode === "EXPORT") {
    return [...base, "0%", money(inv.currency, 0), first ? money(inv.currency, inv.gross_amount) : ""];
  }
  return [...base, first ? money(inv.currency, inv.igst) : "", first ? money(inv.currency, inv.gross_amount) : ""];
}

/** Render a stored invoice row to a PDF. Pure — no I/O, no network. */
export async function renderInvoicePdfLib(inv: InvoiceRow): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  // Embed DejaVu Sans (contains the Rupee sign U+20B9) via fontkit. `subset: true`
  // keeps only the glyphs actually drawn, so the PDF stays small.
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(DEJAVU_SANS, { subset: true });
  const bold = await doc.embedFont(DEJAVU_SANS_BOLD, { subset: true });
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const ctx: Ctx = { font, bold, page, y: PAGE_H };

  const label = inv.docLabel ?? "TAX INVOICE";
  const buyerName = inv.buyer_name?.trim() || "Customer";
  const gstin = inv.buyer_gstin?.trim() || "Unregistered";
  const items = Array.isArray(inv.line_items) && inv.line_items.length ? inv.line_items : [
    { description: "ReadMyReport Pro", sac: SUPPLIER.sac, amount: inv.gross_amount },
  ];

  // --- Header band (navy) with the label in gold. ---------------------------
  const bandH = 66;
  page.drawRectangle({ x: 0, y: PAGE_H - bandH, width: PAGE_W, height: bandH, color: NAVY });
  ctx.y = PAGE_H - 20;
  text(ctx, SUPPLIER.legalName, MX, { size: 15, bold: true, color: WHITE });
  ctx.y -= 18;
  text(ctx, `GSTIN ${SUPPLIER.gstin}  ·  LLPIN ${SUPPLIER.llpin}  ·  PAN ${SUPPLIER.pan}`, MX, { size: 8, color: LIGHT });
  // Right side of the band.
  ctx.y = PAGE_H - 22;
  textRight(ctx, label, PAGE_W - MX, { size: 18, bold: true, color: GOLD });
  ctx.y -= 18;
  textRight(ctx, inv.invoice_no, PAGE_W - MX, { size: 11, color: WHITE });
  ctx.y -= 13;
  textRight(ctx, fmtDate(inv.created_at), PAGE_W - MX, { size: 9, color: LIGHT });

  // --- Supplier / Billed To columns. ----------------------------------------
  ctx.y = PAGE_H - bandH - 20;
  const colW = (CONTENT_W - 24) / 2;
  const leftX = MX;
  const rightX = MX + colW + 24;
  const topY = ctx.y;

  text(ctx, "Supplier", leftX, { size: 9.5, bold: true, color: NAVY });
  text(ctx, "Billed To", rightX, { size: 9.5, bold: true, color: NAVY });
  ctx.y -= 14;

  const supplierLines = [
    SUPPLIER.legalName,
    `${SUPPLIER.state} (${SUPPLIER.stateCode}), India - ${SUPPLIER.pin}`,
    `GSTIN: ${SUPPLIER.gstin}`,
    `SAC: ${SUPPLIER.sac}`,
  ];
  const buyerLines = [
    buyerName,
    `${inv.buyer_state ? `${inv.buyer_state}, ` : ""}${inv.buyer_country ?? ""}`.trim() || "-",
    `GSTIN: ${gstin}`,
  ];
  const rowsCount = Math.max(supplierLines.length, buyerLines.length);
  let yy = ctx.y;
  for (let i = 0; i < rowsCount; i++) {
    ctx.y = yy;
    if (supplierLines[i]) {
      for (const line of wrap(supplierLines[i], font, 9, colW)) {
        text(ctx, line, leftX, { size: 9, color: i === 0 ? INK : GREY });
        ctx.y -= 12;
      }
    }
    let ry = yy;
    if (buyerLines[i]) {
      for (const line of wrap(buyerLines[i], font, 9, colW)) {
        ctx.page.drawText(safe(line), { x: rightX, y: ry - 9, size: 9, font, color: i === 0 ? INK : GREY });
        ry -= 12;
      }
    }
    yy = Math.min(ctx.y, ry);
  }
  ctx.y = yy - 8;
  void topY;

  // --- Items table. ---------------------------------------------------------
  const cols = columnsFor(inv.tax_mode);
  const pad = 5;
  // Header row.
  ctx.page.drawRectangle({ x: MX, y: ctx.y - 16, width: CONTENT_W, height: 16, color: rgb(0.95, 0.96, 0.97) });
  let x = MX;
  const headerBaseY = ctx.y;
  for (const c of cols) {
    ctx.y = headerBaseY - 3;
    if (c.align === "right") textRight(ctx, c.header, x + c.width - pad, { size: 7.5, bold: true, color: NAVY });
    else text(ctx, c.header, x + pad, { size: 7.5, bold: true, color: NAVY });
    x += c.width;
  }
  ctx.y = headerBaseY - 16;
  ctx.page.drawLine({ start: { x: MX, y: ctx.y }, end: { x: MX + CONTENT_W, y: ctx.y }, thickness: 0.6, color: HAIRLINE });
  ctx.y -= 4;

  for (let i = 0; i < items.length; i++) {
    const values = cellsFor(inv, items[i], i);
    // Row height from the Description column (widest text).
    const descIdx = 1;
    const descLines = wrap(values[descIdx], font, 8.5, cols[descIdx].width - 2 * pad);
    const rowH = Math.max(1, descLines.length) * 11 + 3;
    const rowTop = ctx.y;
    x = MX;
    for (let c = 0; c < cols.length; c++) {
      if (c === descIdx) {
        descLines.forEach((line, li) => {
          ctx.page.drawText(line, { x: x + pad, y: rowTop - 8.5 - li * 11, size: 8.5, font, color: INK });
        });
      } else {
        ctx.y = rowTop;
        if (cols[c].align === "right") textRight(ctx, values[c], x + cols[c].width - pad, { size: 8.5 });
        else text(ctx, values[c], x + pad, { size: 8.5 });
      }
      x += cols[c].width;
    }
    ctx.y = rowTop - rowH;
    ctx.page.drawLine({ start: { x: MX, y: ctx.y }, end: { x: MX + CONTENT_W, y: ctx.y }, thickness: 0.4, color: HAIRLINE });
  }
  ctx.y -= 10;

  // --- Totals (right-aligned block). ----------------------------------------
  const totRight = MX + CONTENT_W;
  const totLeft = totRight - 220;
  const totalsLines: Array<[string, string, boolean]> = [];
  totalsLines.push(["Taxable value", money(inv.currency, inv.taxable_value), false]);
  if (inv.tax_mode === "CGST_SGST") {
    totalsLines.push(["CGST 9%", money(inv.currency, inv.cgst), false]);
    totalsLines.push(["SGST 9%", money(inv.currency, inv.sgst), false]);
  } else if (inv.tax_mode === "IGST") {
    totalsLines.push(["IGST 18%", money(inv.currency, inv.igst), false]);
  } else {
    totalsLines.push(["Tax (zero-rated export)", money(inv.currency, 0), false]);
  }
  totalsLines.push([
    inv.tax_mode === "EXPORT" ? "Total (export, zero-rated)" : "Total (inclusive of GST)",
    money(inv.currency, inv.gross_amount),
    true,
  ]);
  for (const [lbl, val, isTotal] of totalsLines) {
    if (isTotal) {
      ctx.page.drawLine({ start: { x: totLeft, y: ctx.y }, end: { x: totRight, y: ctx.y }, thickness: 1.2, color: NAVY });
      ctx.y -= 4;
    }
    text(ctx, lbl, totLeft, { size: 9, bold: isTotal, color: isTotal ? NAVY : GREY });
    textRight(ctx, val, totRight, { size: 9, bold: isTotal, color: INK });
    ctx.y -= 14;
  }
  ctx.y -= 6;

  // --- Export LUT block / reverse-charge line. ------------------------------
  if (inv.tax_mode === "EXPORT") {
    ctx.page.drawRectangle({ x: MX, y: ctx.y - 52, width: CONTENT_W, height: 52, borderColor: GOLD, borderWidth: 1, color: rgb(0.984, 0.969, 0.933) });
    ctx.y -= 6;
    paragraph(
      ctx,
      `Export of service - zero-rated supply. Supply meant for export under Letter of Undertaking (LUT) without payment of IGST, per the second proviso to Section 16(3) of the IGST Act, 2017. LUT ARN ${SUPPLIER.lutArn}, dated ${SUPPLIER.lutDate}, FY ${SUPPLIER.lutFy}.`,
      MX + 8,
      CONTENT_W - 16,
      { size: 8, bold: true, color: INK },
    );
    const fxNote = inv.fx_is_fallback
      ? "(fallback rate - a live rate was not available at issue; provided for reference)"
      : "(rate at time of issue)";
    paragraph(ctx, `Exchange rate used: 1 USD = ₹${inv.fx_rate ?? "-"} ${fxNote}`, MX + 8, CONTENT_W - 16, { size: 8, color: GREY });
    ctx.y -= 6;
  } else {
    text(ctx, "Tax payable on reverse charge basis: No. Prices inclusive of GST.", MX, { size: 8.5, color: GREY });
    ctx.y -= 16;
  }

  // --- Bank details / Declaration (two columns). ----------------------------
  const bankTop = ctx.y;
  text(ctx, "Bank details", leftX, { size: 9, bold: true, color: NAVY });
  text(ctx, "Declaration", rightX, { size: 9, bold: true, color: NAVY });
  ctx.y -= 13;
  const bankLines = [
    SUPPLIER.bankName,
    `A/C ${SUPPLIER.accountNo} (${SUPPLIER.accountType})`,
    `IFSC ${SUPPLIER.ifsc}`,
    `UPI ${SUPPLIER.upi}`,
  ];
  const bankYStart = ctx.y;
  for (const l of bankLines) {
    text(ctx, l, leftX, { size: 8.5, color: GREY });
    ctx.y -= 12;
  }
  const bankBottom = ctx.y;
  ctx.y = bankYStart;
  const declText = `We declare that this ${label.toLowerCase()} shows the actual price of the services described and that all particulars are true and correct.`;
  for (const line of wrap(declText, font, 8.5, colW)) {
    ctx.page.drawText(safe(line), { x: rightX, y: ctx.y - 8.5, size: 8.5, font, color: GREY });
    ctx.y -= 12;
  }
  ctx.y = Math.min(bankBottom, ctx.y) - 10;
  void bankTop;

  // --- Footer address line. -------------------------------------------------
  ctx.page.drawLine({ start: { x: MX, y: ctx.y }, end: { x: MX + CONTENT_W, y: ctx.y }, thickness: 0.5, color: HAIRLINE });
  ctx.y -= 4;
  text(
    ctx,
    `${SUPPLIER.legalName} · ${SUPPLIER.state} (${SUPPLIER.stateCode}), India - ${SUPPLIER.pin} · GSTIN ${SUPPLIER.gstin}`,
    MX,
    { size: 7.5, color: GREY },
  );

  return doc.save();
}
