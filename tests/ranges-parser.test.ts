/**
 * tests/ranges-parser.test.ts — RANGES Phase 2: banded / bounded / en-dash range
 * parsing. The desirable band becomes ref_low/ref_high; the full text is kept in
 * printedRangeText (→ ref_text). Simple ranges must keep working (R6); nothing is
 * ever invented (R3).
 */
import { describe, it, expect } from "vitest";
import { parseRange, extractCandidateRows } from "@/lib/pipeline/extract";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import type { OcrResult } from "@/lib/types";

const ocrFrom = (lines: string[]): OcrResult => ({
  rawText: lines.join("\n"),
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});

describe("Phase 2 — positive: every format + the founder's five real parameters", () => {
  it("upper bound / lower bound / en-dash / simple all parse", () => {
    expect(parseRange("< 200")).toEqual({ high: 200 });
    expect(parseRange("<150")).toEqual({ high: 150 });
    expect(parseRange(">= 240")).toEqual({ low: 240 });
    expect(parseRange(">/= 240")).toEqual({ low: 240 });
    expect(parseRange("200–239")).toEqual({ low: 200, high: 239 });
    expect(parseRange("3.5 - 8.5")).toEqual({ low: 3.5, high: 8.5 });
  });

  it("multi-tier banded ranges parse to the DESIRABLE band", () => {
    expect(parseRange("Low (desirable): < 200 Moderate (borderline): 200–239 High: >/= 240")).toEqual({ high: 200 });
    expect(parseRange("Normal: <150, Borderline: 150 - 199, High: 200-499, Very High >=500")).toEqual({ high: 150 });
    expect(parseRange("High risk <40 mg/dL Low risk >=40 mg/dL")).toEqual({ low: 40 });
    expect(parseRange("Desirable: <100 Above desirable: 100 - 129 Borderline high: 130 - 159")).toEqual({ high: 100 });
  });

  it("the founder's five parameters extract with the right range, unit and flag", () => {
    const rows = extractCandidateRows(ocrFrom([
      "Cholesterol - Total   164 mg/dL   Low (desirable): < 200 Moderate (borderline): 200–239 mg/dL High: >/= 240 mg/dL",
      "Triglycerides   83 mg/dL   Normal: <150, Borderline: 150 - 199, High: 200-499, Very High >=500",
      "Cholesterol - HDL   26 mg/dL   High risk <40 mg/dL Low risk >=40 mg/dL",
      "Cholesterol - LDL   121 mg/dl   Desirable: <100 Above desirable: 100 - 129",
      "Uric Acid   4.4 mg/dL   3.5 - 8.5",
    ]));
    const by = Object.fromEntries(rows.map((r) => [r.rawName, r]));
    const flag = (n: string) => flagFromBounds(Number(by[n].rawValue), by[n].printedRangeLow ?? null, by[n].printedRangeHigh ?? null);

    expect(by["Cholesterol - Total"].printedRangeHigh).toBe(200);
    expect(by["Cholesterol - Total"].unit).toBe("mg/dL"); // no band label leaked
    expect(flag("Cholesterol - Total")).toBe("normal"); // 164 is desirable, NOT Low
    expect(by["Triglycerides"].printedRangeHigh).toBe(150);
    expect(flag("Triglycerides")).toBe("normal");
    expect(by["Cholesterol - HDL"].printedRangeLow).toBe(40);
    expect(by["Cholesterol - LDL"].printedRangeHigh).toBe(100);
    expect(by["Uric Acid"].printedRangeLow).toBe(3.5);
    expect(by["Uric Acid"].printedRangeHigh).toBe(8.5);
  });

  it("printedRangeText retains the FULL banded text (→ ref_text)", () => {
    const [r] = extractCandidateRows(ocrFrom([
      "Cholesterol - Total   164 mg/dL   Low (desirable): < 200 Moderate (borderline): 200–239 High: >/= 240",
    ]));
    expect(r.printedRangeText).toContain("Low (desirable): < 200");
    expect(r.printedRangeText).toContain("High: >/= 240");
  });
});

describe("Phase 2 — negative (critical)", () => {
  it("a simple min–max range still parses (R6)", () => {
    expect(parseRange("13-17")).toEqual({ low: 13, high: 17 });
    expect(parseRange("3.5 - 8.5")).toEqual({ low: 3.5, high: 8.5 });
    expect(parseRange("0.3 - 1.2")).toEqual({ low: 0.3, high: 1.2 });
  });
  it("no range is invented when the text is unparseable (R3)", () => {
    expect(parseRange("see comment")).toEqual({});
    expect(parseRange("refer to clinician")).toEqual({});
    expect(parseRange("")).toEqual({});
    expect(parseRange(null)).toEqual({});
  });
  it("a banded range with NO identifiable target band parses as no range, not a guess", () => {
    expect(parseRange("High: >=240 Very high: >=500")).toEqual({});
    expect(parseRange("Borderline: 200-239 High: >=240")).toEqual({});
  });
  it("a range with units mixed in parses the number correctly", () => {
    expect(parseRange("< 200 mg/dL")).toEqual({ high: 200 });
    expect(parseRange("3.5 - 8.5 mg/dL")).toEqual({ low: 3.5, high: 8.5 });
  });
});

describe("Phase 2 — edge", () => {
  it("en-dash, em-dash and hyphen parse identically", () => {
    expect(parseRange("200–239")).toEqual(parseRange("200-239"));
    expect(parseRange("200—239")).toEqual(parseRange("200-239"));
  });
  it(">/= and >= (and </= and <=) parse identically", () => {
    expect(parseRange(">/= 240")).toEqual(parseRange(">= 240"));
    expect(parseRange("</= 5")).toEqual(parseRange("<= 5"));
    expect(parseRange("≥ 40")).toEqual(parseRange(">= 40"));
  });
  it("the bands printed WORST-first still resolve to the desirable band", () => {
    expect(parseRange("Very high: >=190 High: 160-189 Borderline high: 130-159 Desirable: <100")).toEqual({ high: 100 });
  });
  it("a value with a range but no unit still extracts the range", () => {
    const [r] = extractCandidateRows(ocrFrom(["Ferritin 45 30-400"]));
    expect(r.printedRangeLow).toBe(30);
    expect(r.printedRangeHigh).toBe(400);
  });
  it("a compound unit split by OCR whitespace is preserved (Lakhs/ cumm)", () => {
    const [r] = extractCandidateRows(ocrFrom(["Platelet Count 1.61 Lakhs/ cumm 1.5 - 4.0"]));
    expect(r.unit).toBe("Lakhs/cumm");
    expect(r.printedRangeLow).toBe(1.5);
    expect(r.printedRangeHigh).toBe(4);
  });
});
