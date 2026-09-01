/**
 * lib/invoices/invoice-pdf.ts — render a GST tax invoice to a PDF ENTIRELY
 * IN-RUNTIME with pdf-lib. Matches the USD Vision AI cross-product format
 * (hearlog / BornClock), with ReadMyReport's identity and the botanical-green
 * accent (INVOICE session Phase 2).
 *
 * WHY pdf-lib (not Browser Rendering): FIXES5 removed Cloudflare Browser Rendering
 * after it broke two paths (the doctor PDF, then the invoice's
 * `pdf_render_http_400`). A GST invoice must not depend on a third party being
 * reachable. NO external dependency, NO browser.
 *
 * I1: renders ONLY values already stored on the invoice row — NEVER recomputes tax
 * at render time (asserted). I2: the Rupee sign ₹ renders via an embedded DejaVu
 * Sans subset — NO "INR" fallback. Red is never used (design system).
 */
import { PDFDocument, rgb, type PDFPage, type PDFFont, type RGB } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { SUPPLIER } from "@/lib/invoices/constants";
import { DEJAVU_SANS, DEJAVU_SANS_BOLD } from "@/lib/invoices/dejavu-font";
import { amountInWords, formatIndianAmount } from "@/lib/invoices/amount-words";
import { brand } from "@/lib/brand";
import type { InvoiceRow, InvoiceLineItem } from "@/lib/invoices/template";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MX = 40;
const CONTENT_W = PAGE_W - 2 * MX;

// Botanical green accent (#0F6E56) — the whole document; never navy/gold, never red.
const GREEN = rgb(0x0f / 255, 0x6e / 255, 0x56 / 255);
const GREEN_TINT = rgb(0.92, 0.96, 0.945); // amount-in-words box + subtle fills
const INK = rgb(0.11, 0.17, 0.23);
const GREY = rgb(0.4, 0.44, 0.49);
const WHITE = rgb(1, 1, 1);
const HAIRLINE = rgb(0.83, 0.86, 0.89);

const REGISTERED_OFFICE =
  "A206, Aparna Sarovar Zenith, Kanchi Gachibowli Road, Nallagandla, Hyderabad, Telangana 500046";

/** Keep only characters the embedded DejaVu Sans subset can draw (ASCII + Latin-1
 * + punctuation + currency incl. ₹). Anything else is dropped so drawing never
 * throws. The Rupee sign is KEPT. */
function safe(s: unknown): string {
  return String(s ?? "").replace(
    /[^\x20-\x7E -ÿ‐-‧‰-⁞₠-₿™−]/g,
    "",
  );
}

/** Money with the correct currency sign; INR uses Indian grouping + ₹ (I2). */
function money(currency: string, n: number): string {
  return currency === "INR" ? `₹${formatIndianAmount(n)}` : `$${Number(n).toFixed(2)}`;
}

function fmtDate(iso: string): string {
  const d = String(iso ?? "").slice(0, 10).split("-");
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(iso ?? "");
}

interface Ctx {
  font: PDFFont;
  bold: PDFFont;
  page: PDFPage;
}

/** Draw text with the top edge at `yTop` (so callers think in "top of line"). */
function draw(ctx: Ctx, s: string, x: number, yTop: number, opts: { size?: number; bold?: boolean; color?: RGB } = {}) {
  const size = opts.size ?? 9;
  ctx.page.drawText(safe(s), { x, y: yTop - size, size, font: opts.bold ? ctx.bold : ctx.font, color: opts.color ?? INK });
}

