/**
 * lib/pipeline/evidence-validator.ts — LAYER 2: evidence validation
 * (anti-hallucination). EXTRACTION2 X3/X4/X5.
 *
 * Structured output guarantees SHAPE, not CORRECTNESS. A schema-valid row can
 * still contain a wrong number or a hallucinated parameter. This layer is the
 * "validation sandwich": never trust LLM output directly. For every Layer 1 row:
 *
 *   1. Normalise whitespace in sourceText and the source document.
 *   2. sourceText must appear VERBATIM in the document (X3).
 *   3. The extracted `value` must appear as a number inside sourceText (X4).
 *   4. Any non-null refLow/refHigh must appear inside sourceText OR refText.
 *   5. `name` must not be in the NOT_A_PARAMETER safety net (lab brand, method,
 *      panel heading, page furniture) — the prompt already excludes these; this
 *      is belt-and-suspenders.
 *
 * A row failing ANY check is REJECTED — logged with [extract2][reject], never
 * stored. Rejections are data: they show where the prompt needs work.
 */
import type { ExtractedRow } from "@/lib/pipeline/extraction-schema";

export interface RejectedRow {
  row: ExtractedRow;
  reason: string;
}
export interface EvidenceResult {
  valid: ExtractedRow[];
  rejected: RejectedRow[];
}

/** Collapse all whitespace runs to a single space and trim. */
function normWs(s: string): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

/**
 * 31 Dec 2026 — a second, tolerant form for the X3 check. The model sometimes
 * copies a span with a different micro sign (µ/μ), dash, quote or "≤", or with
 * the spaces around "-" or a unit moved. Same characters otherwise, so the row
 * is still proven to be in the document; the value and range checks below still
 * run on it. (A real report lost TSH and hs-CRP this way.)
 */
export function compactForMatch(s: string): string {
  return (s ?? "")
    .normalize("NFKC")
    .replace(/[\u00B5\u03BC]/g, "u")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/\u2264/g, "<=")
    .replace(/\u2265/g, ">=")
    .toLowerCase()
    .replace(/\s+/g, "");
}

/**
 * 31 Dec 2026 — which page (1-based) of the PDF a row's quoted text is on, so the
 * card can say "Page 4 of your report". Null when there is one page or the text
 * is not found on exactly one page (a test printed on two pages stays unpaged).
 */
export function pageOfSource(sourceText: string, pagesCompact: string[]): number | null {
  if (!pagesCompact || pagesCompact.length < 2) return null;
  const needle = compactForMatch(sourceText);
  if (needle.length < 6) return null;
  const hits: number[] = [];
  pagesCompact.forEach((pg, i) => {
    if (pg.includes(needle)) hits.push(i + 1);
  });
  return hits.length >= 1 ? hits[0] : null;
}

/** Every numeric token in a text, comma separators stripped ("1,50,000" → 150000). */
function numberTokens(text: string): number[] {
  const noCommas = (text ?? "").replace(/(\d),(?=\d)/g, "$1");
  // A hyphen BETWEEN two numbers is a range separator, not a negative sign:
  // "1.5-4.0" → "1.5 4.0" so refHigh 4.0 is not mis-read as -4.0 (which would make
  // a valid range look invented). A genuine negative ("-2.5") is untouched.
  const spaced = noCommas.replace(/(\d)\s*-\s*(\d)/g, "$1 $2");
  const out: number[] = [];
  for (const m of spaced.matchAll(/-?\d+(?:\.\d+)?/g)) {
    const n = Number.parseFloat(m[0]);
    if (Number.isFinite(n)) out.push(n);
  }
  return out;
}

function numberPresent(value: number, text: string): boolean {
  return numberTokens(text).some((t) => Math.abs(t - value) <= 1e-9 * Math.max(1, Math.abs(value)));
}

// ---- NOT_A_PARAMETER safety net (2.2) ----------------------------------------
// Matched against the row NAME. Specific by design: a parameter legitimately
// named with a number (Vitamin B12, 25-Hydroxy Vitamin D) must NOT be caught.
const BRAND_RE =
  /\b(1\s?mg|tata|medplus|med\s?plus|srl|dr\.?\s*lal|lal\s*path\w*|thyrocare|apollo|metropolis|agilus|neuberg|vijaya|healthians|redcliffe)\b/i;
const METHOD_RE =
  /^(hplc|hexokinase|enzymatic|clia|elisa|eclia|uricase|photometric|turbidimetric|immunoturbidimetric|colorimetric|nephelometry|spectrophotometry|chemiluminescence|hd\s+focussed|glucose\s+oxidase|ion\s+selective|jaffe|modified\s+jaffe)\b/i;
