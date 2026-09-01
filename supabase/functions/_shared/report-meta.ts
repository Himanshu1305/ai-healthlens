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

// Accreditation markers that sit beside a LABORATORY's name (never a package
// name) — a strong signal that a nearby short line is the lab (Phase 6).
const ACCREDITATION = /\b(nabl|cap|iso\s?\d{3,}|nabh|clia)\b/i;

// Package / panel / health-plan language. A string containing any of these is a
// PACKAGE name printed on the report, NOT a laboratory — reject it (finding 9:
// "MDx Joints & Bones Wellness" was wrongly captured as the lab). Never returned
// as a lab name even if it also contains a lab keyword.
const PACKAGE_WORDS =
  /\b(wellness|package|profile|checkup|check[-\s]?up|panel|health\s*plan|screening|combo|advantage|care\s*plan|preventive)\b/i;

/** True when a candidate string is a package/panel name, not a laboratory. */
export function looksLikePackageName(s: string): boolean {
  return PACKAGE_WORDS.test(s ?? "");
}

/**
 * Extract the laboratory business name. Uses signals that identify a LABORATORY —
 * a known-labs match, accreditation-marker proximity, or a lab keyword
 * (Diagnostics/Laboratory/Labs/Pathology) — never mere prominence. Any candidate
 * carrying package/panel language (Wellness, Package, Profile, Checkup, Panel,
 * Health Plan, …) is rejected. Returns null when unsure — a missing lab name is
 * honest; a wrong one corrupts the comparison's shared-range decision (Phase 2).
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

  // 2. Generic heuristic over the first lines. Prefer a line with an
  //    accreditation marker or a lab keyword; ALWAYS reject package/panel names.
  const lines = rawText.split(/\r?\n/).slice(0, 10);
  // Two passes: accreditation-adjacent candidates first (strongest signal), then
  // plain lab-keyword lines.
  for (const requireAccreditation of [true, false]) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.length > 60) continue;
      // Accreditation may sit on the SAME line or the adjacent one.
      const context = `${lines[i - 1] ?? ""} ${line} ${lines[i + 1] ?? ""}`;
      const hasAccreditation = ACCREDITATION.test(context);
      if (requireAccreditation && !hasAccreditation) continue;
      if (!LAB_KEYWORDS.test(line)) continue;
      // A real lab-name line is short and title-ish; reject obvious non-names.
      if (/patient|name\s*:|age|sex|dob|reg\.?\s*no|uhid/i.test(line)) continue;
      // Trim a trailing tagline / address after a comma, pipe or dash separator
      // ("SUNRISE DIAGNOSTICS — Comprehensive Health Panel" → "SUNRISE DIAGNOSTICS").
      const cleaned = line
        .split(/\s[—–-]\s|[|,]/)[0]
        .replace(/\s{2,}/g, " ")
        .trim();
      // Reject the CLEANED candidate if it is itself a package/panel name (finding
      // 9) — but a legitimate lab whose line merely carries a package-y tagline
      // (stripped above) is kept.
      if (cleaned.length >= 3 && LAB_KEYWORDS.test(cleaned) && !looksLikePackageName(cleaned)) {
        return titleCaseIfShouty(cleaned);
      }
    }
  }

  return null;
}

/**
 * Sanitise a lab name from ANY source (the PDF heuristic already applies these
 * rules; this also guards the VISION path, where Gemini can return a prominent
 * PACKAGE heading — the actual source of finding 9). Returns the name unchanged
 * when it is a plausible laboratory, or null when it is a package/panel name or
 * otherwise not a real lab. A known lab passes even without a lab keyword.
 */
export function sanitizeLabName(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s.length > 80) return null;
  // A known lab chain is always accepted (canonical form).
  const known = KNOWN_LABS.find((l) => l.toLowerCase() === s.toLowerCase());
  if (known) return known;
  // Reject package/panel names — the finding-9 bug.
  if (looksLikePackageName(s)) return null;
  // Otherwise accept only if it carries a laboratory keyword; a bare heading
  // (which could be a department, a package or anything) is not trusted.
  if (!LAB_KEYWORDS.test(s)) return null;
  return titleCaseIfShouty(s);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// --- Age band + sex extraction ----------------------------------------------
//
// Extract the patient's AGE and SEX from report text, IN CODE (never by AI).
// MINIMISATION: the exact age is converted to a coarse BAND immediately and the
// exact figure is discarded — there is no product need for it, and storing less
// is consistent with the minimisation stance elsewhere. Sex is returned AS
// PRINTED (normalised only for the common M/F abbreviations), never coerced for
// an out-of-set value. Both return null when the report prints nothing readable
// — age/sex are NEVER inferred from a name, a value, or anything else.

/** A plausible human age. Reject anything outside this range as un-parseable. */
function isPlausibleAge(age: number): boolean {
  return Number.isFinite(age) && age >= 0 && age <= 120;
}

/**
 * Map an exact age to a coarse band (e.g. 46 → "40-49"). Decade bands for adults;
 * a single "under 18" band for minors and "80+" for the oldest. Returns null for
 * an implausible age. Boundary ages map cleanly (40 and 49 → "40-49").
 */
export function ageToBand(age: number): string | null {
  if (!isPlausibleAge(age)) return null;
  if (age < 18) return "under 18";
  if (age <= 29) return "18-29";
  if (age >= 80) return "80+";
  const decade = Math.floor(age / 10) * 10;
  return `${decade}-${decade + 9}`;
}

