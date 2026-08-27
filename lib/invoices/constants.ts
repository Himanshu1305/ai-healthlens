/**
 * lib/invoices/constants.ts — USD VISION AI LLP invoice constants (exact — do
 * not paraphrase). Used by the invoice + credit-note templates.
 */
export const SUPPLIER = {
  legalName: "USD VISION AI LLP",
  gstin: "36AAJFU0315K1Z5",
  llpin: "ACR-6615",
  pan: "AAJFU0315K",
  sac: "998439",
  state: "Telangana",
  stateCode: "36",
  pin: "500046",
  lutArn: "AD360726011878N",
  lutDate: "27/07/2026",
  lutFy: "2026–27",
  bankName: "Kotak Mahindra Bank",
  ifsc: "KKBK0007514",
  accountNo: "8052285321",
  accountType: "Current",
  upi: "9849993171@kotak",
} as const;

/** Invoice series (new for this product). */
export const SERIES = {
  domestic: "RMR/26-27",
  export: "RMR/EXP/26-27",
  creditNote: "RMR/CN/26-27",
} as const;

/** Brand palette used in the printed document. */
export const INVOICE_COLORS = {
  navy: "#152d4a",
  gold: "#c9a961",
} as const;
