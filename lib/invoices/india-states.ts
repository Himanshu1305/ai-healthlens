/**
 * lib/invoices/india-states.ts — GST state codes for the place-of-supply
 * declaration and the tax invoice. The code is what selects the tax mode
 * (Telangana '36' = the supplier's own state → CGST+SGST; any other → IGST).
 */

export interface IndiaState {
  code: string; // GST state code (2-digit)
  name: string;
}

/** GST state codes (the canonical NIC/GST list). */
export const INDIA_STATES: IndiaState[] = [
  { code: "01", name: "Jammu & Kashmir" },
  { code: "02", name: "Himachal Pradesh" },
  { code: "03", name: "Punjab" },
  { code: "04", name: "Chandigarh" },
  { code: "05", name: "Uttarakhand" },
  { code: "06", name: "Haryana" },
  { code: "07", name: "Delhi" },
  { code: "08", name: "Rajasthan" },
  { code: "09", name: "Uttar Pradesh" },
  { code: "10", name: "Bihar" },
  { code: "11", name: "Sikkim" },
  { code: "12", name: "Arunachal Pradesh" },
  { code: "13", name: "Nagaland" },
  { code: "14", name: "Manipur" },
  { code: "15", name: "Mizoram" },
  { code: "16", name: "Tripura" },
  { code: "17", name: "Meghalaya" },
  { code: "18", name: "Assam" },
  { code: "19", name: "West Bengal" },
  { code: "20", name: "Jharkhand" },
  { code: "21", name: "Odisha" },
  { code: "22", name: "Chhattisgarh" },
  { code: "23", name: "Madhya Pradesh" },
  { code: "24", name: "Gujarat" },
  { code: "26", name: "Dadra & Nagar Haveli and Daman & Diu" },
  { code: "27", name: "Maharashtra" },
  { code: "28", name: "Andhra Pradesh (Old)" },
  { code: "29", name: "Karnataka" },
  { code: "30", name: "Goa" },
  { code: "31", name: "Lakshadweep" },
  { code: "32", name: "Kerala" },
  { code: "33", name: "Tamil Nadu" },
  { code: "34", name: "Puducherry" },
  { code: "35", name: "Andaman & Nicobar Islands" },
  { code: "36", name: "Telangana" },
  { code: "37", name: "Andhra Pradesh" },
  { code: "38", name: "Ladakh" },
  { code: "97", name: "Other Territory" },
];

const BY_CODE = new Map(INDIA_STATES.map((s) => [s.code, s]));

/** The state name for a GST code, or null if unknown. */
export function stateNameForCode(code: string | null | undefined): string | null {
  if (!code) return null;
  return BY_CODE.get(code.trim())?.name ?? null;
}

/** Is this a valid GST state code? */
export function isValidStateCode(code: string | null | undefined): boolean {
  return !!code && BY_CODE.has(code.trim());
}