/**
 * A representative age at the MIDDLE of a band — used only to feed the frozen
 * pii-strip allowlist (which bands a year-of-birth for the AI). Band-precision,
 * never the exact age, so nothing exact ever reaches the AI. Null for null/bad.
 */
export function bandMidpointAge(band: string | null): number | null {
  if (!band) return null;
  if (band === "under 18") return 12;
  if (band === "80+") return 85;
  const m = band.match(/^(\d+)-(\d+)$/);
  if (!m) return null;
  return Math.round((Number(m[1]) + Number(m[2])) / 2);
}

/** Parse a printed age token ("46", "46 years", "46 Y", "46yrs") to a number. */
export function parseAgeYears(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const m = String(raw).match(/(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\b/i);
  if (!m) return null;
  const age = Number(m[1]);
  return isPlausibleAge(age) ? age : null;
}

/**
 * Normalise a printed sex value. M/F → Male/Female; male/female → title case; any
 * other non-empty single word is kept AS PRINTED (title-cased) rather than coerced
 * (e.g. "Other", "Transgender"). Returns null for empty/implausible input.
 */
export function normalizeSexPrinted(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if (low === "m" || low === "male") return "Male";
  if (low === "f" || low === "female") return "Female";
  // Not in the expected set → keep as printed, but only if it is a plausible short
  // word (letters/spaces, ≤ 20 chars) so stray tokens never become a "sex".
  if (/^[a-z][a-z\s-]{0,19}$/i.test(s)) {
    return s.replace(/\b([a-z])/g, (_, c: string) => c.toUpperCase());
  }
  return null;
}

// Combined "Age/Sex" or "Age/Gender" label with both values, e.g.
// "Age/Sex : 46 years / Male", "Age / Gender: 46Y / F".
const AGE_SEX_COMBINED =
  /\bage\s*[/&]\s*(?:sex|gender)\b\s*[:\-]?\s*(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\s*[/,|]?\s*(male|female|m|f|other|[a-z]{3,20})?/i;
// Compact "46Y/M", "46 years / Female", "46 Y / F".
const AGE_SEX_COMPACT = /\b(\d{1,3})\s*y(?:ears?|rs?)?\s*[/]\s*(male|female|m|f)\b/i;
// Standalone labels.
const AGE_LABEL = /\bage\b\s*[:\-]?\s*(\d{1,3})\s*(?:y(?:ears?|rs?)?)?\b/i;
const SEX_LABEL = /\b(?:sex|gender)\b\s*[:\-]?\s*(male|female|m|f|other)\b/i;

/**
 * Extract age band + sex from report text. Tries the combined "Age/Sex" label,
 * a compact "46Y/M" form, then standalone Age and Sex labels. Ambiguous or
 * implausible values yield null (never a wrong band). Age and sex are independent
 * — one may be present without the other.
 */
export function extractAgeSex(rawText: string): { ageBand: string | null; sex: string | null } {
  if (!rawText) return { ageBand: null, sex: null };

  let ageNum: number | null = null;
  let sexRaw: string | null = null;

  const combined = AGE_SEX_COMBINED.exec(rawText);
  if (combined) {
    ageNum = parseAgeYears(combined[1]);
    if (combined[2]) sexRaw = combined[2];
  }
  if (ageNum === null || sexRaw === null) {
    const compact = AGE_SEX_COMPACT.exec(rawText);
    if (compact) {
      if (ageNum === null) ageNum = parseAgeYears(compact[1]);
      if (sexRaw === null) sexRaw = compact[2];
    }
  }
  if (ageNum === null) {
    const a = AGE_LABEL.exec(rawText);
    if (a) ageNum = parseAgeYears(a[1]);
  }
  if (sexRaw === null) {
    const sx = SEX_LABEL.exec(rawText);
    if (sx) sexRaw = sx[1];
  }

  return {
    ageBand: ageNum === null ? null : ageToBand(ageNum),
    sex: normalizeSexPrinted(sexRaw),
  };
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
// A bare "Name" label — trusted unless the label itself is qualified as a
// non-patient name.
const BARE_NAME_LABEL = /\bname\b/i;
// REGRESSIONS finding E: a disqualifier IMMEDIATELY before "name" marks a
// non-patient name label ("Doctor Name", "Lab Name", "Referring Name"). The old
// guard skipped the WHOLE line if any such keyword appeared anywhere — so the
// MedPlus layout "Name : HIMANSHU DIXIT   Lab No : 12345" was discarded because
// the line also carried "Lab No", leaving patient_name null in production. This
// only disqualifies when the keyword is the label's own prefix; an unrelated
// field after the name no longer suppresses extraction (cleanName + NAME_STOP
// still trim that trailing field off the value).
const NON_PATIENT_NAME_PREFIX =
  /(?:doctor|dr\.?|referring|referred\s*by|referred|ref\.?\s*by|consultant|physician|husband|father|mother|guardian|spouse|lab|laboratory|diagnostics?|pathology|collected\s*by)\s*$/i;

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

  // Pass 2: a bare "Name:" label near the top. Skip only when the LABEL ITSELF is
  // a non-patient name label (its immediate prefix is doctor/lab/referring/…) —
  // NOT when such a keyword is an unrelated field elsewhere on the line.
  for (const line of lines.slice(0, 20)) {
    const m = BARE_NAME_LABEL.exec(line);
    if (!m) continue;
    if (NON_PATIENT_NAME_PREFIX.test(line.slice(0, m.index))) continue;
    const name = cleanName(line.slice(m.index + m[0].length));
    if (name) return name;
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
