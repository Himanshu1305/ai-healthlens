/**
 * tests/overnight2-medplus-extraction.test.ts — OVERNIGHT2 Task 25. A synthetic,
 * SINGLE-DOCUMENT MedPlus report (the exact format from the EXTRACTION session — all
 * four parameters in one OCR blob, HbA1c followed by its interpretation table) run
 * through the SAME extractCandidateRows + frozen flagging path the deployed Edge
 * Function (v13) bundles. Confirms each parameter parses with the correct unit,
 * printed range and flag, with NO cross-contamination and NO phantom ranges/flags
 * from the interpretation table.
 *
 * Live cross-check: the deployed function's own output in report_parameters shows
 * 'Hemoglobin A1c 6.6 % 0-5.7 high' and 'Glucose - Fasting 122 mg/dL 70-100 high'
 * — the same values this fixture asserts.
 */
import { describe, it, expect } from "vitest";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import type { OcrResult } from "@/lib/types";

// One realistic MedPlus page: vertical split units (F1), Lakhs/Millions (F2),
// unspaced hyphen ranges (F3), and an HbA1c interpretation table (F4).
const MEDPLUS_DOC = [
  "MedPlus Diagnostics",
  "Name : HIMANSHU DIXIT   Lab No : 2024/0912",
  "",
  "RBC COUNT",
  "4.31 Millions/",
  "cumm",
  "3.8 - 4.8",
  "",
  "Platelet Count",
  "4.73 Lakhs/",
  "cumm",
  "1.5-4.0",
  "",
  "Glucose - Fasting",
  "122 mg/dL 70-100",
  "",
  "Hemoglobin A1c",
  "6.6 % 0-5.7",
  "Interpretation of Results",
  "Result (%) Interpretation",
  "< 5.7 (<39 mmol/mol) : Normal",
  "5.7 - 6.4 (39-47 mmol/mol) : Prediabetes",
  ">=6.5 (48 mmol/mol) : Diabetes",
].join("\n");

const ocrFrom = (text: string): OcrResult => ({
  rawText: text,
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});

interface Expected {
  match: RegExp;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: string;
}

const EXPECTED: Expected[] = [
  { match: /^RBC/i, value: 4.31, unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8, flag: "normal" },
  { match: /platelet/i, value: 4.73, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4.0, flag: "high" },
  { match: /glucose/i, value: 122, unit: "mg/dL", refLow: 70, refHigh: 100, flag: "high" },
  { match: /a1c/i, value: 6.6, unit: "%", refLow: 0, refHigh: 5.7, flag: "high" },
];

describe("OVERNIGHT2 Task 25 — the synthetic MedPlus document parses correctly", () => {
  const rows = extractCandidateRows(ocrFrom(MEDPLUS_DOC));

  for (const e of EXPECTED) {
    it(`${e.match} → ${e.value} ${e.unit} ${e.refLow}-${e.refHigh} flag ${e.flag}`, () => {
      const r = rows.find((x) => e.match.test(x.rawName));
      expect(r, `row for ${e.match}`).toBeTruthy();
      expect(Number(r!.rawValue)).toBe(e.value);
      expect(r!.unit).toBe(e.unit);
      const low = r!.printedRangeLow ?? null;
      const high = r!.printedRangeHigh ?? null;
      expect(low, "ref_low").toBe(e.refLow);
      expect(high, "ref_high").toBe(e.refHigh);
      expect(flagFromBounds(Number(r!.rawValue), low, high), "flag").toBe(e.flag);
    });
  }

  it("HbA1c takes the printed 0-5.7 range, NEVER the interpretation table's 5.7/6.4/6.5", () => {
    const a1c = rows.find((x) => /a1c/i.test(x.rawName))!;
    expect(a1c.printedRangeLow).toBe(0);
    expect(a1c.printedRangeHigh).toBe(5.7);
    // The interpretation thresholds must not have leaked in as the range.
    expect([a1c.printedRangeLow, a1c.printedRangeHigh]).not.toContain(6.4);
    expect([a1c.printedRangeLow, a1c.printedRangeHigh]).not.toContain(6.5);
  });

  it("the interpretation table does not spawn phantom parameter rows", () => {
    // No row should be created from an interpretation line like "< 5.7 … Normal".
    const phantom = rows.filter((r) => /interpretation|prediabetes|diabetes|mmol\/mol/i.test(r.rawName));
    expect(phantom, phantom.map((p) => p.rawName).join(" | ")).toEqual([]);
  });
});
