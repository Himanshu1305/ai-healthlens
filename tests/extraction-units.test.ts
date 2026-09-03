/**
 * tests/extraction-units.test.ts — EXTRACTION Phase 1 (F-MODE 1 + 2): join a unit
 * split across two text runs ("Millions/" + "cumm"), and canonicalise the Indian
 * haematology units. Built from the founder's verbatim Medplus text (line breaks
 * included) — not an approximation.
 */
import { describe, it, expect } from "vitest";
import {
  joinContinuationLines,
  normalizeUnit,
  extractCandidateRows,
} from "@/lib/pipeline/extract";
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

describe("Phase 1 — positive: split units join, Indian units canonicalise", () => {
  it("joins 'Millions/' + 'cumm' and 'Lakhs/' + 'cumm'", () => {
    expect(joinContinuationLines(["4.31 Millions/", "cumm"])).toEqual(["4.31 Millions/cumm"]);
    expect(joinContinuationLines(["4.73 Lakhs/", "cumm"])).toEqual(["4.73 Lakhs/cumm"]);
  });

  it("RBC (F-MODE 1+2): '4.31 Millions/\\ncumm' → value 4.31, unit Millions/cumm, range 3.8–4.8", () => {
    const r = one("RBC COUNT\nMethod: HD focussed DC Detection\n4.31 Millions/\ncumm\n3.8 - 4.8");
    expect(r.rawName).toBe("RBC COUNT");
    expect(r.rawValue).toBe("4.31");
    expect(r.unit).toBe("Millions/cumm");
    expect(r.printedRangeLow).toBe(3.8);
    expect(r.printedRangeHigh).toBe(4.8);
  });

  it("Platelet (F-MODE 2): '4.73 Lakhs/\\ncumm' → value 4.73, unit Lakhs/cumm", () => {
    const r = one("Platelet Count\nMethod: HD focussed DC Detection\n4.73 Lakhs/\ncumm\n1.5-4.0");
    expect(r.rawValue).toBe("4.73");
    expect(r.unit).toBe("Lakhs/cumm");
  });

  it("normaliser canonicalises every Indian-unit variant", () => {
    expect(normalizeUnit("million/cumm")).toBe("Millions/cumm");
    expect(normalizeUnit("Mill/cumm")).toBe("Millions/cumm");
    expect(normalizeUnit("Millions/ cumm")).toBe("Millions/cumm");
    expect(normalizeUnit("lakh/cumm")).toBe("Lakhs/cumm");
    expect(normalizeUnit("L/cumm")).toBe("Lakhs/cumm"); // haematology context
    expect(normalizeUnit("cells/cumm")).toBe("cells/cumm");
    expect(normalizeUnit("K/cumm")).toBe("K/cumm");
    // A non-Indian unit is untouched.
    expect(normalizeUnit("mg/dL")).toBe("mg/dL");
  });
});

describe("Phase 1 — negative (critical): the join must not over-fire", () => {
  it("a fraction range '70 /' + '100' is NOT joined (next line has digits)", () => {
    expect(joinContinuationLines(["70 /", "100"])).toEqual(["70 /", "100"]);
  });

  it("a normal two-line parameter (no trailing / or -) is NOT joined", () => {
    expect(joinContinuationLines(["Hemoglobin", "14.2 g/dL"])).toEqual(["Hemoglobin", "14.2 g/dL"]);
  });

  it("a Method line ending in a slash is NOT joined to the next line", () => {
    expect(joinContinuationLines(["Method: HD focussed DC/", "Detection"])).toEqual([
      "Method: HD focussed DC/",
      "Detection",
    ]);
  });
});

describe("Phase 1 — edge", () => {
  it("space before the slash: 'Millions /cumm' still parses to Millions/cumm", () => {
    const r = one("RBC COUNT\n4.31 Millions /cumm\n3.8 - 4.8");
    expect(r.unit).toBe("Millions/cumm");
  });

  it("all-caps continuation 'millions/' + 'CUMM' → canonical Millions/cumm", () => {
    expect(joinContinuationLines(["4.2 millions/", "CUMM"])).toEqual(["4.2 millions/CUMM"]);
    expect(normalizeUnit("millions/CUMM")).toBe("Millions/cumm");
  });

  it("a method line's slash is left alone while a real unit split still joins", () => {
    const joined = joinContinuationLines([
      "Method: Calculated from A/",
      "B",
      "4.31 Millions/",
      "cumm",
    ]);
    expect(joined).toContain("4.31 Millions/cumm");
    expect(joined).toContain("Method: Calculated from A/");
  });
});
