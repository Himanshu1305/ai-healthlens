/**
 * lib/documents/redact.ts — best-effort removal of identifiers from FREE TEXT
 * before it is sent to the model, and re-applied to what the model returns.
 *
 * lib/pipeline/pii-strip.ts is an allowlist constructor for numeric rows and
 * cannot be used on narrative text. This starts from the same Layer 0 scrub lab
 * extraction uses (scrubForExtraction: patient name, emails, URLs, honorific
 * names) and additionally removes labelled identifier lines, phone / ID numbers,
 * upper-case honorific names and address-like lines.
 *
 * It is pattern matching, NOT a guarantee: a name written with no label and no
 * title, a hospital name or an unusual address can survive. Do not describe it
 * to users as complete. Pure; never logs.
 */
import { scrubForExtraction } from "@/lib/pipeline/structured-candidates";

export const REDACTED = "[redacted]";

const NAME_WORD = "(?:[A-Z][A-Za-z']*\\.?|[ऀ-ॿ]+)";

// "Patient Name: X", "Patient: Mr X", "Name of patient - X", or "Name: X" at line start.
const NAME_CAPTURE_RE =
  /(?:\bpatient(?:'s)?(?:\s*name)?|\bname\s+of\s+(?:the\s+)?patient|\bpt\.?\s*name|^[ \t]*name)[ \t]*[:\-][ \t]*(?:(?:mr|mrs|ms|miss|master|smt|shri|sri|dr|baby)\b\.?[ \t]*)?([A-Za-zऀ-ॿ][A-Za-zऀ-ॿ.' ]{2,60})/gim;

const NOT_A_NAME = new Set([
  "the", "and", "was", "is", "are", "has", "had", "with", "age", "sex", "male", "female",
  "years", "year", "yrs", "admitted", "discharged", "patient", "name", "date", "uhid",
  "mrn", "gender", "complains", "presented", "history", "advised", "came", "for",
]);

// Lines that exist to identify a person. The whole line goes when it is short
// (a header line); in a long sentence only the label and what follows it goes.
const ID_LABEL =
  "(?:patient(?:'s)?\\s*(?:name|id|no)\\b|patient\\s*[:\\-]|name\\s+of\\s+(?:the\\s+)?patient|pt\\.?\\s*name|^\\s*name\\s*[:\\-]" +
  "|\\b(?:uhid|mrn|abha|m\\.?r\\.?\\s*(?:no|number)|[io]\\.?p\\.?\\s*(?:no|number|id)|i\\.?p\\.?d\\.?\\s*no|o\\.?p\\.?d\\.?\\s*no|reg(?:istration|n|d)?\\.?\\s*(?:no|number|id)|bill\\s*no|policy\\s*no|claim\\s*(?:no|id)|aadha?ar|passport|insurance)\\b" +
  "|\\b(?:address|phone|ph|mobile|mob|contact|tel|fax|e-?mail|consultant|attending|surgeon|physician|doctor|an(?:a)?esthetist|signature|signed\\s+by|guardian|next\\s+of\\s+kin|referred\\s+by|ref\\.?\\s*by)\\b(?:\\s*(?:no|number|name|in\\s*charge)\\b)?\\.?\\s*[:\\-]" +
  "|\\b(?:d\\.?o\\.?b\\b|date\\s+of\\s+birth|born\\s+on)|\\b[sdwc]\\/o\\b)";
const ID_LINE_RE = new RegExp(ID_LABEL, "i");