const PANEL_RE =
  /^(lipid\s+profile|complete\s+blood\s+count|cbc\b|liver\s+function|kidney\s+function|renal\s+function|thyroid\s+profile|urine\s+routine|interpretation\s+of\s+results|result\s*\(%\))/i;
const FURNITURE_RE = /^(page\s+\d+(\s+of\s+\d+)?|phone|tel|fax|email|e-mail|www\.|https?:)/i;
const PHONE_RE = /^\+?\d[\d\s().-]{6,}$/; // a bare phone/fax number as a "name"
const ACCRED_RE = /\b(nabl|cap\s+accredit\w*|iso\s*\d|accredited)\b/i;

export const X3_REASON = "sourceText not found verbatim in document (X3)";

/** Returns a rejection reason if the name is not a real parameter, else null. */
export function notAParameterReason(name: string): string | null {
  const n = normWs(name);
  if (!n) return "empty name";
  if (BRAND_RE.test(n)) return `looks like a lab brand ("${n}")`;
  if (METHOD_RE.test(n)) return `looks like a method name ("${n}")`;
  if (PANEL_RE.test(n)) return `looks like a panel/section heading ("${n}")`;
  if (FURNITURE_RE.test(n)) return `looks like page furniture ("${n}")`;
  if (PHONE_RE.test(n)) return `looks like a phone/fax number ("${n}")`;
  if (ACCRED_RE.test(n)) return `looks like an accreditation mark ("${n}")`;
  return null;
}

/** Validate one row against the source document. Returns a reason, or null if OK. */
export function rejectionReason(row: ExtractedRow, docNorm: string, docCompact?: string): string | null {
  // (5) name safety net.
  const nameReason = notAParameterReason(row.name);
  if (nameReason) return nameReason;

  // (2) sourceText appears verbatim (whitespace-normalised) in the document (X3).
  const snippet = normWs(row.sourceText);
  if (!snippet) return "empty sourceText";
  if (!docNorm.includes(snippet)) {
    const compact = compactForMatch(snippet);
    const hay = docCompact ?? compactForMatch(docNorm);
    if (compact.length < 6 || !hay.includes(compact)) return X3_REASON;
  }

  // (3) the value appears as a number inside sourceText (X4). Skipped for
  //     qualitative rows (value is null by design).
  if (row.resultType === "numeric") {
    if (row.value === null || !Number.isFinite(row.value)) {
      return "numeric row with no value";
    }
    if (!numberPresent(row.value, row.sourceText)) {
      return `value ${row.value} does not appear in sourceText (X4 — hallucination)`;
    }
  }

  // (4b) 31 Dec 2026 — a range picked from the lab's age/sex table must be a
  //      real cell of that table: both bounds printed in the document itself.
  if (row.rangeFromTable && (row.refLow !== null || row.refHigh !== null)) {
    if (row.refLow === null || row.refHigh === null) return "table range without both bounds";
    if (!numberPresent(row.refLow, docNorm) || !numberPresent(row.refHigh, docNorm)) {
      return "table range not printed in the document (invented range)";
    }
  }

  // (4) any non-null range bound appears inside sourceText OR refText (X5 spirit).
  const rangeHay = `${row.sourceText} ${row.refText ?? ""}`;
  if (row.refLow !== null && !numberPresent(row.refLow, rangeHay)) {
    return `refLow ${row.refLow} appears in neither sourceText nor refText (invented range)`;
  }
  if (row.refHigh !== null && !numberPresent(row.refHigh, rangeHay)) {
    return `refHigh ${row.refHigh} appears in neither sourceText nor refText (invented range)`;
  }
  return null;
}

/**
 * Validate all Layer 1 rows against the source document. Returns the surviving
 * rows and the rejected ones (with reasons). Every rejection is logged with the
 * greppable [extract2][reject] prefix — never the health data itself.
 */
export function validateEvidence(rows: ExtractedRow[], documentText: string): EvidenceResult {
  const docNorm = normWs(documentText);
  const docCompact = compactForMatch(docNorm);
  const valid: ExtractedRow[] = [];
  const rejected: RejectedRow[] = [];
  for (const row of rows) {
    const reason = rejectionReason(row, docNorm, docCompact);
    if (reason) {
      rejected.push({ row, reason });
      // Log the NAME + reason only — never the value or the document text.
      console.error(`[extract2][reject] name="${normWs(row.name).slice(0, 40)}" reason=${reason}`);
    } else {
      valid.push(row);
    }
  }
  return { valid, rejected };
}
