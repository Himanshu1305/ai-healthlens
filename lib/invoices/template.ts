/**
 * lib/invoices/template.ts — the GST tax-invoice HTML, ONE template branching on
 * tax_mode. It renders ONLY values already stored on the invoice row — it NEVER
 * re-computes tax at render time (asserted in tests). System fonts only (Browser
 * Rendering has no webfonts).
 *
 * Layout: navy header band with "TAX INVOICE" in gold; Supplier + Billed To as
 * two columns; an items table with SAC + taxable value + the tax columns for the
 * mode; a totals block; bank details; declarations; a company-address footer.
 */
import { SUPPLIER, INVOICE_COLORS } from "@/lib/invoices/constants";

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
}

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string,
  );
}

function money(currency: string, n: number): string {
  const sym = currency === "INR" ? "₹" : "$";
  return `${sym}${Number(n).toFixed(2)}`;
}

function fmtDate(iso: string): string {
  // dd/mm/yyyy, no locale dependency.
  const d = iso.slice(0, 10).split("-");
  return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : iso;
}

/** Build the invoice HTML from a stored invoice row. Never recomputes tax. */
export function buildInvoiceHtml(inv: InvoiceRow): string {
  const isExport = inv.tax_mode === "EXPORT";
  const isSplit = inv.tax_mode === "CGST_SGST";
  const label = inv.docLabel ?? "TAX INVOICE";
  const buyerName = inv.buyer_name?.trim() || "Customer";
  const gstin = inv.buyer_gstin?.trim() || "Unregistered";

  const items = Array.isArray(inv.line_items) ? inv.line_items : [];

  // Tax column headers per mode.
  const taxHeaders = isExport
    ? `<th style="${TH}">Rate</th><th style="${TH}">Zero-rated</th>`
    : isSplit
      ? `<th style="${TH}">CGST 9%</th><th style="${TH}">SGST 9%</th>`
      : `<th style="${TH}">IGST 18%</th>`;

  const rows = items
    .map((it, i) => {
      // The whole tax sits on the invoice; show it on the first row only.
      const taxCells = isExport
        ? `<td style="${TD}">0%</td><td style="${TD_R}">${money(inv.currency, 0)}</td>`
        : isSplit
          ? `<td style="${TD_R}">${i === 0 ? money(inv.currency, inv.cgst) : ""}</td><td style="${TD_R}">${i === 0 ? money(inv.currency, inv.sgst) : ""}</td>`
          : `<td style="${TD_R}">${i === 0 ? money(inv.currency, inv.igst) : ""}</td>`;
      return `<tr>
        <td style="${TD}">${i + 1}</td>
        <td style="${TD}">${esc(it.description)}</td>
        <td style="${TD}">${esc(it.sac ?? SUPPLIER.sac)}</td>
        <td style="${TD_R}">${money(inv.currency, it.amount)}</td>
        ${taxCells}
        <td style="${TD_R}">${i === 0 ? money(inv.currency, inv.gross_amount) : ""}</td>
      </tr>`;
    })
    .join("");

  const totalsRows = isExport
    ? `<tr><td style="${LBL}">Taxable value</td><td style="${VAL}">${money(inv.currency, inv.taxable_value)}</td></tr>
       <tr><td style="${LBL}">Tax (zero-rated export)</td><td style="${VAL}">${money(inv.currency, 0)}</td></tr>`
    : isSplit
      ? `<tr><td style="${LBL}">Taxable value</td><td style="${VAL}">${money(inv.currency, inv.taxable_value)}</td></tr>
         <tr><td style="${LBL}">CGST 9%</td><td style="${VAL}">${money(inv.currency, inv.cgst)}</td></tr>
         <tr><td style="${LBL}">SGST 9%</td><td style="${VAL}">${money(inv.currency, inv.sgst)}</td></tr>`
      : `<tr><td style="${LBL}">Taxable value</td><td style="${VAL}">${money(inv.currency, inv.taxable_value)}</td></tr>
         <tr><td style="${LBL}">IGST 18%</td><td style="${VAL}">${money(inv.currency, inv.igst)}</td></tr>`;

  const exportBlock = isExport
    ? `<div style="margin:14px 0;padding:10px 12px;border:1px solid ${INVOICE_COLORS.gold};background:#fbf7ee;font-size:12px;">
        <strong>Export of service — zero-rated supply.</strong> Supply meant for export under
        Letter of Undertaking (LUT) without payment of IGST, per the second proviso to
        Section 16(3) of the IGST Act, 2017. LUT ARN ${SUPPLIER.lutArn}, dated ${SUPPLIER.lutDate},
        FY ${SUPPLIER.lutFy}.
        <div style="margin-top:6px;">Exchange rate used: 1 USD = ₹${inv.fx_rate ?? "—"} ${
          inv.fx_is_fallback
            ? '<span style="color:#8a6d1f;">(fallback rate — a live rate was not available at issue; provided for reference)</span>'
            : "(rate at time of issue)"
        }</div>
      </div>`
    : `<div style="margin:14px 0;font-size:12px;color:#333;">
        Tax payable on reverse charge basis: No. Prices inclusive of GST.
      </div>`;

  return `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1c2b3a; margin: 0; padding: 0; font-size: 13px; }
  .wrap { max-width: 820px; margin: 0 auto; padding: 0 0 24px; }
  table { border-collapse: collapse; width: 100%; }
  thead { display: table-header-group; }
  h1 { margin: 0; }
</style></head>
<body>
  <div class="wrap">
    <div style="background:${INVOICE_COLORS.navy};color:#fff;padding:18px 24px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:20px;font-weight:700;">${esc(SUPPLIER.legalName)}</div>
        <div style="font-size:12px;color:#c9d4e2;">GSTIN ${SUPPLIER.gstin} · LLPIN ${SUPPLIER.llpin} · PAN ${SUPPLIER.pan}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:22px;font-weight:700;color:${INVOICE_COLORS.gold};letter-spacing:1px;">${esc(label)}</div>
        <div style="font-size:13px;">${esc(inv.invoice_no)}</div>
        <div style="font-size:12px;color:#c9d4e2;">${fmtDate(inv.created_at)}</div>
      </div>
    </div>

    <div style="display:flex;gap:24px;padding:20px 24px 8px;">
      <div style="flex:1;">
        <div style="font-weight:700;color:${INVOICE_COLORS.navy};margin-bottom:4px;">Supplier</div>
        <div>${esc(SUPPLIER.legalName)}</div>
        <div>${SUPPLIER.state} (${SUPPLIER.stateCode}), India — ${SUPPLIER.pin}</div>
        <div>GSTIN: ${SUPPLIER.gstin}</div>
        <div>SAC: ${SUPPLIER.sac}</div>
      </div>
      <div style="flex:1;">
        <div style="font-weight:700;color:${INVOICE_COLORS.navy};margin-bottom:4px;">Billed To</div>
        <div>${esc(buyerName)}</div>
        <div>${esc(inv.buyer_state ? `${inv.buyer_state}, ` : "")}${esc(inv.buyer_country ?? "")}</div>
        <div>GSTIN: ${esc(gstin)}</div>
      </div>
    </div>

    <div style="padding:8px 24px;">
      <table>
        <thead>
          <tr style="background:#f2f4f7;">
            <th style="${TH}">#</th>
            <th style="${TH}">Description</th>
            <th style="${TH}">SAC</th>
            <th style="${TH}">Taxable value</th>
            ${taxHeaders}
            <th style="${TH}">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <div style="display:flex;justify-content:flex-end;padding:4px 24px;">
      <table style="width:auto;min-width:260px;">
        ${totalsRows}
        <tr><td style="${LBL};font-weight:700;border-top:2px solid ${INVOICE_COLORS.navy};">Total ${isExport ? "(export, zero-rated)" : "(inclusive of GST)"}</td>
            <td style="${VAL};font-weight:700;border-top:2px solid ${INVOICE_COLORS.navy};">${money(inv.currency, inv.gross_amount)}</td></tr>
      </table>
    </div>

    <div style="padding:0 24px;">${exportBlock}</div>

    <div style="display:flex;gap:24px;padding:8px 24px;font-size:12px;">
      <div style="flex:1;">
        <div style="font-weight:700;color:${INVOICE_COLORS.navy};margin-bottom:4px;">Bank details</div>
        <div>${SUPPLIER.bankName}</div>
        <div>A/C ${SUPPLIER.accountNo} (${SUPPLIER.accountType})</div>
        <div>IFSC ${SUPPLIER.ifsc}</div>
        <div>UPI ${SUPPLIER.upi}</div>
      </div>
      <div style="flex:1;">
        <div style="font-weight:700;color:${INVOICE_COLORS.navy};margin-bottom:4px;">Declaration</div>
        <div>We declare that this ${esc(label.toLowerCase())} shows the actual price of the
        services described and that all particulars are true and correct.</div>
      </div>
    </div>

    <div style="border-top:1px solid #e7e0d6;margin:16px 24px 0;padding-top:8px;font-size:11px;color:#5b6673;">
      ${esc(SUPPLIER.legalName)} · ${SUPPLIER.state} (${SUPPLIER.stateCode}), India — ${SUPPLIER.pin} · GSTIN ${SUPPLIER.gstin}
    </div>
  </div>
</body></html>`;
}

// Shared inline cell styles (system fonts, print-safe).
const TH = "text-align:left;padding:6px 8px;border:1px solid #d5dbe2;font-size:12px;color:#152d4a;";
const TD = "text-align:left;padding:6px 8px;border:1px solid #e2e6eb;font-size:12px;";
const TD_R = "text-align:right;padding:6px 8px;border:1px solid #e2e6eb;font-size:12px;";
const LBL = "text-align:left;padding:4px 8px;font-size:12px;";
const VAL = "text-align:right;padding:4px 8px;font-size:12px;";
