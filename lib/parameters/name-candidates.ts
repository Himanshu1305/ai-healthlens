/**
 * lib/parameters/name-candidates.ts — turn ONE printed test name into the small,
 * ordered set of strings worth looking up in the dictionary.
 *
 * Labs print the same analyte in endless shapes: "M.C.V.", "TSH-Thyroid
 * Stimulating Hormone", "TT3 (Tri-Iodothyronine Total)", "(S) AST",
 * "BILIRUBIN (TOTAL),SERUM", "PCV / HCT", "Free T3 Value.", "MPV(*1)". The
 * matcher used to try only the whole string, so these all fell through to
 * "we don't recognise this test" — a credibility hit on the most basic tests.
 *
 * SAFETY: candidates come in two kinds.
 *   - `primary`: the whole name, cleaned (dots collapsed, lab prefixes and noise
 *     suffixes stripped). One match is enough.
 *   - `parts`: pieces of the name (each parenthetical, the text outside them, the
 *     sides of a " - " or "/" split). A part-match is accepted ONLY when every
 *     part that resolves points at the SAME parameter — so "PCV / HCT" resolves
 *     (both sides = haematocrit) but "Fe/TIBC" or "LDL/HDL" never collapse into
 *     one side.
 * A qualifier in brackets ("(Total)", "(Direct)", "(adjusted)") is never thrown
 * away: it is moved to the front ("total bilirubin") so distinct analytes stay
 * distinct.
 */

const QUALIFIERS = new Set([
  "total",
  "direct",
  "indirect",
  "free",
  "fasting",
  "random",
  "adjusted",
  "corrected",
  "ionised",
  "ionized",
  "conjugated",
  "unconjugated",
  "absolute",
  "relative",
  "ratio",
  "urine",
  "urinary",
  "sd",
  "csf",
]);

/** Collapse dotted abbreviations token by token: "M.C.H.C." → "MCHC", "T.I.B.C" → "TIBC". */
export function collapseDots(s: string): string {
  return s.replace(/\b(?:[A-Za-z]\.){1,}[A-Za-z]?\.?(?=\s|$|[(),/-])/g, (m) => m.replace(/\./g, ""));
}

/** Strip lab section codes, serum/plasma prefixes and trailing noise. */
export function cleanName(raw: string): string {
  let s = collapseDots(raw ?? "").trim();
  s = s.replace(/^\s*\((?:s|k|p|b|u|se|pl)\)\s*/i, ""); // "(S) AST", "(K) Hematokrit"
  s = s.replace(/^\s*(?:s|p|b)\s*[./]\s*/i, ""); // "S. Albumin", "S/Creatinine"
  s = s.replace(/^\s*(?:serum|plasma|blood|whole blood)\s+/i, "");
  s = s.replace(/\(\s*\*\s*\d*\s*\)/g, " "); // "MPV(*1)" footnote markers
  s = s.replace(/\s*\bvalue\b\.?\s*$/i, ""); // "TSH Value."
  s = s.replace(/\s*[,;-]\s*(?:serum|plasma|blood|quantitative|qualitative|calculated)\s*$/i, "");
  s = s.replace(/\(\s*(?:serum|plasma|suero|sangre|blood|quantitative|qualitative|calculated)\s*\)/gi, " ");
  s = s.replace(/\s*\.\s*$/, "");
  return s.replace(/\s+/g, " ").trim();
}

export interface NameCandidates {
  /** Whole-name forms: one dictionary hit is enough. */
  primary: string[];
  /** Outside text + each bracket: unresolved pieces are ignored, resolved ones must agree. */
  parts: string[];
  /** Sides of a " - " or "/" split: EVERY side must resolve, all to the same test. */
  splitParts: string[];
}

export function nameCandidates(raw: string): NameCandidates {
  const primary: string[] = [];
  const parts: string[] = [];
  const splitParts: string[] = [];
  const push = (arr: string[], v: string | null | undefined) => {
    const t = (v ?? "").replace(/\s+/g, " ").trim();
    if (t && !arr.includes(t)) arr.push(t);
  };

  const original = (raw ?? "").trim();
  const cleaned = cleanName(original);
  push(primary, original);
  push(primary, cleaned);
  // Hyphens inside words: "Tri-Iodothyronine" → "Triiodothyronine".
  push(primary, cleaned.replace(/(\w)-(\w)/g, "$1$2"));
  // Absolute-count shorthand: "ABS. NEUTROPHIL COUNT", "NEU Absolute".
  push(primary, cleaned.replace(/^abs\b\.?\s*/i, "Absolute "));

  // US/UK/Canadian labs invert names with a comma: "Bilirubin, Total",
  // "Carbon Dioxide, Total", "Calcium, Adjusted", "Protein, Total, Serum",
  // "Vitamin D, 25-Hydroxy, Total, Immunoassay". Try "<tail> <head>" too, after
  // dropping method/specimen words that only describe how it was measured.
  if (/,/.test(cleaned)) {
    const NOISE = /^(serum|plasma|blood|whole blood|urine|random|quantitative|qualitative|calculated|calc|immunoassay|ia|ms|lc\/ms\/ms|lc ms ms|ultrasensitive|high sensitivity|nih|eia|elisa)$/i;
    const segs = cleaned.split(",").map((x) => x.trim()).filter((x) => x && !NOISE.test(x));
    if (segs.length >= 2) {
      push(primary, `${segs.slice(1).join(" ")} ${segs[0]}`);
      push(primary, segs.join(" "));
    } else if (segs.length === 1) {
      push(primary, segs[0]);
    }
  }

  // Parentheticals: qualifiers move to the front, everything else is a part.
  const parens = [...cleaned.matchAll(/\(([^()]*)\)/g)].map((m) => m[1].trim()).filter(Boolean);
  const outside = cleaned.replace(/\([^()]*\)/g, " ").replace(/\s+/g, " ").trim().replace(/[,;]\s*$/, "");
  if (parens.length > 0) {
    const quals = parens.filter((p) => QUALIFIERS.has(p.toLowerCase()));
    const rest = parens.filter((p) => !QUALIFIERS.has(p.toLowerCase()));
    if (quals.length > 0) {
      const re = `${quals.join(" ")} ${outside}`;
      push(primary, re);
      push(primary, cleanName(re));
    } else {
      push(parts, outside);
      push(parts, cleanName(outside));
    }
    for (const p of rest) {
      push(parts, p);
      push(parts, p.replace(/(\w)-(\w)/g, "$1$2"));
    }
  }

  // " - " / "-" between an abbreviation and a full name: "TSH-Thyroid Stimulating
  // Hormone", "Bilirubin - Total". And "/" between synonyms: "PCV / HCT".
  const base = outside || cleaned;
  const dash = base.match(/^([A-Za-z0-9]{2,8})\s*-\s*(.{4,})$/) ?? base.match(/^(.+?)\s+-\s+(.+)$/);
  if (dash) {
    push(splitParts, dash[1]);
    push(splitParts, dash[2]);
  } else if (/\//.test(base) && !/ratio|index|factor|[:]/i.test(original)) {
    for (const side of base.split("/")) push(splitParts, side);
  }
  return { primary, parts, splitParts };
}
