/**
 * tests/extraction-ranges.test.ts — EXTRACTION Phase 2 (F-MODE 3): the unspaced
 * hyphen range "1.5-4.0" must parse identically to the spaced "3.8 - 4.8", and a
 * hyphen inside a parameter NAME ("Glucose - Fasting") must never be read as a
 * range separator (rule 2.2 — digits both sides = range; text = name).
 */
import { describe, it, expect } from "vitest";
import { parseRange, extractCandidateRows } from "@/lib/pipeline/extract";
import type { OcrResult } from "@/lib/types";

const ocrFrom = (text: string): OcrResult => ({
  rawText: text,
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});
const one = (text: string) => {
  const rows = extractCandidateRows(ocrFrom(text));
  expect(rows.length).toBe(1);
  return rows[0];
};

describe("Phase 2 — positive: unspaced hyphen parses like spaced", () => {
  it("'1.5-4.0' and '70-100' parse, and the spaced '3.8 - 4.8' still parses (E2)", () => {
    expect(parseRange("1.5-4.0")).toEqual({ low: 1.5, high: 4.0 });
    expect(parseRange("70-100")).toEqual({ low: 70, high: 100 });
    expect(parseRange("3.8 - 4.8")).toEqual({ low: 3.8, high: 4.8 });
  });

  it("Glucose (F-MODE 3): inline '122 mg/dL 70-100' → range 70–100", () => {
    const r = one("Glucose - Fasting\n122 mg/dL 70-100");
    expect(r.rawValue).toBe("122");
    expect(r.unit).toBe("mg/dL");
    expect(r.printedRangeLow).toBe(70);
    expect(r.printedRangeHigh).toBe(100);
  });
});

describe("Phase 2 — negative (critical): a name hyphen is not a range", () => {
  it("'Glucose - Fasting' keeps its hyphenated name; the range is only 70–100", () => {
    const r = one("Glucose - Fasting\n122 mg/dL 70-100");
    expect(r.rawName).toBe("Glucose - Fasting");
    // The name's hyphen did not corrupt the value or the range.
    expect(r.printedRangeLow).toBe(70);
    expect(r.printedRangeHigh).toBe(100);
  });

  it("a bare hyphenated name with no digits yields no range", () => {
    // "Cholesterol - Total" as range text is text-flanked → no numeric range.
    expect(parseRange("Cholesterol - Total")).toEqual({});
  });
});

describe("Phase 2 — edge: asymmetric spacing and negative bounds", () => {
  it("'1.5 -4.0' (space before only) parses", () => {
    expect(parseRange("1.5 -4.0")).toEqual({ low: 1.5, high: 4.0 });
  });
  it("'1.5- 4.0' (space after only) parses", () => {
    expect(parseRange("1.5- 4.0")).toEqual({ low: 1.5, high: 4.0 });
  });
  it("a negative lower bound '-1.5 - 4.0' parses to low -1.5, high 4.0 (rare but real)", () => {
    expect(parseRange("-1.5 - 4.0")).toEqual({ low: -1.5, high: 4.0 });
  });
});
