/**
 * lib/content/plain-language.ts — Day 7 Plain-Language Standard (S1–S8) as PURE,
 * unit-testable predicates. `scripts/verify-content.ts` runs these over all
 * content; the analysis-v2 validator runs the sentence-length rule over model
 * output. Keeping them here (not inline in the script) means the rules are
 * covered by vitest positive/negative/edge cases.
 *
 * The test for every sentence: would someone who left school at 16, is worried,
 * and is reading on a phone understand this on first read?
 */

/** Common abbreviations whose internal period must not be read as a sentence end. */
const ABBREVIATIONS: [RegExp, string][] = [
  [/\be\.g\./gi, "eg"],
  [/\bi\.e\./gi, "ie"],
  [/\betc\./gi, "etc"],
  [/\bvs\./gi, "vs"],
  [/\bDr\./g, "Dr"],
  [/\bMr\./g, "Mr"],
  [/\bMrs\./g, "Mrs"],
  [/\bapprox\./gi, "approx"],
  [/\bNo\./g, "No"],
];

/** Normalise text before sentence splitting (protect decimals + abbreviations). */
function normalizeForSplit(text: string): string {
  let out = text;
  for (const [re, rep] of ABBREVIATIONS) out = out.replace(re, rep);
  return out;
}

/** Split prose into sentences. Decimals (13.5) are safe: the split requires
 *  whitespace after the terminator, and "13.5" has none. */
export function splitSentences(text: string): string[] {
  if (!text) return [];
  const norm = normalizeForSplit(text);
  return norm
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.replace(/[^A-Za-z0-9]/g, "").length > 0);
}

/** Count words in a fragment (whitespace tokens with at least one word char). */
export function wordCount(s: string): number {
  return s
    .trim()
    .split(/\s+/)
    .filter((w) => /[A-Za-z0-9]/.test(w)).length;
}

export const MAX_SENTENCE_WORDS = 25;
export const MAX_AVG_WORDS_PER_SENTENCE = 18;
export const MAX_PARAGRAPH_SENTENCES = 4;
export const MAX_PLAIN_WORDS = 20;

/** S1: sentences over MAX_SENTENCE_WORDS words. Returns the offending sentences. */
export function longSentences(text: string, max = MAX_SENTENCE_WORDS): string[] {
  return splitSentences(text).filter((s) => wordCount(s) > max);
}

/** Average words per sentence across a set of paragraphs (S: ≤18 per page). */
export function avgWordsPerSentence(paragraphs: string[]): number {
  const sentences = paragraphs.flatMap((p) => splitSentences(p));
  if (sentences.length === 0) return 0;
  const total = sentences.reduce((n, s) => n + wordCount(s), 0);
  return total / sentences.length;
}

/** S: number of sentences in one paragraph (>4 fails). */
export function paragraphSentenceCount(text: string): number {
  return splitSentences(text).length;
}

/**
 * S4/S5 banned jargon. Each must appear only WITH an adjacent plain-word gloss —
 * either the jargon sits inside parentheses after a plain word ("kidney (renal…)")
 * or it is immediately followed by a parenthetical gloss ("renal (kidney)").
 */
export const BANNED_JARGON = [
  "renal",
  "hepatic",
  "glycaemia",
  "glycemia",
  "glycaemic",
  "glycemic",
  "oedema",
  "edema",
  "idiopathic",
  "aetiology",
  "etiology",
  "haematuria",
  "hematuria",
  "dyslipidaemia",
  "dyslipidemia",
  "erythropoiesis",
  "haemostasis",
  "hemostasis",
  "proteinuria",
  "nephropathy",
  "hepatomegaly",
];

