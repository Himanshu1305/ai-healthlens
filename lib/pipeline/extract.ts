/**
 * lib/pipeline/extract.ts — OcrResult → CandidateRow[].
 *
 * Lab reports arrive in two structural shapes: a value TABLE (parameter / value
 * / unit / range columns) or KEY-VALUE form fields ("Hemoglobin: 14.2 g/dL").
 * We try tables first (most reliable for structured lab reports), fall back to
 * form fields, then to a last-resort regex sweep of the raw text.
 *
 * Pure: no I/O. Each row carries quality flags describing what (if anything) is
 * wrong with it; the PII stripper / canonicalizer drop or downgrade accordingly.
 */
import type { CandidateRow, OcrResult } from "@/lib/types";
import { sanitizeUnit } from "@/lib/results/unit";

const LOW_CONFIDENCE = 0.6;

/** Parse a lab value string → number, tolerating `<`/`>` prefixes and commas. */
export function parseNumeric(raw: string | undefined | null): number | null {
  if (raw == null) return null;
  let s = String(raw).trim();
  if (!s) return null;
  // "< 0.5" / ">200" — the operator is dropped; the bound value is the reading.
  s = s.replace(/[<>≤≥]/g, "").replace(/,/g, "").trim();
  const m = s.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
  if (!m) return null;
  const n = Number.parseFloat(m[0]);
  return Number.isFinite(n) ? n : null;
}

// The keywords that identify the DESIRABLE/target band in a multi-band range —
// the band whose bound becomes the reference range (RANGES 2.3). Longest first so
// "low risk" is matched before the bare word "low".
const TARGET_BAND_KEYWORDS = ["low risk", "desirable", "optimal", "target", "normal"];
// Any of these signal that the text is BANDED (named bands), so a bare number is
// not a naive min–max. If a banded text has no identifiable target band, we parse
// NO range rather than guess which band is "normal" (R3).
const BAND_KEYWORDS = [
  "desirable", "optimal", "target", "normal", "low risk", "high risk",
  "borderline", "moderate", "above", "below", "very high", "very low",
  "high", "low", "elevated", "deficiency", "deficient", "sufficient",
  "insufficient", "undesirable", "severe", "mild", "risk",
];

/**
 * Normalise dashes and non-standard operators so one code path handles them all.
 * Order (EXTRACTION 2.1): strip `>/=`/`</=`, fold en/em-dash to hyphen, THEN space a
 * digit-flanked hyphen so the unspaced form "1.5-4.0" is identical to "1.5 - 4.0".
 * A hyphen flanked by TEXT (a name separator like "Glucose - Fasting") is never
 * touched — only a digit-hyphen-digit run is spaced (F-MODE 3, rule 2.2).
 */
function normalizeRangeText(s: string): string {
  return s
    .replace(/\s+to\s+/gi, " - ")
    .replace(/[–—]/g, "-") // en-dash / em-dash → hyphen
    .replace(/>\s*\/\s*=/g, ">=") // ">/=" → ">="
    .replace(/<\s*\/\s*=/g, "<=") // "</=" → "<="
    .replace(/≥/g, ">=")
    .replace(/≤/g, "<=")
    .replace(/(\d)\s*-\s*(\d)/g, "$1 - $2"); // "1.5-4.0" → "1.5 - 4.0"
}

// The start of an interpretation table (F-MODE 4) — everything from this marker
// onward is clinical metadata (band → meaning), never the reference range itself.
const INTERP_MARKER_RE = /interpretation of results|result[s]?\b.*\binterpretation/i;

/** Word-boundary index of a (possibly multi-word) keyword; -1 if absent. */
function wordIndex(hay: string, needle: string): number {
  const re = new RegExp("\\b" + needle.replace(/\s+/g, "\\s+") + "\\b", "i");
  const m = re.exec(hay);
  return m ? m.index : -1;
}

/** Parse ONE band's bound expression → {low?, high?}. Takes the FIRST bound. */
function parseBound(text: string): { low?: number; high?: number } {
  const t = text.trim();
  const lt = /<\s*=?\s*(-?\d+(?:\.\d+)?)/.exec(t); // < or <=  → upper bound
  const gt = />\s*=?\s*(-?\d+(?:\.\d+)?)/.exec(t); // > or >=  → lower bound
  // N - N → both. Each bound may be negative (rare but real, e.g. base excess).
  const rng = /(-?\d+(?:\.\d+)?)\s*-\s*(-?\d+(?:\.\d+)?)/.exec(t);
  const cands: Array<[number, { low?: number; high?: number }]> = [];
  if (lt) cands.push([lt.index, { high: Number.parseFloat(lt[1]) }]);
  if (gt) cands.push([gt.index, { low: Number.parseFloat(gt[1]) }]);
  if (rng) cands.push([rng.index, { low: Number.parseFloat(rng[1]), high: Number.parseFloat(rng[2]) }]);
  if (cands.length === 0) return {};
  cands.sort((a, b) => a[0] - b[0]);
  return cands[0][1];
}

