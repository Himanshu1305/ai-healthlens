import { describe, it, expect } from "vitest";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
  type PriorReport,
} from "@/lib/questions/generate";
import { questionViolations } from "@/lib/content/plain-language";

function flat(groups: ReturnType<typeof generateReportQuestions>): string[] {
  return groups.flatMap((g) => g.questions);
}

const P = (
  canonical: string,
  value: number,
  unit: string,
  flag: string,
  refLow: number | null = null,
  refHigh: number | null = null,
): EngineParam => ({ canonical, value, unit, flag, refLow, refHigh });

describe("day7 question engine — cross-parameter combinations (positive)", () => {
  it("low B12 + high MCV generates a plain-language combination question, NO numbers (Session 3 Task 8)", () => {
    const groups = generateReportQuestions([
      P("Vitamin B12", 150, "pg/mL", "low", 200, 900),
      P("MCV", 104, "fL", "high", 80, 100),
    ]);
    // The connection question describes what came back flagged together, in plain
    // words (the rule's groupLabel), never the values.
    const q = flat(groups).find((x) => /came back flagged together/.test(x));
    expect(q).toBeTruthy();
    expect(q).toMatch(/vitamin B12 and red-cell size/);
    // No value or unit (the parameter NAME "B12" is fine; a measurement is not).
    expect(q).not.toMatch(/\d+(\.\d+)?\s*(pg\/mL|fL|mg\/dL|g\/dL)/);
    expect(q).not.toContain("150");
    expect(q).not.toContain("104");
  });

  it("a combination rule does NOT fire when only one of its parameters is flagged", () => {
    const groups = generateReportQuestions([
      P("Vitamin B12", 150, "pg/mL", "low", 200, 900),
      P("MCV", 90, "fL", "normal", 80, 100),
    ]);
    expect(flat(groups).some((x) => /larger than usual/.test(x))).toBe(false);
  });
});

describe("day7 question engine — cross-report change (finding 12)", () => {
  it("generateReportQuestions no longer reads changed VALUES back to the doctor", () => {
    const prior: PriorReport[] = [
      { label: "my last report", params: [{ canonical: "LDL Cholesterol", value: 118, unit: "mg/dL" }] },
    ];
    const groups = generateReportQuestions(
      [P("LDL Cholesterol", 148, "mg/dL", "high", 0, 130)],
      { priorReports: prior },
    );
    // Finding 12: the value-restating "changed from A to B — what would you
    // suggest?" is removed from the single-report set (report-reading).
    expect(flat(groups).some((x) => /changed from/.test(x))).toBe(false);
    // The changed VALUES themselves are never read back to the doctor.
    expect(flat(groups).every((x) => !x.includes("148") && !x.includes("118"))).toBe(true);
  });

  it("generateComparisonQuestions names the changed test WITHOUT reading its values", () => {
    const comp = generateComparisonQuestions(
      [P("LDL Cholesterol", 148, "mg/dL", "high", 0, 130)],
      [{ label: "my last report", params: [{ canonical: "LDL Cholesterol", value: 118, unit: "mg/dL" }] }],
    );
    const qs = comp.flatMap((g) => g.questions);
    expect(qs).toHaveLength(1);
    expect(qs[0]).toContain("LDL Cholesterol");
    expect(qs[0]).not.toContain("118");
    expect(qs[0]).not.toContain("148");
    // Finding 11: first person — spoken by the patient.
    expect(qs[0]).toContain("my last report");
    expect(qs[0]).not.toContain("your previous report");
  });

  it("identical values across reports generate no 'changed' question", () => {
    const prior: PriorReport[] = [
      { label: "last time", params: [{ canonical: "TSH", value: 3.2, unit: "µIU/mL" }] },
    ];
    const groups = generateReportQuestions([P("TSH", 3.2, "µIU/mL", "normal", 0.4, 4)], {
      priorReports: prior,
    });
    expect(flat(groups).some((x) => /changed from/.test(x))).toBe(false);
  });

  it("a first report (no prior) generates no trend question and does not error", () => {
    const groups = generateReportQuestions([P("HbA1c", 6.6, "%", "high", 4, 5.6)]);
    expect(flat(groups).some((x) => /changed from/.test(x))).toBe(false);
    expect(flat(groups).length).toBeGreaterThan(0);
  });
});