/** Return jargon tokens that appear WITHOUT an adjacent parenthetical gloss. */
export function unglossedJargon(text: string): string[] {
  const hits: string[] = [];
  for (const term of BANNED_JARGON) {
    const re = new RegExp("\\b" + term + "\\b", "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const idx = m.index;
      const after = text.slice(idx + m[0].length, idx + m[0].length + 30);
      // gloss right after: "renal (kidney)"
      const glossedAfter = /^\s*\(/.test(after);
      // jargon inside parentheses introduced after a plain word: "kidney (renal ...)"
      const before = text.slice(Math.max(0, idx - 60), idx);
      const openParen = before.lastIndexOf("(");
      const closeParen = before.lastIndexOf(")");
      const insideParens = openParen > closeParen;
      if (!glossedAfter && !insideParens) hits.push(term.toLowerCase());
    }
  }
  return Array.from(new Set(hits));
}

/** S2: "In plain words" constraints — non-empty, no digits, no parens, ≤20 words. */
export function inPlainWordsViolations(s: string): string[] {
  const errs: string[] = [];
  if (!s || s.trim().length === 0) {
    errs.push("empty");
    return errs;
  }
  if (/\d/.test(s)) errs.push("contains a digit");
  if (/[()]/.test(s)) errs.push("contains parentheses");
  if (wordCount(s) > MAX_PLAIN_WORDS) errs.push(`over ${MAX_PLAIN_WORDS} words`);
  return errs;
}

// --- Doctor-question safety (T7 + no self-diagnosis). -------------------------
// NB: analyte names that double as drugs (insulin, thyroxine, cholecalciferol)
// are intentionally EXCLUDED — a question about the user's "Fasting Insulin"
// lab value is not a medication reference.
export const DRUG_RE =
  /\b(metformin|atorvastatin|rosuvastatin|simvastatin|levothyroxine|eltroxin|glimepiride|amlodipine|telmisartan|losartan|clopidogrel|warfarin|omeprazole|pantoprazole|methotrexate|prednisolone|allopurinol|febuxostat)\b/i;

// A medication DOSE ("500 mg", "5000 IU") — but NOT a lab concentration unit
// like "140 mg/dL" or "18 ng/mL" (a unit followed by "/", i.e. per-volume). The
// negative lookahead for "/" (and a trailing letter) distinguishes a dose from a
// concentration so we don't flag the user's own lab values as dosages.
export const DOSAGE_RE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)(?![/a-zA-Z])/i;

/** Self-diagnosis phrasing a question must never use. */
export const SELF_DIAGNOSIS_RE =
  /\bdo i have\b|\bam i (?:diabetic|anaemic|anemic|hypothyroid|hyperthyroid)\b|\bhave i got\b|\bis this cancer\b/i;

export function questionViolations(q: string): string[] {
  const errs: string[] = [];
  if (DRUG_RE.test(q)) errs.push("names a drug");
  if (DOSAGE_RE.test(q)) errs.push("contains a dosage");
  if (SELF_DIAGNOSIS_RE.test(q)) errs.push("self-diagnosis phrasing");
  return errs;
}

export const DIRECTIONS = ["higher_is_better", "lower_is_better", "balance"] as const;
export type DirectionValue = (typeof DIRECTIONS)[number];

export const QUESTION_GROUP_KEYS = [
  "about_this_result",
  "what_to_do_next",
  "about_retesting",
  "about_the_bigger_picture",
] as const;

// --- Batch 2, Phase 3: REPETITION rule (permanent verifier constraint). -------
// `inPlainWords` (orientation) and the first FAQ answer (mechanism) must carry
// DISTINCT information — after normalisation their longest shared run of
// CONSECUTIVE words must be ≤ 3. Exported so verify-content and the tests share
// one implementation (no drift).

/** Normalise: lowercase, strip punctuation, collapse whitespace → word array. */
export function normalizeToWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

/** Longest run of consecutive words common to both word arrays. */
export function longestCommonWordRun(a: string[], b: string[]): string[] {
  let best: string[] = [];
  if (!a.length || !b.length) return best;
  const dp = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev + 1;
        if (dp[j] > best.length) best = a.slice(i - dp[j], i);
      } else {
        dp[j] = 0;
      }
      prev = tmp;
    }
  }
  return best;
}

/** Length of the longest shared consecutive-word run between two texts. */
export function sharedConsecutiveWordRun(a: string, b: string): string[] {
  if (!a.trim() || !b.trim()) return [];
  return longestCommonWordRun(normalizeToWords(a), normalizeToWords(b));
}