/**
 * Parse a printed reference range → {low?, high?}. Handles simple "13-17" and
 * "< 5.7"; bounded "< 200" / ">= 240" / ">/= 240"; en-dash "200–239"; and
 * multi-tier banded ranges where the DESIRABLE band's bound is the reference
 * (RANGES Phase 2). Never invents a range: unparseable or ambiguously-banded
 * text yields {} (R3).
 */
export function parseRange(
  raw: string | undefined | null,
): { low?: number; high?: number } {
  if (raw == null) return {};
  const s0 = String(raw).trim();
  if (!s0) return {};
  let s = normalizeRangeText(s0);
  // F-MODE 4 — if an interpretation table was transcribed into the range text (the
  // vision path can do this), cut it: the range is only what precedes the marker.
  const interpAt = s.search(INTERP_MARKER_RE);
  if (interpAt >= 0) s = s.slice(0, interpAt).trim();
  if (!s) return {};
  const lower = s.toLowerCase();

  // 1. A named TARGET band ("Desirable: < 200", "Low risk >= 40", "Normal: <150")
  //    — parse ONLY that band's bound. Skip a "desirable" that is really part of
  //    "Above/Below desirable" (a non-target band).
  for (const kw of TARGET_BAND_KEYWORDS) {
    let searchFrom = 0;
    for (;;) {
      const rel = wordIndex(lower.slice(searchFrom), kw);
      if (rel < 0) break;
      const idx = searchFrom + rel;
      const before = lower.slice(Math.max(0, idx - 8), idx);
      if (/(above|below|non|un)\s*-?\s*$/.test(before)) {
        searchFrom = idx + kw.length; // this occurrence is a non-target band
        continue;
      }
      // Take the text from after the keyword up to the next band keyword, so only
      // THIS band's bound is read.
      let rest = s.slice(idx + kw.length);
      let cut = rest.length;
      for (const bk of BAND_KEYWORDS) {
        const bi = wordIndex(rest.toLowerCase(), bk);
        if (bi > 0 && bi < cut) cut = bi;
      }
      rest = rest.slice(0, cut);
      const b = parseBound(rest);
      // A target band with a real bound wins; a target band with no bound → no
      // range (do not fall back to another band).
      return b.low !== undefined || b.high !== undefined ? b : {};
    }
  }

  // 2. Banded text with NO identifiable target band → do not guess (R3).
  const isBanded = BAND_KEYWORDS.some((bk) => wordIndex(lower, bk) >= 0);
  if (isBanded) return {};

  // 3. Simple / bounded, optionally behind a non-band label ("Reference: 3.5-8.5").
  const stripped = s.replace(/^[^0-9<>\-]*?:\s*/, "");
  return parseBound(stripped || s);
}

interface ColumnMap {
  name: number;
  value: number;
  unit: number;
  range: number;
}

/** Map table headers to column indices; positional defaults when unlabelled. */
function resolveColumns(headers: string[]): ColumnMap {
  const map: ColumnMap = { name: -1, value: -1, unit: -1, range: -1 };
  headers.forEach((h, i) => {
    const n = (h ?? "").toLowerCase();
    if (map.name < 0 && /(test|param|name|investigation|analyte|examination)/.test(n)) map.name = i;
    else if (map.value < 0 && /(result|value|observ|reading|finding)/.test(n)) map.value = i;
    else if (map.unit < 0 && /unit/.test(n)) map.unit = i;
    else if (map.range < 0 && /(range|reference|interval|normal|bio.?ref)/.test(n)) map.range = i;
  });
  if (map.name < 0) map.name = 0;
  if (map.value < 0) map.value = 1;
  if (map.unit < 0) map.unit = 2;
  if (map.range < 0) map.range = 3;
  return map;
}

/** Compute quality flags for a candidate. */
function qualityFlags(
  rawValue: string,
  unit: string,
  range: { low?: number; high?: number },
  confidence: number,
): string[] {
  const flags: string[] = [];
  if (!Number.isFinite(confidence) || confidence < LOW_CONFIDENCE) flags.push("low_confidence");
  if (!unit) flags.push("missing_unit");
  if (range.low === undefined && range.high === undefined) flags.push("missing_range");
  if (parseNumeric(rawValue) === null) flags.push("value_not_numeric");
  return flags;
}