describe("day7 question engine — anti-hallucination (negative, critical)", () => {
  it("every number in every generated question exists in the report data", () => {
    const params = [
      P("Vitamin B12", 150, "pg/mL", "low", 200, 900),
      P("MCV", 104, "fL", "high", 80, 100),
      P("LDL Cholesterol", 148, "mg/dL", "high", 0, 130),
    ];
    const prior: PriorReport[] = [
      { label: "your previous report", params: [{ canonical: "LDL Cholesterol", value: 118, unit: "mg/dL" }] },
    ];
    const groups = generateReportQuestions(params, { priorReports: prior });

    // Allowed numbers: every value + range bound in the input.
    const allowed = new Set<string>();
    for (const p of params) {
      allowed.add(String(p.value));
      if (p.refLow != null) allowed.add(String(p.refLow));
      if (p.refHigh != null) allowed.add(String(p.refHigh));
    }
    for (const pr of prior) for (const pp of pr.params) allowed.add(String(pp.value));

    const names = [...params.map((p) => p.canonical), "LDL Cholesterol"];
    for (const q of flat(groups)) {
      // Strip parameter names first (they can embed digits: B12, T4, HbA1c).
      let s = q;
      for (const n of names) s = s.replace(new RegExp(n, "gi"), " ");
      const nums = s.match(/\d+(?:\.\d+)?/g) ?? [];
      for (const n of nums)
        expect(allowed.has(n), `hallucinated number ${n} in: ${q}`).toBe(true);
    }
  });

  it("all-normal report yields no alarming per-value questions (few or none)", () => {
    const groups = generateReportQuestions([
      P("Hemoglobin", 14, "g/dL", "normal", 13, 17),
      P("TSH", 2.1, "µIU/mL", "normal", 0.4, 4),
    ]);
    const qs = flat(groups);
    expect(qs.length).toBeLessThanOrEqual(2);
    expect(qs.some((x) => /out-of-range|below the range|above the range/.test(x))).toBe(false);
  });

  it("no generated question names a drug, dosage, or is self-diagnosis", () => {
    const groups = generateReportQuestions([
      P("HbA1c", 8.1, "%", "high", 4, 5.6),
      P("Fasting Glucose", 140, "mg/dL", "high", 70, 100),
    ]);
    for (const q of flat(groups)) expect(questionViolations(q), q).toHaveLength(0);
  });
});

describe("day7 question engine — edge cases", () => {
  it("a single-parameter report generates a small, sensible set (finding 7)", () => {
    const groups = generateReportQuestions([P("Sodium", 148, "mmol/L", "high", 135, 145)]);
    const qs = flat(groups);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(6);
    // The explanatory "what does that mean for me specifically?" question is gone.
    for (const q of qs) expect(q).not.toMatch(/what does that mean for me/i);
  });

  it("a sex-specific flagged value is citable and plain-language — woman + [WHO], no number (Session 3 Task 8)", () => {
    const groups = generateReportQuestions([P("Hemoglobin", 10.5, "g/dL", "low", 12, 15)], {
      sex: "Female",
    });
    const qs = flat(groups);
    const sexQ = qs.find((x) => /woman/.test(x) && /\[WHO\]/.test(x));
    expect(sexQ).toBeTruthy();
    expect(sexQ).not.toMatch(/g\/dL|\d/); // no number or unit in the question
  });

  it("a 40-parameter report does not produce an unusable wall (capped at 6, ordered)", () => {
    const many: EngineParam[] = Array.from({ length: 40 }, (_, i) =>
      P(`Param ${i}`, 100 + i, "u", "high", 0, 50),
    );
    const groups = generateReportQuestions(many);
    const qs = flat(groups);
    // FIXES2 finding 7 — a tight cap so the appointment-sized list is usable.
    expect(qs.length).toBeLessThanOrEqual(6);
    // Groups appear in canonical importance order (no out-of-order bucket).
    const order = ["about_this_result", "what_to_do_next", "about_retesting", "about_changes", "about_the_bigger_picture"];
    const idxs = groups.map((g) => order.indexOf(g.group));
    expect(idxs).toEqual([...idxs].sort((a, b) => a - b));
  });
});
