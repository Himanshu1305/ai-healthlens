/**
 * tests/synthesis-summary.test.ts — the report-level summary builder (Phase 1).
 *
 * The builder is PURE and is the safety boundary: code selects which parameters
 * are named, which pairings fire, and the order; a model may only rephrase. These
 * tests pin the determinism and the T2/T3 lines.
 */
import { describe, it, expect } from "vitest";
import {
  buildReportSummary,
  buildSummaryOpener,
  buildSynthesisPartA,
  buildSynthesisPartB,
  buildSynthesisPartC,
  orderFlaggedForSummary,
  summarySafetyViolations,
  proportionalDistance,
  MAX_PART_A_SENTENCES,
  MAX_PART_B_STATEMENTS,
  type SynthParam,
} from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const P = (over: Partial<SynthParam> & { canonical: string; flag: string }): SynthParam => ({
  value: 1,
  unit: "u",
  refLow: 0,
  refHigh: 2,
  ...over,
});

// A lipid pair that fires the tg-hdl combination rule.
const lipidReport: SynthParam[] = [
  P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
  P({ canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 }),
  P({ canonical: "Total Cholesterol", value: 180, unit: "mg/dL", flag: "normal", refLow: 0, refHigh: 200 }),
];

describe("Part A — what stands out", () => {
  it("names the flagged values", () => {
    const a = buildSynthesisPartA(lipidReport);
    expect(a.length).toBeGreaterThan(0);
    expect(a.join(" ")).toContain("Triglycerides");
    expect(a.join(" ")).toContain("220 mg/dL");
    expect(a.join(" ")).toContain("HDL Cholesterol");
  });

  it("is empty for an all-normal report (no Part A)", () => {
    const allNormal = [P({ canonical: "TSH", flag: "normal" }), P({ canonical: "Glucose", flag: "normal" })];
    expect(buildSynthesisPartA(allNormal)).toHaveLength(0);
  });
});

describe("deterministic ordering", () => {
  it("puts critical first, then furthest-outside by proportion", () => {
    const params: SynthParam[] = [
      P({ canonical: "A", value: 11, flag: "high", refLow: 0, refHigh: 10 }), // dist 0.1
      P({ canonical: "B", value: 30, flag: "high", refLow: 0, refHigh: 10 }), // dist 2.0
      P({ canonical: "C", value: 5, flag: "critical_high", refLow: 0, refHigh: 10 }), // critical → first
    ];
    const order = orderFlaggedForSummary(params).map((p) => p.canonical);
    expect(order[0]).toBe("C"); // critical first
    expect(order[1]).toBe("B"); // then furthest outside
    expect(order[2]).toBe("A");
  });

  it("proportionalDistance is 0 when the range is unusable", () => {
    expect(proportionalDistance(P({ canonical: "X", flag: "high", refLow: null, refHigh: null }))).toBe(0);
  });

  it("the AI cannot change the selection — orderedFlagged is exactly the flagged set", () => {
    const summary = buildReportSummary(lipidReport);
    const flaggedNames = lipidReport.filter((p) => p.flag !== "normal").map((p) => p.canonical);
    expect(new Set(summary.orderedFlagged)).toEqual(new Set(flaggedNames));
  });
});

describe("Part B — what is read together", () => {
  it("fires the lipid pairing with a citation", () => {
    const b = buildSynthesisPartB(lipidReport);
    const tg = b.find((x) => x.ruleId === "tg-hdl");
    expect(tg).toBeTruthy();
    expect(tg!.text).toContain("[NCEP ATP III]");
    expect(tg!.text).toContain("lipid markers");
  });

  it("does NOT fire when only one of the two parameters is flagged", () => {
    const oneOnly: SynthParam[] = [
      P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
      P({ canonical: "HDL Cholesterol", value: 55, unit: "mg/dL", flag: "normal", refLow: 40, refHigh: 60 }),
    ];
    expect(buildSynthesisPartB(oneOnly).find((x) => x.ruleId === "tg-hdl")).toBeUndefined();
  });

  it("every Part B statement names only parameters present in the report", () => {
    const b = buildSynthesisPartB(lipidReport);
    const present = new Set(lipidReport.map((p) => p.canonical));
    for (const stmt of b) for (const name of stmt.params) expect(present.has(name)).toBe(true);
  });
});

describe("Part C — what is steady", () => {
  it("states the within-range count (22 of 32)", () => {
    const params: SynthParam[] = [];
    for (let i = 0; i < 22; i++) params.push(P({ canonical: `N${i}`, flag: "normal" }));
    for (let i = 0; i < 10; i++)
      params.push(P({ canonical: `H${i}`, value: 5, flag: "high", refLow: 0, refHigh: 2 }));
    expect(buildSynthesisPartC(params)).toContain("22 of your 32");
  });

  it("says all-within when nothing is flagged", () => {
    const allNormal = [P({ canonical: "A", flag: "normal" }), P({ canonical: "B", flag: "normal" })];
    expect(buildSynthesisPartC(allNormal)).toContain("All 2");
  });

  it("is empty when nothing is within range", () => {
    expect(buildSynthesisPartC([P({ canonical: "A", value: 5, flag: "high", refLow: 0, refHigh: 2 })])).toBe("");
  });
});