/**
 * Canonical spelling for the Indian haematology units (EXTRACTION F-MODE 2). Every
 * major Indian lab prints red-cell / platelet / WBC counts per cubic millimetre
 * ("cumm"); the same unit is spelled a dozen ways. Mapping them to one canonical
 * form lets the field boundary and the downstream converter recognise the unit
 * instead of misattributing what follows. Keyed on the whitespace-stripped,
 * lower-cased unit. "/cumm" is inherently a haematology context, so "L/cumm" is
 * unambiguously Lakhs (not litres). Never invents or converts a value.
 */
const INDIAN_UNIT_CANON: Record<string, string> = {
  "millions/cumm": "Millions/cumm",
  "million/cumm": "Millions/cumm",
  "mill/cumm": "Millions/cumm",
  "mil/cumm": "Millions/cumm",
  "lakhs/cumm": "Lakhs/cumm",
  "lakh/cumm": "Lakhs/cumm",
  "l/cumm": "Lakhs/cumm",
  "cells/cumm": "cells/cumm",
  "cell/cumm": "cells/cumm",
  "k/cumm": "K/cumm",
};

/**
 * Normalise a printed unit, repairing the whitespace that positional text
 * reconstruction inserts inside a compound unit. Indian haematology units in
 * particular ("Lakhs/cumm", "Millions/cumm", "cells/cumm") are frequently
 * rendered as "Lakhs/ cumm" or "Lakhs / cumm" when "cumm" is a separately
 * positioned token — collapsing whitespace AROUND the slash restores the unit
 * the lab actually printed, without inventing or converting anything. Also
 * collapses any doubled inner spaces, then maps the Indian haematology units to
 * their canonical spelling (F-MODE 2). Never changes a single-token unit.
 */
export function normalizeUnit(unit: string | null | undefined): string {
  const collapsed = (unit ?? "")
    .replace(/\s*\/\s*/g, "/") // "Lakhs/ cumm" | "Lakhs / cumm" → "Lakhs/cumm"
    .replace(/\s{2,}/g, " ")
    .trim();
  const canon = INDIAN_UNIT_CANON[collapsed.toLowerCase()];
  return canon ?? collapsed;
}

function buildRow(
  rawName: string,
  rawValue: string,
  unit: string,
  rangeStr: string,
  confidence: number,
  sourceLocation: string,
): CandidateRow {
  const range = parseRange(rangeStr);
  // RANGES Phase 2 — strip any reference-band label that the raw-text sweep folded
  // into the unit ("mg/dL Low" → "mg/dL"), so it is clean at the SOURCE for every
  // consumer (not only the results display). A genuine unit is never altered.
  const cleanUnit = sanitizeUnit(normalizeUnit(unit));
  const rangeText = (rangeStr ?? "").trim();
  return {
    rawName: rawName.trim(),
    rawValue: (rawValue ?? "").trim(),
    unit: cleanUnit,
    printedRangeLow: range.low,
    printedRangeHigh: range.high,
    printedRangeText: rangeText || undefined,
    confidence: Number.isFinite(confidence) ? confidence : 0,
    sourceLocation,
    qualityFlags: qualityFlags((rawValue ?? "").trim(), cleanUnit, range, confidence),
  };
}

function extractFromTables(ocr: OcrResult): CandidateRow[] {
  const rows: CandidateRow[] = [];
  for (const page of ocr.pages) {
    page.tables.forEach((table, t) => {
      const cols = resolveColumns(table.headers);
      table.rows.forEach((cells, r) => {
        const name = cells[cols.name] ?? "";
        if (!name.trim()) return; // empty name → drop
        rows.push(
          buildRow(
            name,
            cells[cols.value] ?? "",
            cells[cols.unit] ?? "",
            cells[cols.range] ?? "",
            table.confidence,
            `page:${page.pageNumber}, table:${t}, row:${r}`,
          ),
        );
      });
    });
  }
  return rows;
}

function extractFromFormFields(ocr: OcrResult): CandidateRow[] {
  const rows: CandidateRow[] = [];
  for (const page of ocr.pages) {
    for (const field of page.formFields) {
      const name = (field.name ?? "").trim();
      if (!name) continue;
      // "14.2 g/dL (13.0-17.0)" → value, unit, optional parenthetical range.
      const rawVal = (field.value ?? "").trim();
      const parenRange = rawVal.match(/\(([^)]*)\)/)?.[1] ?? "";
      const beforeParen = rawVal.replace(/\([^)]*\)/, "").trim();
      const valueMatch = beforeParen.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
      const value = valueMatch ? valueMatch[0] : beforeParen;
      const unit = valueMatch ? beforeParen.slice(valueMatch.index! + valueMatch[0].length).trim() : "";
      rows.push(
        buildRow(name, value, unit, parenRange, field.confidence, `formField:${name}`),
      );
    }
  }
  return rows;
}

