/**
 * lib/invoices/gst.ts — GST tax-mode selection + back-calculation.
 *
 * All prices are GST-INCLUSIVE (the displayed price is what the customer pays),
 * so tax is BACK-CALCULATED from the inclusive gross. The invoice must foot
 * exactly — SGST is the "plug" so that taxable + CGST + SGST + IGST == gross to
 * the paise. This mirrors the DB CHECK constraint `invoices_foots`.
 *
 * Tax-mode selection (place of supply — Telangana '36' is the supplier's state):
 *   - buyer state code '36'          → CGST_SGST (CGST 9% + SGST 9%)
 *   - any other Indian state code    → IGST 18%
 *   - USD payment, no Indian state   → EXPORT (zero-rated under LUT; fx required)
 *   - INR payment, no state          → IGST (an INR charge is never EXPORT)
 */

export type TaxMode = "CGST_SGST" | "IGST" | "EXPORT";

/** The supplier's own state code (Telangana). */
export const SUPPLIER_STATE_CODE = "36";

export interface GstBreakdown {
  taxMode: TaxMode;
  gross: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

/** Round to 2 decimals, half-up, guarding against binary-float drift. */
export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Choose the tax mode from the payment currency and the declared place of supply.
 * `stateCode` is the GST state code the buyer declared (India only), or null.
 */
export function selectTaxMode(input: {
  currency: "INR" | "USD";
  stateCode: string | null | undefined;
}): TaxMode {
  const state = input.stateCode?.trim() || null;
  if (state) {
    return state === SUPPLIER_STATE_CODE ? "CGST_SGST" : "IGST";
  }
  // No Indian state declared.
  return input.currency === "USD" ? "EXPORT" : "IGST";
}

/**
 * Back-calculate the GST breakdown from a GST-inclusive gross. For EXPORT the
 * taxable value equals the gross, all taxes are zero, and an `fxRate` is
 * mandatory (asserted). SGST is the plug so the invoice foots exactly.
 */
export function computeGst(
  gross: number,
  taxMode: TaxMode,
  opts: { fxRate?: number | null } = {},
): GstBreakdown {
  const g = round2(gross);

  if (taxMode === "EXPORT") {
    if (opts.fxRate == null) {
      throw new Error("EXPORT invoice requires an fx_rate");
    }
    return { taxMode, gross: g, taxable: g, cgst: 0, sgst: 0, igst: 0, totalTax: 0 };
  }

  const taxable = round2(g / 1.18);
  const totalTax = round2(g - taxable);

  if (taxMode === "CGST_SGST") {
    const cgst = round2(taxable * 0.09);
    const sgst = round2(totalTax - cgst); // the plug — makes the invoice foot
    return { taxMode, gross: g, taxable, cgst, sgst, igst: 0, totalTax };
  }

  // IGST 18%
  return { taxMode, gross: g, taxable, cgst: 0, sgst: 0, igst: totalTax, totalTax };
}

/** The invoice series for a tax mode. EXPORT uses the export series. */
export function seriesFor(taxMode: TaxMode): "RMR/26-27" | "RMR/EXP/26-27" {
  return taxMode === "EXPORT" ? "RMR/EXP/26-27" : "RMR/26-27";
}
