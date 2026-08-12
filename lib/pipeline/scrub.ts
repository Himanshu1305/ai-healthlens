/**
 * lib/pipeline/scrub.ts — narrative scrubber for future free-text report types
 * (ECG impressions, radiology narratives). Removes PII classes and optionally
 * strips configurable header/footer zones (letterheads / footers).
 *
 * This is a REDACTOR (defense in depth for narrative text). The structured
 * numeric path uses the stricter allowlist constructor in pii-strip.ts.
 *
 * Pure: no I/O. `scrubNarrative(text)` → { clean, removedCount }.
 */

const REDACT = "[redacted]";

export interface ScrubOptions {
  /** Drop the first N lines (letterhead zone). */
  headerLines?: number;
  /** Drop the last N lines (footer zone). */
  footerLines?: number;
}

export interface ScrubResult {
  clean: string;
  removedCount: number;
}

// Ordered most-specific → least-specific so long tokens aren't half-eaten.
const PATTERNS: RegExp[] = [
  // Emails
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi,
  // URLs
  /\b(?:https?:\/\/|www\.)[^\s]+/gi,
  // Aadhaar-like: 12 digits, optionally grouped 4-4-4
  /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
  // PAN-like: AAAAA9999A
  /\b[A-Z]{5}\d{4}[A-Z]\b/g,
  // Phones: +country and/or Indian 10-digit (6-9 lead), common separators
  /(?:\+?\d{1,3}[\s-]?)?(?:\(\d{2,4}\)[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g,
  /\+\d{1,3}[\s-]?\d{6,12}\b/g,
  // Dates of birth: dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd, dd.mm.yyyy
  /\b(?:\d{1,2}[/.\-]\d{1,2}[/.\-]\d{2,4}|\d{4}[/.\-]\d{1,2}[/.\-]\d{1,2})\b/g,
  // Honorific + Name (Latin and/or Devanagari), up to 3 name words
  /\b(?:Dr|Mr|Mrs|Ms|Miss|Shri|Smt|Prof)\.?(?:\s+(?:[A-Z][a-zA-Z]+|[ऀ-ॿ]+)){1,3}/g,
];

// Address-like lines: PIN codes or address keywords.
const ADDRESS_LINE =
  /^.*(?:\b\d{6}\b|\bpin\b|\bpincode\b|\broad\b|\bstreet\b|\bnagar\b|\bcolony\b|\bsector\b|\bapt\b|\bapartment\b|\bfloor\b|\bblock\b).*$/gim;

function stripZones(text: string, opts: ScrubOptions): { text: string; removed: number } {
  if (!opts.headerLines && !opts.footerLines) return { text, removed: 0 };
  const lines = text.split("\n");
  const header = Math.max(0, opts.headerLines ?? 0);
  const footer = Math.max(0, opts.footerLines ?? 0);
  const start = Math.min(header, lines.length);
  const end = Math.max(start, lines.length - footer);
  const removed = start + (lines.length - end);
  return { text: lines.slice(start, end).join("\n"), removed };
}

export function scrubNarrative(
  text: string,
  opts: ScrubOptions = {},
): ScrubResult {
  if (!text) return { clean: "", removedCount: 0 };

  let removedCount = 0;

  // 1) Strip header/footer zones first (letterheads/footers).
  const zoned = stripZones(text, opts);
  let clean = zoned.text;
  removedCount += zoned.removed;

  // 2) Remove address-like lines.
  clean = clean.replace(ADDRESS_LINE, () => {
    removedCount += 1;
    return REDACT;
  });

  // 3) Apply PII patterns in order.
  for (const pattern of PATTERNS) {
    clean = clean.replace(pattern, () => {
      removedCount += 1;
      return REDACT;
    });
  }

  return { clean, removedCount };
}
