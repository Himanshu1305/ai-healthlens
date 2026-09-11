/**
 * tests/session1-compare.test.ts — Session 1 Task 4. The new/persistent/resolved/
 * improved/worsened/stable classification on the comparison change summary.
 * Deterministic, and held to the same T2/T3 line as every other summary string.
 */
import { describe, it, expect } from "vitest";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";
import {
  buildCompareChangeSummary,
  classifyChange,
  changeClassSentence,
} from "@/lib/compare/summary";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

type Param = {
  canonical: string;
  value: number;
  flag: string;
  refLow?: number;
  refHigh?: number;
};

function two(newParams: Param[], oldParams: Param[]): CompareReportInput[] {
  const mk = (id: string, date: string, params: Param[]): CompareReportInput => ({
    id,
    report_date: date,
    created_at: date,
    patientName: null,
    params: params.map((p) => ({
      canonical: p.canonical,
      category: "cbc",
      value: p.value,
      unit: "u",
      flag: p.flag,
      refLow: p.refLow ?? 0,
      refHigh: p.refHigh ?? 10,
    })),
  });
  return [mk("new", "2026-08-01", newParams), mk("old", "2026-02-01", oldParams)];
}

const classOf = (s: ReturnType<typeof buildCompareChangeSummary>, name: string) =>
  s.changes.find((c) => c.canonical === name)?.changeClass;

describe("Task 4 — classifyChange (pure)", () => {
  it("positive: persistent when flagged in both (no movement)", () => {
    expect(classifyChange("high", "high", null)).toBe("persistent");
  });
  it("positive: new when flagged now but within range before", () => {
    expect(classifyChange("high", "normal", "up")).toBe("new");
  });
  it("positive: new when there is no previous value", () => {
    expect(classifyChange("low", null, null)).toBe("new");
  });
  it("positive: resolved when within range now but flagged before", () => {
    expect(classifyChange("normal", "low", "up")).toBe("resolved");
  });
  it("improved when flagged both but moved toward range", () => {
    expect(classifyChange("high", "high", "down")).toBe("improved");
    expect(classifyChange("low", "low", "up")).toBe("improved");
  });
  it("worsened when flagged both but moved away from range", () => {
    expect(classifyChange("high", "high", "up")).toBe("worsened");
    expect(classifyChange("low", "low", "down")).toBe("worsened");
  });
  it("stable when within range in both", () => {
    expect(classifyChange("normal", "normal", "up")).toBe("stable");
  });
});

describe("Task 4 — classification on the change summary", () => {
  it("persistent: flagged in both reports", () => {
    const s = buildCompareChangeSummary(
      buildComparison(
        two(
          [{ canonical: "Hb", value: 9, flag: "low", refLow: 12, refHigh: 16 }],
          [{ canonical: "Hb", value: 9, flag: "low", refLow: 12, refHigh: 16 }],
        ),
      ),
    );
    expect(classOf(s, "Hb")).toBe("persistent");
    expect(s.changes[0].text).toContain("has been outside your lab's range in both reports");
  });

  it("new: flagged now, within range before", () => {
    const s = buildCompareChangeSummary(
      buildComparison(
        two(
          [{ canonical: "Hb", value: 9, flag: "low", refLow: 12, refHigh: 16 }],
          [{ canonical: "Hb", value: 13, flag: "normal", refLow: 12, refHigh: 16 }],
        ),
      ),
    );
    expect(classOf(s, "Hb")).toBe("new");
    expect(s.changes[0].text).toContain("for the first time in this comparison");
  });

  it("resolved: within range now, flagged before", () => {
    const s = buildCompareChangeSummary(
      buildComparison(
        two(
          [{ canonical: "Hb", value: 13, flag: "normal", refLow: 12, refHigh: 16 }],
          [{ canonical: "Hb", value: 9, flag: "low", refLow: 12, refHigh: 16 }],
        ),
      ),
    );
    expect(classOf(s, "Hb")).toBe("resolved");
    expect(s.changes[0].text).toContain("has returned to your lab's reference range");
  });
});

describe("Task 4 — negative (safety)", () => {
  it("no classification sentence crosses T2/T3; 'resolved' never says 'better', 'worsened' never says 'serious'", () => {
    for (const cc of ["new", "persistent", "resolved", "improved", "worsened"] as const) {
      const sentence = changeClassSentence(cc, "HbA1c");
      expect(diagnosticInferenceViolations(sentence), cc).toHaveLength(0);
      expect(predictionViolations(sentence), cc).toHaveLength(0);
      expect(sentence.toLowerCase()).not.toContain("you're better");
      expect(sentence.toLowerCase()).not.toContain("this is serious");
      expect(sentence.toLowerCase()).not.toContain("you have");
    }
  });
});

describe("Task 4 — edges", () => {
  it("three reports: classification uses the most recent pair only", () => {
    const mk = (id: string, date: string, value: number, flag: string): CompareReportInput => ({
      id,
      report_date: date,
      created_at: date,
      patientName: null,
      params: [{ canonical: "Hb", category: "cbc", value, unit: "u", flag, refLow: 12, refHigh: 16 }],
    });
    // newest flagged, middle flagged (no movement), oldest normal — pair = newest vs middle.
    const s = buildCompareChangeSummary(
      buildComparison([
        mk("c", "2026-08-01", 9, "low"),
        mk("b", "2026-05-01", 9, "low"),
        mk("a", "2026-02-01", 14, "normal"),
      ]),
    );
    expect(classOf(s, "Hb")).toBe("persistent");
  });

  it("a parameter with no previous value → new if flagged now", () => {
    const reports: CompareReportInput[] = [
      {
        id: "new", report_date: "2026-08-01", created_at: "2026-08-01", patientName: null,
        params: [
          { canonical: "Ferritin", category: "iron", value: 3, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 },
          { canonical: "Hb", category: "cbc", value: 13, unit: "g/dL", flag: "normal", refLow: 12, refHigh: 16 },
        ],
      },
      {
        id: "old", report_date: "2026-02-01", created_at: "2026-02-01", patientName: null,
        params: [{ canonical: "Hb", category: "cbc", value: 13, unit: "g/dL", flag: "normal", refLow: 12, refHigh: 16 }],
      },
    ];
    const s = buildCompareChangeSummary(buildComparison(reports));
    expect(classOf(s, "Ferritin")).toBe("new");
  });

  it("a within-range-in-both parameter is not shown (stable)", () => {
    const s = buildCompareChangeSummary(
      buildComparison(
        two(
          [{ canonical: "Hb", value: 13, flag: "normal", refLow: 12, refHigh: 16 }],
          [{ canonical: "Hb", value: 13, flag: "normal", refLow: 12, refHigh: 16 }],
        ),
      ),
    );
    expect(s.changes).toHaveLength(0);
  });
});