function drawRight(ctx: Ctx, s: string, xRight: number, yTop: number, opts: { size?: number; bold?: boolean; color?: RGB } = {}) {
  const size = opts.size ?? 9;
  const font = opts.bold ? ctx.bold : ctx.font;
  const w = font.widthOfTextAtSize(safe(s), size);
  ctx.page.drawText(safe(s), { x: xRight - w, y: yTop - size, size, font, color: opts.color ?? INK });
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

/**
 * Draw the connected-nodes brand mark (public/logo.svg) as pure pdf-lib vectors —
 * no image embed, no I/O (the approach BRANDING used for the doctor PDF). `yTop`
 * is the top edge; authored in a 200×200 box, scaled to `size`.
 */
function drawMark(page: PDFPage, x: number, yTop: number, size: number, color: RGB) {
  const s = size / 200;
  const P = (dx: number, dy: number) => ({ x: x + dx * s, y: yTop - dy * s });
  const stroke = 6 * s;
  const thin = Math.max(2 * s, 0.6);
  const poly: [number, number][] = [[50, 150], [75, 90], [125, 90], [115, 130]];
  for (let i = 0; i < poly.length - 1; i++) {
    page.drawLine({ start: P(...poly[i]), end: P(...poly[i + 1]), thickness: stroke, color });
  }
  page.drawLine({ start: P(125, 90), end: P(175, 35), thickness: stroke, color });
  page.drawLine({ start: P(175, 35), end: P(150, 42), thickness: thin, color });
  page.drawLine({ start: P(175, 35), end: P(168, 60), thickness: thin, color });
  const dots: [number, number, number][] = [
    [50, 150, 13], [75, 90, 13], [125, 90, 13], [115, 130, 13],
    [30, 100, 11], [50, 50, 11], [80, 25, 11], [118, 45, 11],
    [170, 105, 11], [150, 150, 11], [102, 180, 11],
  ];
  for (const [dx, dy, r] of dots) {
    const p = P(dx, dy);
    page.drawCircle({ x: p.x, y: p.y, size: r * s, color });
  }
}

interface Column {
  header: string;
  width: number;
  align: "left" | "right" | "center";
}

/** Items-table columns per tax mode (widths sum to CONTENT_W = 515). */
function columnsFor(mode: InvoiceRow["tax_mode"]): Column[] {
  const base: Column[] = [
    { header: "#", width: 16, align: "left" },
    { header: "Description", width: 145, align: "left" },
    { header: "SAC", width: 46, align: "left" },
    { header: "Qty", width: 26, align: "center" },
    { header: "Unit value", width: 62, align: "right" },
    { header: "Taxable value", width: 70, align: "right" },
  ];
  if (mode === "CGST_SGST") {
    return [...base, { header: "CGST 9%", width: 75, align: "right" }, { header: "SGST 9%", width: 75, align: "right" }];
  }
  if (mode === "EXPORT") {
    return [...base, { header: "Zero-rated", width: 150, align: "right" }];
  }
  return [...base, { header: "IGST 18%", width: 150, align: "right" }];
}

/** A subtitle beneath the description bold line (founding pricing where it applies). */
function descriptionSubtitle(desc: string): string {
  return /founding|lifetime/i.test(desc)
    ? "Founding member pricing. Delivered electronically."
    : "Delivered electronically.";
}

/** Render a stored invoice row to a PDF. Pure — no I/O, no network. */
export async function renderInvoicePdfLib(inv: InvoiceRow): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(DEJAVU_SANS, { subset: true });
  const bold = await doc.embedFont(DEJAVU_SANS_BOLD, { subset: true });
  const page = doc.addPage([PAGE_W, PAGE_H]);
  const ctx: Ctx = { font, bold, page };

  const label = inv.docLabel ?? "Tax invoice";
  const buyerName = inv.buyer_name?.trim() || "—";
  const gstin = inv.buyer_gstin?.trim() || "Unregistered";
  const items: InvoiceLineItem[] =
    Array.isArray(inv.line_items) && inv.line_items.length
      ? inv.line_items
      : [{ description: "ReadMyReport Pro — Monthly subscription", sac: SUPPLIER.sac, amount: inv.gross_amount }];

  let y = PAGE_H - 40; // running top-of-content cursor (descends)

  // --- Header ---------------------------------------------------------------
  drawMark(page, MX, y, 26, GREEN);
  draw(ctx, brand.name, MX + 34, y - 1, { size: 16, bold: true, color: GREEN });
  draw(ctx, "A product of USD Vision AI LLP", MX + 34, y - 18, { size: 8, color: GREY });
  // Right block.
  drawRight(ctx, label, PAGE_W - MX, y, { size: 15, bold: true, color: GREEN });
  drawRight(ctx, inv.invoice_no, PAGE_W - MX, y - 18, { size: 10, bold: true, color: INK });
  drawRight(ctx, fmtDate(inv.created_at), PAGE_W - MX, y - 31, { size: 9, color: GREY });
  y -= 44;
  page.drawRectangle({ x: MX, y: y, width: CONTENT_W, height: 2, color: GREEN });
  y -= 16;

  // --- Three boxed columns --------------------------------------------------
  const gap = 12;
  const boxW = (CONTENT_W - 2 * gap) / 3;
  const colX = [MX, MX + boxW + gap, MX + 2 * (boxW + gap)];
  type BoxLine = { t: string; b?: boolean; c?: RGB; small?: boolean };
  const supplierLines: BoxLine[] = [
    { t: SUPPLIER.legalName, b: true },
    { t: `GSTIN: ${SUPPLIER.gstin}` },
    { t: `LLPIN: ${SUPPLIER.llpin}` },
    { t: `State: ${SUPPLIER.state} (${SUPPLIER.stateCode})` },
    { t: "Registered with limited liability", c: GREY, small: true },
  ];
  const billedLines: BoxLine[] = [
    { t: buyerName, b: true },
    { t: inv.buyer_email ?? "—" },
    { t: `GSTIN: ${gstin}` },
    { t: `Place of supply: ${inv.buyer_state ?? (inv.buyer_country ?? "—")}` },
  ];
  const detailLines: BoxLine[] = [
    { t: `Invoice: ${inv.invoice_no}`, b: true },
    { t: `Date: ${fmtDate(inv.created_at)}` },
    { t: `Ref: ${inv.subscription_id ?? "—"}` },
    { t: `Payment: ${inv.payment_id ?? "—"}` },
    { t: "Gateway: Razorpay" },
  ];
  const cols3 = [
    { title: "SUPPLIER", lines: supplierLines },
    { title: "BILLED TO", lines: billedLines },
    { title: "INVOICE DETAILS", lines: detailLines },
  ];
  // Box height from the tallest column (wrapping each line).
  const lineH = 11;
  const heights = cols3.map((c) => {
    let n = 0;
    for (const l of c.lines) n += wrap(l.t, font, l.small ? 7 : 8, boxW - 14).length;
    return 18 + n * lineH + 6;
  });
  const boxH = Math.max(...heights);
  const boxTop = y;
  cols3.forEach((c, ci) => {
    const bx = colX[ci];
    page.drawRectangle({ x: bx, y: boxTop - boxH, width: boxW, height: boxH, borderColor: HAIRLINE, borderWidth: 0.8, color: rgb(0.995, 0.997, 0.996) });
    draw(ctx, c.title, bx + 8, boxTop - 6, { size: 7.5, bold: true, color: GREEN });
    let ly = boxTop - 20;
    for (const l of c.lines) {
      const sz = l.small ? 7 : 8;
      for (const line of wrap(l.t, l.b ? bold : font, sz, boxW - 14)) {
        draw(ctx, line, bx + 8, ly, { size: sz, bold: l.b, color: l.c ?? (l.b ? INK : GREY) });
        ly -= lineH;
      }
    }
  });
  y = boxTop - boxH - 16;

  // --- Items table ----------------------------------------------------------
  const cols = columnsFor(inv.tax_mode);
  const pad = 4;
  const headerH = 16;
  page.drawRectangle({ x: MX, y: y - headerH, width: CONTENT_W, height: headerH, color: GREEN });
  let x = MX;
  for (const c of cols) {
    const ty = y - 4;
    if (c.align === "right") drawRight(ctx, c.header, x + c.width - pad, ty, { size: 7, bold: true, color: WHITE });
    else if (c.align === "center") draw(ctx, c.header, x + c.width / 2 - font.widthOfTextAtSize(safe(c.header), 7) / 2, ty, { size: 7, bold: true, color: WHITE });
    else draw(ctx, c.header, x + pad, ty, { size: 7, bold: true, color: WHITE });
    x += c.width;
  }
  y -= headerH;

  const single = items.length === 1;
  const descIdx = 1;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const first = i === 0;
    const unit = single ? inv.taxable_value : it.amount;
    const taxable = single ? inv.taxable_value : it.amount;
    const taxCells =
      inv.tax_mode === "CGST_SGST"
        ? [first ? money(inv.currency, inv.cgst) : "", first ? money(inv.currency, inv.sgst) : ""]
        : inv.tax_mode === "EXPORT"
          ? [money(inv.currency, 0)]
          : [first ? money(inv.currency, inv.igst) : ""];
    const values = [String(i + 1), it.description ?? "", it.sac ?? SUPPLIER.sac, "1", money(inv.currency, unit), money(inv.currency, taxable), ...taxCells];

    // Description: bold first line + grey subtitle. Row height from the description.
    const descLines = wrap(values[descIdx], bold, 8, cols[descIdx].width - 2 * pad);
    const subtitle = descriptionSubtitle(values[descIdx]);
    const subLines = wrap(subtitle, font, 6.5, cols[descIdx].width - 2 * pad);
    const rowH = descLines.length * 10 + subLines.length * 8 + 6;
    const rowTop = y;
    x = MX;
    for (let c = 0; c < cols.length; c++) {
      if (c === descIdx) {
        descLines.forEach((line, li) => draw(ctx, line, x + pad, rowTop - 3 - li * 10, { size: 8, bold: true }));
        subLines.forEach((line, li) => draw(ctx, line, x + pad, rowTop - 3 - descLines.length * 10 - li * 8, { size: 6.5, color: GREY }));
      } else {
        const ty = rowTop - 3;
        if (cols[c].align === "right") drawRight(ctx, values[c], x + cols[c].width - pad, ty, { size: 8 });
        else if (cols[c].align === "center") draw(ctx, values[c], x + cols[c].width / 2 - font.widthOfTextAtSize(safe(values[c]), 8) / 2, ty, { size: 8 });
        else draw(ctx, values[c], x + pad, ty, { size: 8 });
      }
      x += cols[c].width;
    }
    y = rowTop - rowH;
    page.drawLine({ start: { x: MX, y }, end: { x: MX + CONTENT_W, y }, thickness: 0.4, color: HAIRLINE });
  }
  y -= 14;

  // --- Amount in words (tinted box) + totals (right) ------------------------
  const totalsRight = MX + CONTENT_W;
  const totalsLeft = totalsRight - 190;
  const words = `${amountInWords(inv.gross_amount, inv.currency)}`;
  const wordsBoxW = totalsLeft - MX - 16;
  const wordsLines = wrap(words, font, 8.5, wordsBoxW - 16);
  // Totals rows.
  const totalRows: Array<[string, string, boolean]> = [["Taxable value", money(inv.currency, inv.taxable_value), false]];
  if (inv.tax_mode === "CGST_SGST") {
    totalRows.push(["CGST 9%", money(inv.currency, inv.cgst), false]);
    totalRows.push(["SGST 9%", money(inv.currency, inv.sgst), false]);
  } else if (inv.tax_mode === "IGST") {
    totalRows.push(["IGST 18%", money(inv.currency, inv.igst), false]);
  } else {
    totalRows.push(["Tax (zero-rated export)", money(inv.currency, 0), false]);
  }
  totalRows.push([`Total ${inv.currency}`, money(inv.currency, inv.gross_amount), true]);

  const totalsH = totalRows.length * 15 + 8;
  const wordsBoxH = Math.max(38, wordsLines.length * 11 + 22, totalsH);
  const blockTop = y;
  // Words box.
  page.drawRectangle({ x: MX, y: blockTop - wordsBoxH, width: wordsBoxW, height: wordsBoxH, color: GREEN_TINT, borderColor: GREEN, borderWidth: 0.6 });
  draw(ctx, "AMOUNT IN WORDS", MX + 8, blockTop - 6, { size: 7, bold: true, color: GREEN });
  let wy = blockTop - 20;
  for (const line of wordsLines) {
    draw(ctx, line, MX + 8, wy, { size: 8.5, color: INK });
    wy -= 11;
  }
  // Totals stacked right.
  let ty = blockTop - 4;
  for (const [lbl, val, isTotal] of totalRows) {
    if (isTotal) {
      page.drawLine({ start: { x: totalsLeft, y: ty + 3 }, end: { x: totalsRight, y: ty + 3 }, thickness: 1, color: GREEN });
      ty -= 4;
    }
    draw(ctx, lbl, totalsLeft, ty, { size: isTotal ? 10 : 8.5, bold: isTotal, color: isTotal ? GREEN : GREY });
    drawRight(ctx, val, totalsRight, ty, { size: isTotal ? 10 : 8.5, bold: isTotal, color: INK });
    ty -= 15;
  }
  y = blockTop - wordsBoxH - 16;

  // --- Declarations ---------------------------------------------------------
  draw(ctx, "Tax payable on reverse charge basis: No. Prices inclusive of GST.", MX, y, { size: 8, color: GREY });
  y -= 12;
  const placeOfSupply = inv.buyer_state ? `${inv.buyer_state} (${inv.buyer_state_code ?? "-"})` : (inv.buyer_country ?? "-");
  draw(ctx, `Place of supply: ${placeOfSupply}`, MX, y, { size: 8, color: GREY });
  y -= 14;
  if (inv.tax_mode === "EXPORT") {
    for (const line of wrap(
      `Export of service — zero-rated supply under Letter of Undertaking (LUT) without payment of IGST, per the second proviso to Section 16(3) of the IGST Act, 2017. LUT ARN ${SUPPLIER.lutArn}, dated ${SUPPLIER.lutDate}, FY ${SUPPLIER.lutFy}. Exchange rate used: 1 USD = ₹${inv.fx_rate ?? "-"}${inv.fx_is_fallback ? " (fallback rate)" : ""}.`,
      font, 8, CONTENT_W,
    )) {
      draw(ctx, line, MX, y, { size: 8, color: GREY });
      y -= 11;
    }
    y -= 4;
  }

  // --- Signature block ------------------------------------------------------
  y -= 6;
  drawRight(ctx, `For ${SUPPLIER.legalName}`, PAGE_W - MX, y, { size: 9, bold: true, color: INK });
  y -= 13;
  drawRight(ctx, "Issued electronically · no signature required", PAGE_W - MX, y, { size: 8, color: GREY });
  y -= 20;

  // --- Footer ---------------------------------------------------------------
  page.drawLine({ start: { x: MX, y }, end: { x: MX + CONTENT_W, y }, thickness: 0.5, color: HAIRLINE });
  y -= 4;
  for (const line of wrap(REGISTERED_OFFICE, font, 7.5, CONTENT_W)) {
    draw(ctx, line, MX, y, { size: 7.5, color: GREY });
    y -= 10;
  }
  draw(
    ctx,
    `LLPIN ${SUPPLIER.llpin} · GSTIN ${SUPPLIER.gstin} · readmyreport.com · ${inv.invoice_no}`,
    MX,
    y,
    { size: 7.5, color: GREY },
  );

  return doc.save();
}