const QUALIFICATION_LINE_RE = /\b(?:M\.?B\.?B\.?S|DNB|FRCS|MRCP|M\.?D\.?\s*[,(]|M\.?S\.?\s*[,(]|D\.?M\.?\s*[,(])/;
const ADDRESS_LINE_RE =
  /\bpin\s*(?:code)?\s*[:\-]?\s*\d|[A-Za-z]\s*[-–,]\s*[1-9]\d{2}\s?\d{3}\b|^(?=.*[\d,]).*\b(?:road|street|nagar|colony|apartments?|flat\s+no|house\s+no|h\.?\s*no|village|taluk|layout|marg|enclave|society|post\s+office|district)\b/i;

const PATTERNS: RegExp[] = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi,
  /\b(?:https?:\/\/|www\.)[^\s]+/gi,
  /\b\d{4}[ -]?\d{4}[ -]?\d{4}(?:[ -]?\d{2})?\b/g, // Aadhaar / ABHA
  /\b[A-Z]{5}\d{4}[A-Z]\b/g, // PAN
  /(?:\+?\d{1,3}[ -]?)?(?:\(\d{2,5}\)[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, // mobile
  /\b0\d{2,4}[ -]?\d{6,8}\b/g, // landline
  /\+\d{1,3}[ -]?\d{6,12}\b/g,
  /\b[A-Z]{1,6}[-/]?\d{5,}\b/g, // record ids
  /\b\d{7,}\b/g,
  // Title + name, any capitalisation of the title.
  new RegExp(
    `\\b(?:[Dd][Rr]|DR|[Mm][Rr][Ss]?|MRS?|[Mm][Ss]|[Mm]iss|MISS|[Ss]hri|SHRI|[Ss]mt|SMT|[Ss]ri|SRI|[Pp]rof|PROF|[Mm]aster|MASTER|[Kk]umari|KUMARI|[Bb]aby\\s+of|B\\/O)\\b\\.?[ \\t]*${NAME_WORD}(?:[ \\t]+${NAME_WORD}){0,3}`,
    "g",
  ),
];

/** Patient-name tokens found next to a name label. */
function labelledNames(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(NAME_CAPTURE_RE)) {
    const words = m[1].split(/[\s.]+/).filter(Boolean);
    for (const w of words.slice(0, 4)) {
      if (NOT_A_NAME.has(w.toLowerCase())) break;
      if (w.length >= 3) out.add(w);
    }
  }
  return [...out];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function redactLine(line: string): string {
  if (line.length <= 120 && (QUALIFICATION_LINE_RE.test(line) || ADDRESS_LINE_RE.test(line))) {
    return REDACTED;
  }
  const m = ID_LINE_RE.exec(line);
  if (!m) return line;
  if (line.length <= 120) return REDACTED;
  const rest = line.slice(m.index + m[0].length).replace(/^[\s:\-]*(?:[^\s,;]+[\s]*){0,4}/, "");
  return `${line.slice(0, m.index)}${REDACTED} ${rest}`;
}

export interface NameContext {
  /** Every patient-name token found in the source, for re-checking model output. */
  names: string[];
}

export function redactNarrative(
  rawText: string,
  patientName: string | null,
): { clean: string } & NameContext {
  const text = rawText ?? "";
  const names = labelledNames(text);
  for (const t of (patientName ?? "").split(/\s+/)) {
    if (t.length >= 3 && !NOT_A_NAME.has(t.toLowerCase()) && !names.includes(t)) names.push(t);
  }
  // Line rules first: the generic patterns below would otherwise eat the labels.
  let clean = text.split(/\r?\n/).map(redactLine).join("\n");
  clean = scrubForExtraction(clean, patientName);
  for (const pattern of PATTERNS) clean = clean.replace(pattern, REDACTED);
  clean = redactNames(clean, names);
  return { clean, names };
}

export function redactNames(text: string, names: readonly string[]): string {
  let out = text;
  for (const n of names) {
    out = out.replace(new RegExp(`(?<![\\p{L}])${escapeRe(n)}(?![\\p{L}])`, "giu"), REDACTED);
  }
  return out;
}

/** True when a model-authored string still carries something identifier-shaped. */
export function containsIdentifier(text: string, names: readonly string[]): boolean {
  if (PATTERNS.some((p) => new RegExp(p.source, p.flags.replace("g", "")).test(text))) return true;
  return redactNames(text, names) !== text;
}
