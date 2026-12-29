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
// "5,6" (a decimal comma) is rejected rather than read as 56.
const GROUPED = /^-?(\d{1,3}(,\d{3})+|\d{1,2}(,\d{2})*,\d{3})(\.\d+)?$/;

/** A plain number, or null for anything else (never guesses). */
export function parseStrictNumber(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) && Math.abs(raw) <= 1e12 ? raw : null;
  const s = (raw ?? "").trim();
  if (!s || s.length > 20) return null;
  if (!PLAIN.test(s) && !GROUPED.test(s)) return null;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && Math.abs(n) <= 1e12 ? n : null;
}
