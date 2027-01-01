/**
 * lib/pipeline/word-flag.ts — compare a WORD result ("Trace", "Absent",
 * "Reactive") with the word the lab printed as its expected result.
 *
 * 1 Jan 2027 — found by the public accuracy test: "Urine Protein: Trace"
 * against "Absent" was never flagged, because the frozen numeric flagger only
 * compares numbers. This helper is deliberately narrow:
 *   - the same word (or two "nothing found" words) → "normal"
 *   - expected "nothing found" but something was found → "high"
 *     (more than the lab expects; the card words it as "Not what your lab expects")
 *   - anything else (colours, "Pale yellow to amber", free text) → "unparsed",
 *     exactly as before — never a guessed flag.
 *
 * Pure: no I/O.
 */
import type { Flag } from "@/lib/types";

const NOTHING_FOUND = new Set([
  "absent",
  "nil",
  "negative",
  "neg",
  "non reactive",
  "nonreactive",
  "not detected",
  "none",
  "not seen",
  "none seen",
  "not present",
]);

const SOMETHING_FOUND = new Set([
  "present",
  "trace",
  "traces",
  "positive",
  "pos",
  "reactive",
  "detected",
  "seen",
  "+",
  "++",
  "+++",
  "++++",
  "1+",
  "2+",
  "3+",
  "4+",
]);

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[()[\]{}.:;*]/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Split an expected-result text like "Absent / Nil" or "Negative or Nil". */
function expectedWords(refText: string): string[] {
  return refText
    .split(/\/|,|\bor\b|\n/i)
    .map(norm)
    .filter(Boolean);
}

export function flagFromWords(value: string | null | undefined, refText: string | null | undefined): Flag {
  const v = norm(value ?? "");
  const ref = (refText ?? "").trim();
  if (!v || !ref) return "unparsed";
  // Numbers are the numeric flagger's job, never this one.
  if (/\d/.test(v.replace(/^[1-4]\+$/, ""))) return "unparsed";
  const expected = expectedWords(ref);
  if (!expected.length) return "unparsed";
  if (expected.includes(v)) return "normal";
  const expectsNothing = expected.every((e) => NOTHING_FOUND.has(e));
  if (!expectsNothing) return "unparsed";
  if (NOTHING_FOUND.has(v)) return "normal";
  if (SOMETHING_FOUND.has(v)) return "high";
  return "unparsed";
}
