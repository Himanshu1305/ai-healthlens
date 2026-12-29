/**
 * lib/documents/validate.ts — the code gate between the model and the reader.
 * The document is untrusted input, so nothing the model returns is trusted:
 * the output is rebuilt field by field from an allowlist, every string is
 * checked, and failing strings are DROPPED (never repaired).
 *
 *  - quotes, follow-up lines, medicine names and terms must appear in the text
 *    that was sent (no invented findings, dates or medicines);
 *  - model-written text passes the T2 / prediction checkers and may not address
 *    a diagnosis, instruction or dose to the reader;
 *  - quoted text is the document's own wording, so it is not run through the
 *    "names a condition" checker, but it never carries a medicine dose.
 */
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";
import { containsIdentifier, redactNames, REDACTED } from "@/lib/documents/redact";
import type { DocumentExplanationData, DocumentType } from "@/lib/documents/types";

const SHOWN_REDACTION = "[removed]";

const SECOND_PERSON_RE = /\byou(?:'ve|'re|\s+have|\s+are|\s+had|\s+may\s+have|\s+might\s+have|\s+suffer)\b/i;
const DIRECTIVE_RE = /\b(?:you\s+should|you\s+must|you\s+need\s+to|you\s+can\s+stop|we\s+recommend|i\s+recommend|instead\s+of)\b/i;
const MEDICINE_CHANGE_RE =
  /\b(?:stop|start|increase|decrease|reduce|lower|raise|double|halve|skip|switch|replace|discontinue|restart|avoid)(?:s|d|ing)?\b[^.?!]{0,40}\b(?:medicines?|medications?|tablets?|capsules?|injections?|doses?|dosage|drugs?|insulin)\b/i;
/** A written quantity of medicine ("500 mg", "2 tablets"). "9.2 g/dL" is a lab value. */
const DOSE_AMOUNT_RE =
  /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|ml|iu|units?|tablets?|tabs?|capsules?|caps?|drops|puffs|gm?)\b(?!\s*\/)/i;
const FREQUENCY_RE =
  /\b\d\s*-\s*\d\s*-\s*\d\b|\b(?:od|bd|bid|tds|tid|qid|hs|sos)\b|\b(?:once|twice|thrice)\b|\bevery\s+\d+\s*(?:hours?|hrs?)\b|\b(?:one|two|three)\s+times\b/i;
const DRUG_PREFIX_RE = /\b(?:tab|cap|syp|syr|inj|tablet|capsule|syrup|injection|insulin)\b\.?/i;
const URL_RE = /https?:\/\/|www\./i;

const LIMITS = { findings: 20, terms: 25, medicines: 25, followUp: 12, questions: 8, sentences: 5 };
const MAX_LEN = 400;

const norm = (s: string) =>
  ` ${s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim()} `;

function isGrounded(snippet: string, haystack: string): boolean {
  const n = norm(snippet);
  return n.trim().length >= 3 && haystack.includes(n);
}

function str(v: unknown): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

/** A model-written string, or null when it fails any check. */
function authored(v: unknown, names: readonly string[], opts: { question?: boolean } = {}): string | null {
  const s = str(v);
  if (!s || s.length > MAX_LEN || URL_RE.test(s)) return null;
  if (s.includes(REDACTED) || containsIdentifier(s, names)) return null;
  if (diagnosticInferenceViolations(s).length || predictionViolations(s).length) return null;
  if (DOSE_AMOUNT_RE.test(s)) return null;
  if (!opts.question && (SECOND_PERSON_RE.test(s) || DIRECTIVE_RE.test(s) || MEDICINE_CHANGE_RE.test(s))) {
    return null;
  }
  return s;
}

/** The document's own words: grounded, identifier-free, and never a dose. */
function quoted(v: unknown, source: string, names: readonly string[], medicineDoc: boolean): string | null {
  const s = str(v);
  if (!s || s.length > MAX_LEN || URL_RE.test(s)) return null;
  if (!isGrounded(s, source)) return null;
  if (predictionViolations(s).length) return null;
  if (medicineDoc && (DOSE_AMOUNT_RE.test(s) || FREQUENCY_RE.test(s) || DRUG_PREFIX_RE.test(s))) return null;
  return redactNames(s, names).split(REDACTED).join(SHOWN_REDACTION);
}

/** Medicine name as written, with any strength / schedule that follows it cut off. */
export function medicineName(raw: string): string {
  const cuts = [DOSE_AMOUNT_RE, FREQUENCY_RE, /\b(?:daily|weekly|for\s+\d+|x\s*\d+)\b/i, /[(,;:]|\s[-–]\s/];
  let end = raw.length;
  for (const re of cuts) {
    const m = re.exec(raw);
    if (m && m.index < end) end = m.index;
  }
  return raw.slice(0, end).replace(/[\s\-–.]+$/, "").trim();
}

export function validateExplanation(
  raw: unknown,
  docType: DocumentType,
  sentText: string,
  names: readonly string[] = [],
): DocumentExplanationData {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const source = norm(sentText);
  const medicineDoc = docType !== "radiology_report";

  const sentences = (Array.isArray(o.summary) ? o.summary : [o.summary])
    .flatMap((s) => str(s).split(/(?<=[.!?।])\s+/));
  const summary = sentences
    .map((s) => authored(s, names))
    .filter((s): s is string => !!s)
    .slice(0, LIMITS.sentences);

  const medicines: DocumentExplanationData["medicines"] = [];
  if (medicineDoc) {
    for (const m of arr(o.medicines)) {
      const rec = (m ?? {}) as Record<string, unknown>;
      const name = medicineName(str(rec.name));
      if (!name || name.length > 80 || !isGrounded(name, source)) continue;
      if (containsIdentifier(name, names) || name.includes(REDACTED)) continue;
      if (medicines.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
      medicines.push({ name, usedFor: authored(rec.used_for, names) });
    }
  }
  const namesMedicine = (s: string) => medicines.some((m) => norm(s).includes(norm(m.name)));

  const keyFindings: DocumentExplanationData["keyFindings"] = [];
  for (const f of arr(o.key_findings)) {
    const rec = (f ?? {}) as Record<string, unknown>;
    const quote = quoted(rec.quote, source, names, medicineDoc);
    if (quote) keyFindings.push({ quote, meaning: authored(rec.meaning, names) });
  }

  const terms: DocumentExplanationData["terms"] = [];
  for (const t of arr(o.terms)) {
    const rec = (t ?? {}) as Record<string, unknown>;
    const term = str(rec.term);
    const explanation = authored(rec.explanation, names);
    if (!term || term.length > 80 || !explanation || !isGrounded(term, source)) continue;
    if (containsIdentifier(term, names)) continue;
    terms.push({ term, explanation });
  }

  const followUp = arr(o.follow_up)
    .map((f) => quoted(f, source, names, medicineDoc))
    .filter((f): f is string => !!f && !(medicineDoc && namesMedicine(f)));

  const questions = arr(o.questions)
    .map((q) => authored(q, names, { question: true }))
    .filter((q): q is string => !!q && /[?？؟]$/.test(q));

  return {
    summary,
    keyFindings: keyFindings.slice(0, LIMITS.findings),
    terms: terms.slice(0, LIMITS.terms),
    medicines: medicines.slice(0, LIMITS.medicines),
    followUp: [...new Set(followUp)].slice(0, LIMITS.followUp),
    questions: [...new Set(questions)].slice(0, LIMITS.questions),
  };
}

/** Nothing worth showing survived validation. */
export function isEmptyExplanation(e: DocumentExplanationData): boolean {
  return !e.summary.length && !e.keyFindings.length && !e.medicines.length;
}
