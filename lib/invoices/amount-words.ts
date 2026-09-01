/**
 * lib/invoices/amount-words.ts — Indian-system number formatting for the invoice
 * (pure, testable). The amount-in-words line on a GST invoice must read in the
 * Indian numbering system (lakh / crore), e.g. "Indian Rupees One Hundred Ninety
 * Nine Only", and amounts group as ₹1,00,000.00 (not 100,000.00).
 */

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const o = n % 10;
  return o ? `${t} ${ONES[o]}` : t;
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const head = h ? `${ONES[h]} Hundred` : "";
  if (!rest) return head;
  return head ? `${head} ${twoDigits(rest)}` : twoDigits(rest);
}

/** A non-negative integer to English words in the Indian system (crore/lakh). */
export function integerToIndianWords(n: number): string {
  if (!Number.isFinite(n) || n < 0) return "Zero";
  n = Math.floor(n);
  if (n === 0) return "Zero";
  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;
  const lakh = Math.floor(n / 100_000);
  n %= 100_000;
  const thousand = Math.floor(n / 1000);
  const hundred = n % 1000;
  const parts: string[] = [];
  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(threeDigits(hundred));
  return parts.join(" ").trim() || "Zero";
}

/**
 * The full amount-in-words line for the invoice. INR uses Rupees/Paise, USD uses
 * Dollars/Cents. Fractional part rounded to 2 places.
 */
export function amountInWords(amount: number, currency: "INR" | "USD"): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const whole = Math.floor(safe + 1e-9);
  const frac = Math.round((safe - whole) * 100);
  const unit = currency === "INR" ? "Indian Rupees" : "US Dollars";
  const sub = currency === "INR" ? "Paise" : "Cents";
  const wholeWords = integerToIndianWords(whole);
  if (frac > 0) {
    return `${unit} ${wholeWords} and ${twoDigits(frac)} ${sub} Only`;
  }
  return `${unit} ${wholeWords} Only`;
}

/** Group an integer string in the Indian system: 100000 → "1,00,000". */
function groupIndian(intStr: string): string {
  if (intStr.length <= 3) return intStr;
  const last3 = intStr.slice(-3);
  let rest = intStr.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return `${parts.join(",")},${last3}`;
}

/** Format a number with Indian digit grouping and two decimals: 100000 → "1,00,000.00". */
export function formatIndianAmount(n: number): string {
  const v = Number.isFinite(n) ? n : 0;
  const neg = v < 0;
  const abs = Math.abs(v);
  const [intPart, decPart] = abs.toFixed(2).split(".");
  return `${neg ? "-" : ""}${groupIndian(intPart)}.${decPart}`;
}
