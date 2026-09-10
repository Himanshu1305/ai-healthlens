/**
 * tests/session3-questions.test.ts — Session 3 Task 8. Doctor questions lead with
 * the patient's experience, not the number: no unit/value in any question, plain
 * descriptions for combinations, non-prescriptive, and capped at the top 6.
 */
import { describe, it, expect } from "vitest";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";

const flat = (gs: { questions: string[] }[]) => gs.flatMap((g) => g.questions);
const P = (canonical: string, value: number, unit: string, flag: string, lo: number, hi: number): EngineParam => ({
  canonical, value, unit, flag, refLow: lo, refHigh: hi,
});

// A measurement = a number immediately followed by a clinical unit. The parameter
// NAME may contain a digit (HbA1c, B12); that is not a measurement.
const MEASUREMENT = /\d+(\.\d+)?\s*(%|mg\/dL|g\/dL|pg\/mL|ng\/mL|fL|mIU|µIU|mmol|IU\/L)/;

describe("Task 8 — patient-perspective doctor questions", () => {
  it("the combination connection question carries no unit and describes the parameters plainly", () => {
    const qs = flat(
      generateReportQuestions([
        P("Ferritin", 8, "ng/mL", "low", 30, 300),
        P("Hemoglobin", 9, "g/dL", "low", 12, 16),
      ]),
    );
    const connect = qs.find((q) => /came back flagged together/.test(q));
    expect(connect).toBeTruthy();
    expect(MEASUREMENT.test(connect!), connect).toBe(false);
    expect(connect).toMatch(/iron|red-cell|blood count|markers/i); // plain description
  });

  it("no question anywhere contains a measurement (unit + number)", () => {
    const qs = flat(
      generateReportQuestions(
        [
          P("Hemoglobin", 9, "g/dL", "low", 12, 16),
          P("MCV", 70, "fL", "low", 80, 100),
          P("LDL Cholesterol", 160, "mg/dL", "high", 0, 100),
          P("HbA1c", 8, "%", "high", 4, 5.6),
          P("Fasting Glucose", 140, "mg/dL", "high", 70, 100),
        ],
        { sex: "Female", ageBand: "40-49" },
      ),
    );
    for (const q of qs) expect(MEASUREMENT.test(q), q).toBe(false);
  });

  it("negative: no prescriptive question, drug name or dose", () => {
    const qs = flat(
      generateReportQuestions([P("Ferritin", 8, "ng/mL", "low", 30, 300), P("TSH", 6, "mIU/L", "high", 0.4, 4)]),
    ).join("  ");
    expect(/\bshould I take\b|\byou should\b|\bstart taking\b/i.test(qs)).toBe(false);
    expect(/\b(statin|metformin|insulin|levothyroxine)\b/i.test(qs)).toBe(false);
    expect(/\b\d+\s*mg(?![/A-Za-z])/i.test(qs)).toBe(false); // a dose like "500 mg"
  });

  it("edge: a report with 10 flagged parameters generates at most 6 questions", () => {
    const many: EngineParam[] = Array.from({ length: 10 }, (_, i) =>
      P(`P${i}`, 100 + i, "u", "high", 0, 10),
    );
    const groups = generateReportQuestions(many);
    expect(flat(groups).length).toBeLessThanOrEqual(6);
  });

  it("an individual flagged parameter leads with the experience, not the value", () => {
    const qs = flat(generateReportQuestions([P("Ferritin", 8, "ng/mL", "low", 30, 300)]));
    const ferr = qs.find((q) => /iron store/i.test(q));
    expect(ferr).toBeTruthy();
    expect(ferr).toMatch(/came back.*below range/);
    expect(MEASUREMENT.test(ferr!)).toBe(false);
  });
});
