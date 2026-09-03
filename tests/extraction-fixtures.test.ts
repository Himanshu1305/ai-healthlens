/**
 * tests/extraction-fixtures.test.ts — EXTRACTION Phase 6: the MANDATORY fixture
 * suite, verbatim from prompts/EXTRACTION.md (line breaks included). Every fixture
 * — the four failure modes AND the three RANGES regressions — must produce the
 * expected value / unit / ref_low / ref_high through the real extraction path, and
 * the computed flag must match the printed range (frozen flagging path).
 */
import { describe, it, expect } from "vitest";
import { extractCandidateRows } from "@/lib/pipeline/extract";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import type { OcrResult } from "@/lib/types";

const ocrFrom = (text: string): OcrResult => ({
  rawText: text,
  pages: [{ pageNumber: 1, tables: [], formFields: [] }],
  avgConfidence: 0.9,
});

interface Fixture {
  id: string;
  text: string;
  expected: { value: number; unit: string; ref_low: number | null; ref_high: number | null };
  expectedFlag: string;
}

const FIXTURES: Fixture[] = [
  // F-MODE 1 + 2: split unit, Indian unit
  { id: "RBC", text: "RBC COUNT\n4.31 Millions/\ncumm\n3.8 - 4.8",
    expected: { value: 4.31, unit: "Millions/cumm", ref_low: 3.8, ref_high: 4.8 }, expectedFlag: "normal" },
  // F-MODE 2 + 3: Lakhs, unspaced hyphen
  { id: "Platelet", text: "Platelet Count\n4.73 Lakhs/\ncumm\n1.5-4.0",
    expected: { value: 4.73, unit: "Lakhs/cumm", ref_low: 1.5, ref_high: 4.0 }, expectedFlag: "high" },
  // F-MODE 3: unspaced hyphen, inline range
  { id: "Glucose", text: "Glucose - Fasting\n122 mg/dL 70-100",
    expected: { value: 122, unit: "mg/dL", ref_low: 70, ref_high: 100 }, expectedFlag: "high" },
  // F-MODE 4: interpretation table after range
  { id: "HbA1c", text:
      "Hemoglobin A1c\n6.6 % 0-5.7\n" +
      "Interpretation of Results\nResult (%) Interpretation\n" +
      "< 5.7 (<39 mmol/mol) : Normal\n5.7 - 6.4 (39-47 mmol/mol) : Prediabetes\n>=6.5 (48 mmol/mol) : Diabetes",
    expected: { value: 6.6, unit: "%", ref_low: 0, ref_high: 5.7 }, expectedFlag: "high" },
  // REGRESSION: RANGES fixes must still work (multi-line form)
  { id: "Uric Acid", text: "Uric Acid\n4.4 mg/dL\n3.5 - 8.5",
    expected: { value: 4.4, unit: "mg/dL", ref_low: 3.5, ref_high: 8.5 }, expectedFlag: "normal" },
  { id: "Total Cholesterol", text: "Total Cholesterol\n164 mg/dL\nLow (desirable): < 200\nModerate: 200-239\nHigh: >=240",
    expected: { value: 164, unit: "mg/dL", ref_low: null, ref_high: 200 }, expectedFlag: "normal" },
  { id: "Triglycerides", text: "Triglycerides\n83 mg/dL\nNormal: <150, Borderline: 150-199",
    expected: { value: 83, unit: "mg/dL", ref_low: null, ref_high: 150 }, expectedFlag: "normal" },
];

describe("Phase 6 — the full mandatory fixture suite", () => {
  for (const f of FIXTURES) {
    it(`${f.id} → value ${f.expected.value}, unit ${f.expected.unit}, range ${f.expected.ref_low ?? "—"}–${f.expected.ref_high ?? "—"}`, () => {
      const rows = extractCandidateRows(ocrFrom(f.text));
      expect(rows.length, `${f.id}: exactly one parameter row`).toBe(1);
      const r = rows[0];
      const low = r.printedRangeLow ?? null;
      const high = r.printedRangeHigh ?? null;
      const flag = flagFromBounds(Number(r.rawValue), low, high);

      // eslint-disable-next-line no-console
      console.log(
        `[FIXTURE] ${f.id.padEnd(18)} value=${r.rawValue.padEnd(5)} unit=${(r.unit || "—").padEnd(14)} ` +
        `ref_low=${String(low).padEnd(5)} ref_high=${String(high).padEnd(5)} flag=${flag.padEnd(8)} ` +
        `ref_text="${(r.printedRangeText ?? "").slice(0, 60)}"`,
      );

      expect(Number(r.rawValue), "value").toBe(f.expected.value);
      expect(r.unit, "unit").toBe(f.expected.unit);
      expect(low, "ref_low").toBe(f.expected.ref_low);
      expect(high, "ref_high").toBe(f.expected.ref_high);
      expect(flag, "flag").toBe(f.expectedFlag);
    });
  }
});
