/**
 * lib/manual/number.ts — limits + strict number parsing shared by the
 * /enter-results form (browser) and its API route.
 */
export const MANUAL_MAX_ROWS = 60;
export const MANUAL_MAX_NAME = 120;
export const MANUAL_MAX_UNIT = 32;
export const MANUAL_MAX_BODY_BYTES = 32 * 1024;

const PLAIN = /^-?(\d+(\.\d+)?|\.\d+)$/;
// Thousands separators in western (150,000) or Indian (1,50,000) grouping only.
const GROUPED = /^-?(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})*,\d{3})(\.\d+)?$/;
// 29 Dec 2026 — a decimal comma ("5,6", "0,85"), as Spanish and Portuguese readers
// type it: one comma with ONE or TWO digits after it can never be a thousands
// separator, so it is read as a decimal point. "1,200" (three digits) stays 1200.
const DECIMAL_COMMA = /^-?\d+,\d{1,2}$/;

/** A plain number, or null for anything else (never guesses). */
export function parseStrictNumber(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) && Math.abs(raw) <= 1e12 ? raw : null;
  const s = (raw ?? "").trim();
  if (!s || s.length > 20) return null;
  if (DECIMAL_COMMA.test(s)) {
    const d = Number(s.replace(",", "."));
    return Number.isFinite(d) && Math.abs(d) <= 1e12 ? d : null;
  }
  if (!PLAIN.test(s) && !GROUPED.test(s)) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && Math.abs(n) <= 1e12 ? n : null;
}
