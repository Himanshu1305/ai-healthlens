/**
 * tests/extraction-vision-parity.test.ts — EXTRACTION Phase 5: the vision (photo)
 * path must behave IDENTICALLY to the PDF path (E4). Gemini transcribes the report
 * into structured rows; those rows go through the SAME unit normalisation and range
 * parsing. A unit that parses from a PDF parses from a photo; the interpretation
 * table is suppressed on vision-transcribed text too.
 */
import { describe, it, expect } from "vitest";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { parseVisionResponse } from "@/supabase/functions/_shared/vision-extract";
import type { OcrResult } from "@/lib/types";

const ocrFrom = (text: string): OcrResult => ({
  rawText: text,
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});

const pdfRow = (text: string) => {
  const rows = extractCandidateRows(ocrFrom(text));
  expect(rows.length).toBe(1);
  return rows[0];
};
const visionRow = (row: { name: string; value: string; unit: string; reference_range: string }) => {
  const r = parseVisionResponse(JSON.stringify({ rows: [{ ...row, unreadable: false }] }));
  expect(r.ok, "vision parse").toBe(true);
  if (!r.ok) throw new Error("unreachable");
  return r.value.rows[0];
};

// Each case: the PDF vertical text AND the vision structured row (with the slightly
// different whitespace a photo transcription produces). Both must agree.
const CASES = [
  {
    id: "RBC",
    pdf: "RBC COUNT\n4.31 Millions/\ncumm\n3.8 - 4.8",
    vision: { name: "RBC COUNT", value: "4.31", unit: "Millions/ cumm", reference_range: "3.8 - 4.8" },
    unit: "Millions/cumm", low: 3.8, high: 4.8,
  },
  {
    id: "Platelet",
    pdf: "Platelet Count\n4.73 Lakhs/\ncumm\n1.5-4.0",
    vision: { name: "Platelet Count", value: "4.73", unit: "Lakhs /cumm", reference_range: "1.5 -4.0" },
    unit: "Lakhs/cumm", low: 1.5, high: 4.0,
  },
  {
    id: "Glucose",
    pdf: "Glucose - Fasting\n122 mg/dL 70-100",
    vision: { name: "Glucose - Fasting", value: "122", unit: "mg/dL", reference_range: "70-100" },
    unit: "mg/dL", low: 70, high: 100,
  },
  {
    id: "HbA1c",
    pdf: "Hemoglobin A1c\n6.6 % 0-5.7\nInterpretation of Results\n< 5.7 : Normal\n5.7 - 6.4 : Prediabetes\n>=6.5 : Diabetes",
    vision: {
      name: "Hemoglobin A1c", value: "6.6", unit: "%",
      reference_range: "0-5.7 Interpretation of Results < 5.7 : Normal 5.7-6.4 : Prediabetes >=6.5 : Diabetes",
    },
    unit: "%", low: 0, high: 5.7,
  },
];

describe("Phase 5 — positive: both paths agree on unit + range", () => {
  for (const c of CASES) {
    it(`${c.id}: PDF and vision produce the same unit and range`, () => {
      const p = pdfRow(c.pdf);
      const v = visionRow(c.vision);
      // Absolute expectation.
      expect(v.unit).toBe(c.unit);
      expect(v.printedRangeLow).toBe(c.low);
      expect(v.printedRangeHigh).toBe(c.high);
      // Parity between the two paths.
      expect(v.unit).toBe(p.unit);
      expect(v.printedRangeLow).toBe(p.printedRangeLow ?? null);
      expect(v.printedRangeHigh).toBe(p.printedRangeHigh ?? null);
    });
  }
});

describe("Phase 5 — negative", () => {
  it("an Indian unit that parses from PDF also parses (canonically) from vision output", () => {
    expect(visionRow({ name: "WBC", value: "9000", unit: "cells/ cumm", reference_range: "4000-11000" }).unit)
      .toBe("cells/cumm");
    expect(visionRow({ name: "Platelet", value: "2.5", unit: "mill/cumm", reference_range: "1.5-4.0" }).unit)
      .toBe("Millions/cumm");
  });

  it("the interpretation table suppression fires on vision-transcribed text (range = 0-5.7)", () => {
    const v = visionRow({
      name: "Hemoglobin A1c", value: "6.6", unit: "%",
      reference_range: "0-5.7 Interpretation of Results < 5.7 : Normal",
    });
    expect(v.printedRangeLow).toBe(0);
    expect(v.printedRangeHigh).toBe(5.7);
  });
});