// Line shape: "Name .... 14.2 g/dL 13.0-17.0" or "Name: 14.2 g/dL".
// The unit allows internal whitespace so a compound Indian unit split by text
// reconstruction ("Lakhs/ cumm", "Millions / cumm") is captured WHOLE rather
// than truncated to "Lakhs/". Each continuation token is letter/µ/%/slash-led,
// so the unit never swallows the digit-led range that follows (BUG 6).
// normalizeUnit() then collapses the whitespace back to "Lakhs/cumm".
// RANGES Phase 2 — the trailing group now captures EVERYTHING after the unit, not
// only a "digit-dash-digit" range, so banded/bounded printed ranges ("Low
// (desirable): < 200 …") reach parseRange instead of being dropped. The unit is
// sanitised in buildRow, so a band label that the unit token grabs ("mg/dL Low")
// is stripped and its bound is still read from this trailing text.
// The unit is a letter/µ/%-led token that may continue ACROSS a slash even when
// OCR split it ("Lakhs/ cumm" → "Lakhs/cumm"), but NOT across a plain space — so a
// reference-band label ("mg/dL Low", "mg/dL Normal") is left in the trailing range
// text for parseRange instead of being swallowed into the unit (RANGES Phase 2).
const LINE_RE =
  /^([A-Za-z][A-Za-z0-9 ()/.\-]{1,50}?)[\s:]+(-?\d+(?:\.\d+)?)\s*([A-Za-zµ%][A-Za-zµ%.0-9^]*(?:\s*\/\s*[A-Za-zµ%.0-9^]+)*)?\s*(.*)$/;

// A VALUE line in a vertical layout: the reading (optionally < / >), an optional
// unit token (letter/µ/%-led, continuing across a slash), and any inline trailing
// range. "4.31 Millions/cumm" | "122 mg/dL 70-100" | "6.6 % 0-5.7" | "164 mg/dL".
const VALUE_LINE_RE =
  /^\s*([<>]?\s*=?\s*-?\d+(?:\.\d+)?)\s*([A-Za-zµ%][A-Za-zµ%.0-9^]*(?:\s*\/\s*[A-Za-zµ%.0-9^]+)*)?\s*(.*)$/;

// A method line — metadata, never a value or a range.
const METHOD_RE = /^\s*method\b/i;
// A line whose leading word is a reference BAND keyword ("Low (desirable): < 200",
// "Normal: <150") — range content, never a new parameter name. Longest first.
const BAND_LINE_RE =
  /^\s*(?:low risk|high risk|very high|very low|desirable|optimal|target|normal|borderline|moderate|above|below|elevated|deficien\w*|insufficient|sufficient|undesirable|severe|mild|high|low|risk)\b/i;

const startsWithNumber = (s: string): boolean => /^\s*[<>]?\s*=?\s*-?\d/.test(s);
const isMethodLine = (s: string): boolean => METHOD_RE.test(s);
const isInterpMarker = (s: string): boolean => INTERP_MARKER_RE.test(s);
const isBandLine = (s: string): boolean => BAND_LINE_RE.test(s);
/** A parameter NAME line: letter-led, and not a band / method / interpretation line. */
function isNameLine(s: string): boolean {
  const t = s.trim();
  return /^[A-Za-z]/.test(t) && !isBandLine(t) && !isMethodLine(t) && !isInterpMarker(t);
}

/**
 * F-MODE 1 — join a unit split across two text runs before any parsing. `unpdf`
 * returns "Millions/cumm" as "Millions/" + "cumm" on separate lines. A line ending
 * in `/` or `-`, followed by a line that starts with a word character and contains
 * NO digits, is a continuation — joined with no separator. The no-digit guard keeps
 * a range like "70 /" + "100" apart (100 has digits), and a "Method:" line is never
 * joined so a slash inside a method name is left alone.
 */
export function joinContinuationLines(lines: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    while (i + 1 < lines.length) {
      const cur = line.trimEnd();
      const next = lines[i + 1];
      const nextTrim = next.trim();
      if (
        /[/-]$/.test(cur) &&
        /^[A-Za-zµ%]/.test(nextTrim) &&
        !/\d/.test(nextTrim) &&
        !isMethodLine(cur)
      ) {
        line = cur + nextTrim;
        i++;
      } else break;
    }
    out.push(line);
  }
  return out;
}

