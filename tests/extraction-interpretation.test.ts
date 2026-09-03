/**
 * tests/extraction-interpretation.test.ts — EXTRACTION Phase 3 (F-MODE 4): an
 * interpretation table printed after the value+range ("< 5.7: Normal · 5.7-6.4:
 * Prediabetes · >=6.5: Diabetes") is METADATA. The range is the "0-5.7" on the
 * value line; the table is stored in ref_text for display, never parsed as the
 * range and never turned into standalone parameters or flags.
 */
import { describe, it, expect } from "vitest";
import { parseRange, extractCandidateRows } from "@/lib/pipeline/extract";
import type { OcrResult } from "@/lib/types";

const ocrFrom = (text: string): OcrResult => ({
  rawText: text,
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});

const HBA1C =
  "Hemoglobin A1c\nMethod: HPLC\n6.6 % 0-5.7\n" +
  "Interpretation of Results\nResult (%) Interpretation\n" +
  "< 5.7 (<39 mmol/mol) : Normal\n" +
  "5.7 - 6.4 (39-47 mmol/mol) : Prediabetes\n" +
  ">=6.5 (48 mmol/mol) : Diabetes";

describe("Phase 3 — positive", () => {
  it("HbA1c parses 0-5.7 (the printed range), not the interpretation table", () => {
    const rows = extractCandidateRows(ocrFrom(HBA1C));
    expect(rows.length).toBe(1);
    const r = rows[0];
    expect(r.rawValue).toBe("6.6");
    expect(r.unit).toBe("%");
    expect(r.printedRangeLow).toBe(0);
    expect(r.printedRangeHigh).toBe(5.7);
  });

  it("the full interpretation text is kept in ref_text (printedRangeText)", () => {
    const [r] = extractCandidateRows(ocrFrom(HBA1C));
    expect(r.printedRangeText).toContain("0-5.7");
    expect(r.printedRangeText).toMatch(/Normal/);
    expect(r.printedRangeText).toMatch(/Prediabetes/);
    expect(r.printedRangeText).toMatch(/Diabetes/);
  });
});

describe("Phase 3 — negative (critical)", () => {
  it("the range is NOT taken from the interpretation table (ref_high is 5.7)", () => {
    const [r] = extractCandidateRows(ocrFrom(HBA1C));
    expect(r.printedRangeHigh).toBe(5.7);
    expect(r.printedRangeHigh).not.toBe(6.4); // not the prediabetes band bound
    expect(r.printedRangeHigh).not.toBe(6.5); // not the diabetes band bound
  });

  it("no interpretation-table ROW becomes a standalone parameter", () => {
    const rows = extractCandidateRows(ocrFrom(HBA1C));
    const names = rows.map((r) => r.rawName.toLowerCase());
    expect(names).not.toContain("normal");
    expect(names).not.toContain("prediabetes");
    expect(names).not.toContain("diabetes");
    expect(names).not.toContain("result");
  });

  it("the interpretation suppression applies to the vision path too (marker in range text)", () => {
    // Gemini can transcribe the whole table into reference_range — parseRange must
    // cut at the marker and keep only the printed range.
    expect(
      parseRange("0-5.7 Interpretation of Results < 5.7 : Normal 5.7-6.4 : Prediabetes >=6.5 : Diabetes"),
    ).toEqual({ low: 0, high: 5.7 });
  });
});

describe("Phase 3 — edge", () => {
  it("an interpretation table with NO printed range above it gets no range (E3)", () => {
    const [r] = extractCandidateRows(
      ocrFrom("Hemoglobin A1c\n6.6 %\nInterpretation of Results\n< 5.7 : Normal\n5.7 - 6.4 : Prediabetes"),
    );
    expect(r.rawValue).toBe("6.6");
    expect(r.printedRangeLow).toBeUndefined();
    expect(r.printedRangeHigh).toBeUndefined();
    expect(r.qualityFlags).toContain("missing_range");
  });

  it("a two-band table still suppresses (range from the value line only)", () => {
    const [r] = extractCandidateRows(
      ocrFrom("Hemoglobin A1c\n6.6 % 0-5.7\nInterpretation of Results\n< 5.7 : Normal\n>=5.7 : High"),
    );
    expect(r.printedRangeHigh).toBe(5.7);
  });

  it("a table where the Normal band is not first is still not used as the range", () => {
    const [r] = extractCandidateRows(
      ocrFrom("Hemoglobin A1c\n6.6 % 0-5.7\nInterpretation of Results\n>=6.5 : Diabetes\n5.7-6.4 : Prediabetes\n< 5.7 : Normal"),
    );
    expect(r.printedRangeLow).toBe(0);
    expect(r.printedRangeHigh).toBe(5.7);
  });
});