describe("safety — the T2/T3 line", () => {
  it("no named condition is inferred and no prediction appears", () => {
    for (const report of [lipidReport]) {
      const summary = buildReportSummary(report);
      const text = [...summary.partA, ...summary.partB.map((b) => b.text), summary.partC].join(" ");
      expect(diagnosticInferenceViolations(text)).toHaveLength(0);
      expect(predictionViolations(text)).toHaveLength(0);
      expect(summarySafetyViolations(summary)).toHaveLength(0);
    }
  });

  it("self-check is clean across every combination rule firing", () => {
    // Fire all pairings by flagging each rule's params.
    const params: SynthParam[] = [
      P({ canonical: "Vitamin B12", flag: "low" }),
      P({ canonical: "MCV", flag: "high" }),
      P({ canonical: "Ferritin", flag: "low" }),
      P({ canonical: "Hemoglobin", flag: "low" }),
      P({ canonical: "ALT (SGPT)", flag: "high" }),
      P({ canonical: "GGT", flag: "high" }),
    ];
    expect(summarySafetyViolations(buildReportSummary(params))).toHaveLength(0);
  });
});

describe("Task 1 — summary opener (aggregate count)", () => {
  const comparable = (flag: string, i: number): SynthParam =>
    P({ canonical: `C${i}`, value: flag === "normal" ? 1 : 5, flag, refLow: 0, refHigh: 2 });

  it("positive: '2 of 13 results are outside' when 2 flagged, 13 comparable", () => {
    const params: SynthParam[] = [];
    for (let i = 0; i < 11; i++) params.push(comparable("normal", i));
    params.push(comparable("high", 100), comparable("low", 101));
    const s = buildReportSummary(params);
    expect(s.comparableCount).toBe(13);
    expect(s.flaggedCount).toBe(2);
    expect(s.opener).toBe("2 of 13 results are outside your lab's reference ranges.");
  });

  it("negative: opener absent when comparableCount === 0", () => {
    const qualitative = [
      P({ canonical: "X", flag: "unparsed", refLow: null, refHigh: null }),
      P({ canonical: "Y", flag: "normal", refLow: null, refHigh: null }),
    ];
    const s = buildReportSummary(qualitative);
    expect(s.comparableCount).toBe(0);
    expect(s.opener).toBeUndefined();
  });

  it("negative: 'All N' when flaggedCount === 0", () => {
    const params = [comparable("normal", 0), comparable("normal", 1), comparable("normal", 2)];
    const s = buildReportSummary(params);
    expect(s.flaggedCount).toBe(0);
    expect(s.opener).toBe("All 3 results with a reference range are within your lab's ranges.");
  });

  it("negative: a qualitative result (no range) does not count", () => {
    const params = [
      comparable("normal", 0),
      comparable("high", 1),
      P({ canonical: "Qual", flag: "normal", refLow: null, refHigh: null }),
    ];
    const s = buildReportSummary(params);
    expect(s.comparableCount).toBe(2);
    expect(s.flaggedCount).toBe(1);
  });

  it("edge: a single comparable parameter", () => {
    expect(buildSummaryOpener(1, 1)).toBe("1 of 1 results is outside your lab's reference range.");
    expect(buildSummaryOpener(0, 1)).toBe(
      "All 1 results with a reference range are within your lab's ranges.",
    );
  });

  it("edge: all comparable parameters flagged", () => {
    const params = [comparable("high", 0), comparable("low", 1), comparable("critical_high", 2)];
    const s = buildReportSummary(params);
    expect(s.flaggedCount).toBe(3);
    expect(s.comparableCount).toBe(3);
    expect(s.opener).toBe("3 of 3 results are outside your lab's reference ranges.");
  });

  it("edge: singular phrasing for exactly 1 flagged", () => {
    expect(buildSummaryOpener(1, 13)).toBe(
      "1 of 13 results is outside your lab's reference range.",
    );
  });
});

describe("edge cases", () => {
  it("a single-parameter report still produces a valid summary", () => {
    const one = [P({ canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 })];
    const summary = buildReportSummary(one);
    expect(summary.hasContent).toBe(true);
    expect(summary.partA.join(" ")).toContain("LDL Cholesterol");
  });

  it("a report where every value is uncomparable produces no empty crash (hasContent false)", () => {
    const uncomparable = [
      P({ canonical: "X", flag: "unparsed", refLow: null, refHigh: null }),
      P({ canonical: "Y", flag: "unparsed", refLow: null, refHigh: null }),
    ];
    const summary = buildReportSummary(uncomparable);
    expect(summary.hasContent).toBe(false);
    expect(summary.partA).toHaveLength(0);
    expect(summary.partB).toHaveLength(0);
    expect(summary.partC).toBe("");
  });

  it("a 40-parameter report caps Part A and Part B (never a wall of text)", () => {
    const params: SynthParam[] = [];
    for (let i = 0; i < 40; i++)
      params.push(P({ canonical: `P${i}`, value: 100 + i, flag: "high", refLow: 0, refHigh: 10 }));
    const summary = buildReportSummary(params);
    // Part A: at most the cap + one overflow line.
    expect(summary.partA.length).toBeLessThanOrEqual(MAX_PART_A_SENTENCES + 1);
    expect(summary.partB.length).toBeLessThanOrEqual(MAX_PART_B_STATEMENTS);
    expect(summary.partA.join(" ")).toMatch(/Another \d+ values are outside/);
  });
});
