/**
 * supabase/functions/_shared/report-meta.ts — extract the report DATE and the
 * LAB NAME from raw report text, IN CODE (never by AI).
 *
 * Pure: no I/O, no clock, no network. Deno + Node compatible (no imports).
 *
 * Design rules:
 *  - extractReportDate prefers the DRAWN/COLLECTED date over the REPORTED date.
 *    Returns null when no date is found — it NEVER guesses and NEVER defaults to
 *    today.
 *  - extractLabName matches a known-labs list plus a generic "…Diagnostics /
 *    Laboratory / Labs / Pathology" heuristic near the top of the document.
 *    Returns null when unsure — it must NEVER return a patient's name.
 */

// --- Date extraction ---------------------------------------------------------

const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

// Labels that mark the sample DRAWN/COLLECTED date (preferred).
const DRAWN_LABELS = [
  "sample drawn",
  "sample collected",
  "collection date",
  "collected on",
  "sample accepted",
  "specimen collected",
  "drawn on",
  "collected",
];
// Labels that mark the REPORTED date (used only if no drawn date exists).
const REPORTED_LABELS = [
  "reported on",
  "report date",
  "reported date",
  "released on",
  "date",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isValidYmd(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  if (y < 1900 || y > 2100) return false;
  return true;
}

function normalizeYear(y: number): number {
  // Two-digit year → 2000-range (lab reports are contemporary).
  if (y < 100) return 2000 + y;
  return y;
}

/**
 * Parse a single date token into ISO (YYYY-MM-DD), or null. Handles
 * `10-Oct-24`, `10-Oct-2024`, `10/10/2024`, `10-10-2024`, `2024-10-10`.
 */
export function parseDateToken(token: string): string | null {
  const s = token.trim();

  // ISO: 2024-10-10 (or with / )
  let m = s.match(/\b(\d{4})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  // Month-name: 10-Oct-24 / 10 Oct 2024 / 10-October-2024
  m = s.match(/\b(\d{1,2})[-\s/]([A-Za-z]{3,9})[-\s/](\d{2,4})\b/);
  if (m) {
    const d = Number(m[1]);
    const mo = MONTHS[m[2].slice(0, 4).toLowerCase()] ?? MONTHS[m[2].slice(0, 3).toLowerCase()];
    const y = normalizeYear(Number(m[3]));
    if (mo && isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  // Numeric d-m-y: 10/10/2024, 10-10-24, 10.10.2024 (day-first — Indian convention)
  m = s.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    const y = normalizeYear(Number(m[3]));
    if (isValidYmd(y, mo, d)) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }

  return null;
}

/** Find the first parseable date on/after a label within the text. */
function dateAfterLabel(text: string, label: string): string | null {
  const lower = text.toLowerCase();
  let from = 0;
  for (;;) {
    const idx = lower.indexOf(label, from);
    if (idx < 0) return null;
    // Look at the ~40 chars after the label for a date token.
    const window = text.slice(idx + label.length, idx + label.length + 40);
    const iso = parseDateToken(window);
    if (iso) return iso;
    from = idx + label.length;
  }
}

/**
 * Extract the report date as ISO (YYYY-MM-DD). Prefers a drawn/collected date
 * over a reported date. Returns null when no date is found — never guesses.
 */
export function extractReportDate(rawText: string): string | null {
  if (!rawText) return null;

  for (const label of DRAWN_LABELS) {
    const iso = dateAfterLabel(rawText, label);
    if (iso) return iso;
  }
  for (const label of REPORTED_LABELS) {
    const iso = dateAfterLabel(rawText, label);
    if (iso) return iso;
  }
  return null;
}

// --- Lab name extraction -----------------------------------------------------

// Known Indian lab chains (canonical display forms). Matched case-insensitively.
const KNOWN_LABS: string[] = [
  "MedPlus",
  "SRL",
  "Thyrocare",
  "Metropolis",
  "Dr Lal PathLabs",
  "Apollo",
  "Redcliffe",
  "Agilus",
  "Vijaya",
  "Lucid",
  "Tata 1mg",
];

// Generic lab keywords for the top-of-page heuristic.
const LAB_KEYWORDS = /(diagnostics?|laborator(?:y|ies)|labs?|pathology)/i;

/**
 * Extract the laboratory business name. Tries the known-labs list first, then a
 * generic heuristic over the first lines of the report. Returns null when unsure
 * — it must never return a patient's name.
 */
export function extractLabName(rawText: string): string | null {
  if (!rawText) return null;

  // 1. Known labs — longest name first so "Dr Lal PathLabs" beats "Apollo".
  const byLength = [...KNOWN_LABS].sort((a, b) => b.length - a.length);
  const lower = rawText.toLowerCase();
  for (const lab of byLength) {
    // Word-ish boundary match to avoid matching inside another word.
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(lab.toLowerCase())}(?:$|[^a-z0-9])`);
    if (re.test(lower)) return lab;
  }

  // 2. Generic heuristic: a line near the top containing a lab keyword.
  const lines = rawText.split(/\r?\n/).slice(0, 8);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.length > 60) continue;
    if (!LAB_KEYWORDS.test(line)) continue;
    // A real lab-name line is short and title-ish; reject obvious non-names.
    if (/patient|name\s*:|age|sex|dob|reg\.?\s*no|uhid/i.test(line)) continue;
    // Trim a trailing tagline / address after a comma, pipe or dash separator
    // ("SUNRISE DIAGNOSTICS — Comprehensive Health Panel" → "SUNRISE DIAGNOSTICS").
    const cleaned = line
      .split(/\s[—–-]\s|[|,]/)[0]
      .replace(/\s{2,}/g, " ")
      .trim();
    if (cleaned.length >= 3 && LAB_KEYWORDS.test(cleaned)) {
      return titleCaseIfShouty(cleaned);
    }
  }

  return null;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// --- Patient name extraction -------------------------------------------------
//
// Extract the patient's NAME from PDF report text, IN CODE (never by AI), so a
// person managing reports for family members can tell whose report is whose.
// The name is PERSONAL DATA — it is encrypted before storage and NEVER sent to
// the AI. This function is deliberately CONSERVATIVE: a wrong name is worse than
// no name (T5), so it returns null whenever it is unsure, and it never returns a
// lab name or a doctor's name.

// Tokens that mark the END of a name value on a positionally-reconstructed line
// ("Patient Name : Kamlesh Dixit  Age/Sex : 45 Y / M" → cut at "age").
const NAME_STOP =
  /\b(age|sex|gender|dob|d\.o\.b|date|ref(?:erence|erring|\.)?|reg|uhid|mrn|mr\.?\s*no|id\b|lab\b|sample|collected|reported|received|phone|mobile|contact|e-?mail|address|year|yrs|male|female|visit|bill|barcode|patient)\b/i;

// Honorifics / relationship prefixes stripped from the front of a name value.
const HONORIFIC =
  /^\s*(mr|mrs|ms|miss|mast(?:er)?|dr|smt|shri|sri|kum|baby of|b\/o|w\/o|s\/o|d\/o|c\/o)\.?\s+/i;

// A plausible human name: letters (incl. accented + Devanagari), spaces, dots,
// hyphens, apostrophes — NO digits — 1–5 words, 2–48 chars.
const NAME_SHAPE =
  /^[A-Za-zÀ-ɏऀ-ॿ][A-Za-z.'\-À-ɏऀ-ॿ\s]{1,47}$/;

function cleanName(rawValue: string): string | null {
  let s = (rawValue ?? "").replace(/^[\s:\-–—|]+/, "").trim();
  // Cut at the first stop token (the next labelled field on the same line).
  const stop = NAME_STOP.exec(s);
  if (stop && stop.index > 0) s = s.slice(0, stop.index).trim();
  else if (stop && stop.index === 0) return null; // value starts with a label word
  // Strip leading honorifics / relationship prefixes (possibly stacked).
  for (let i = 0; i < 3; i++) {
    const before = s;
    s = s.replace(HONORIFIC, "").trim();
    if (s === before) break;
  }
  s = s.replace(/[\s.]+$/, "").replace(/\s{2,}/g, " ").trim();
  if (s.length < 2 || s.length > 48) return null;
  if (!NAME_SHAPE.test(s)) return null;
  const words = s.split(/\s+/);
  if (words.length > 5) return null;
  // Never return a lab name.
  if (LAB_KEYWORDS.test(s)) return null;
  if (KNOWN_LABS.some((l) => s.toLowerCase() === l.toLowerCase())) return null;
  return titleCaseIfShouty(s);
}

/** Return the substring of `line` after the FIRST match of `label`, or null. */
function valueAfterLabel(line: string, label: RegExp): string | null {
  const m = label.exec(line);
  if (!m) return null;
  return line.slice(m.index + m[0].length);
}

// Explicit patient-name labels (high confidence).
const PATIENT_LABEL = /patient(?:'s|s)?\s*name|name\s*of\s*(?:the\s*)?patient|\bpt\.?\s*name\b/i;
// A bare "Name" label — only trusted when the line is clearly NOT a doctor/lab line.
const BARE_NAME_LABEL = /\bname\b/i;
const NON_PATIENT_LINE =
  /doctor|referring|ref\.?\s*by|consultant|physician|husband|father|guardian|spouse|lab\b|laborator|diagnostic|pathology/i;

/**
 * Extract the patient's name from report text. Prefers an explicit
 * "Patient Name" label; falls back to a bare "Name:" label only on a line that is
 * clearly not a doctor/lab line and near the top of the report. Returns null when
 * unsure — it must NEVER return a lab name or a doctor's name.
 */
export function extractPatientName(rawText: string): string | null {
  if (!rawText) return null;
  const lines = rawText.split(/\r?\n/);

  // Pass 1: explicit patient-name labels, anywhere in the document.
  for (const line of lines) {
    const value = valueAfterLabel(line, PATIENT_LABEL);
    if (value !== null) {
      const name = cleanName(value);
      if (name) return name;
    }
  }

  // Pass 2: a bare "Name:" label near the top, guarded against doctor/lab lines.
  for (const line of lines.slice(0, 15)) {
    if (NON_PATIENT_LINE.test(line)) continue;
    const value = valueAfterLabel(line, BARE_NAME_LABEL);
    if (value !== null) {
      const name = cleanName(value);
      if (name) return name;
    }
  }

  return null;
}

/** Normalise ALL-CAPS lab names to Title Case; leave mixed case as-is. */
function titleCaseIfShouty(s: string): string {
  if (s === s.toUpperCase()) {
    return s
      .toLowerCase()
      .replace(/\b([a-z])/g, (_, c: string) => c.toUpperCase());
  }
  return s;
}
