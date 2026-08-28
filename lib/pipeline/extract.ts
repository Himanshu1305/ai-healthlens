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

/** Parse a printed reference range → {low?, high?}. Handles "13-17", "< 5.7". */
export function parseRange(
  raw: string | undefined | null,
): { low?: number; high?: number } {
  if (raw == null) return {};
  const s = String(raw).trim();
  if (!s) return {};
  const cleaned = s.replace(/\s+to\s+/gi, " ").replace(/[–—]/g, "-");
  // Lab ranges are non-negative; match unsigned numbers so the "13.0-17.0"
  // separator dash is never mistaken for a negative sign.
  const nums = cleaned.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return {};
  if (/^\s*[<≤]/.test(s)) return { high: Number.parseFloat(nums[0]) };
  if (/^\s*[>≥]/.test(s)) return { low: Number.parseFloat(nums[0]) };
  if (nums.length >= 2) {
    return { low: Number.parseFloat(nums[0]), high: Number.parseFloat(nums[1]) };
  }
  return {};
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
 * Normalise a printed unit, repairing the whitespace that positional text
 * reconstruction inserts inside a compound unit. Indian haematology units in
 * particular ("Lakhs/cumm", "Millions/cumm", "cells/cumm") are frequently
 * rendered as "Lakhs/ cumm" or "Lakhs / cumm" when "cumm" is a separately
 * positioned token — collapsing whitespace AROUND the slash restores the unit
 * the lab actually printed, without inventing or converting anything. Also
 * collapses any doubled inner spaces. Never changes a single-token unit.
 */
export function normalizeUnit(unit: string | null | undefined): string {
  return (unit ?? "")
    .replace(/\s*\/\s*/g, "/") // "Lakhs/ cumm" | "Lakhs / cumm" → "Lakhs/cumm"
    .replace(/\s{2,}/g, " ")
    .trim();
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
  const cleanUnit = normalizeUnit(unit);
  return {
    rawName: rawName.trim(),
    rawValue: (rawValue ?? "").trim(),
    unit: cleanUnit,
    printedRangeLow: range.low,
    printedRangeHigh: range.high,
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
const LINE_RE =
  /^([A-Za-z][A-Za-z0-9 ()/.\-]{1,50}?)[\s:]+(-?\d+(?:\.\d+)?)\s*((?:[A-Za-zµ%/][A-Za-zµ%/.]*)(?:\s+[A-Za-zµ%/][A-Za-zµ%/.]*){0,2})?\s*([\d.]+\s*[-–]\s*[\d.]+)?/;

function extractFromRawText(ocr: OcrResult): CandidateRow[] {
  const rows: CandidateRow[] = [];
  const lines = (ocr.rawText ?? "").split(/\r?\n/);
  lines.forEach((line, i) => {
    const m = line.match(LINE_RE);
    if (!m) return;
    const [, name, value, unit, range] = m;
    if (!name.trim()) return;
    rows.push(
      buildRow(name, value, unit ?? "", range ?? "", ocr.avgConfidence, `rawText:line:${i}`),
    );
  });
  return rows;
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