interface RawRecord {
  name: string;
  value: string | null;
  unit: string;
  rangeParts: string[];
  interp: string[];
  inInterp: boolean;
  line: number;
}

/**
 * Reconstruct logical parameter rows from a raw-text lab report, handling both the
 * single-line layout ("Name  14.2 g/dL  13-17") AND the Indian vertical layout
 * where the name, the value+unit, and the reference range are on SEPARATE lines
 * (F-MODE 1). Method lines are skipped; band lines route to the range; an
 * interpretation table (F-MODE 4) terminates the range and is captured separately.
 */
function assembleRawRecords(rawText: string): RawRecord[] {
  const lines = joinContinuationLines((rawText ?? "").split(/\r?\n/));
  const records: RawRecord[] = [];
  let cur: RawRecord | null = null;
  const flush = () => {
    if (cur && cur.name.trim() && cur.value != null) records.push(cur);
    cur = null;
  };

  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    if (isMethodLine(line)) return;

    // Inside an interpretation table: capture until the next parameter name.
    if (cur?.inInterp) {
      if (isNameLine(line)) flush();
      else {
        cur!.interp.push(line);
        return;
      }
    }
    // The interpretation table starts here — suppress the rest from range parsing.
    if (isInterpMarker(line)) {
      if (cur) {
        cur.inInterp = true;
        cur.interp.push(line);
      }
      return;
    }

    // A band line ("Low (desirable): < 200", "Moderate: 200-239") is range content
    // for the CURRENT row — checked before the self-contained match so a band line
    // (which also looks like "name: value") is never mistaken for a new parameter.
    if (isBandLine(line)) {
      if (cur && cur.value != null) cur.rangeParts.push(line);
      return;
    }

    // A complete single-line row ("Name  value unit range") — self-contained.
    if (LINE_RE.test(line)) {
      flush();
      const m = line.match(LINE_RE)!;
      cur = {
        name: m[1].trim(),
        value: m[2],
        unit: m[3] ?? "",
        rangeParts: m[4] ? [m[4]] : [],
        interp: [],
        inInterp: false,
        line: i,
      };
      return;
    }

    // A value line in a vertical layout — the reading, plus unit + inline range.
    if (startsWithNumber(line)) {
      if (cur && cur.value == null) {
        const vm = line.match(VALUE_LINE_RE);
        if (vm) {
          cur.value = vm[1].replace(/\s+/g, "");
          cur.unit = vm[2] ?? "";
          if (vm[3]?.trim()) cur.rangeParts.push(vm[3].trim());
        } else {
          cur.rangeParts.push(line);
        }
      } else if (cur && cur.value != null) {
        cur.rangeParts.push(line);
      }
      return;
    }

    // Otherwise a letter-led line is a new parameter NAME.
    flush();
    cur = { name: line, value: null, unit: "", rangeParts: [], interp: [], inInterp: false, line: i };
  });
  flush();
  return records;
}

function extractFromRawText(ocr: OcrResult): CandidateRow[] {
  return assembleRawRecords(ocr.rawText ?? "").map((rec) => {
    // The range is parsed ONLY from rangeParts (interpretation suppressed, F-MODE 4).
    const row = buildRow(
      rec.name,
      rec.value ?? "",
      rec.unit,
      rec.rangeParts.join(" "),
      ocr.avgConfidence,
      `rawText:line:${rec.line}`,
    );
    // Phase 3.2 — the interpretation table is metadata worth SHOWING: keep its band
    // rows (drop the header lines) in printedRangeText → ref_text, so the results
    // page can explain the clinical significance without it ever driving the range.
    const interpRows = rec.interp.filter((l) => !INTERP_MARKER_RE.test(l));
    if (interpRows.length) {
      row.printedRangeText = [row.printedRangeText, ...interpRows]
        .filter((s) => s && s.trim())
        .join(" · ");
    }
    return row;
  });
}

/**
 * Extract candidate rows from OCR output: tables first, then form fields, then
 * a raw-text regex sweep as a last resort.
 */
export function extractCandidateRows(ocrResult: OcrResult): CandidateRow[] {
  if (!ocrResult || !Array.isArray(ocrResult.pages)) return [];
  let rows = extractFromTables(ocrResult);
  if (rows.length === 0) rows = extractFromFormFields(ocrResult);
  if (rows.length === 0) rows = extractFromRawText(ocrResult);
  return rows;
}
