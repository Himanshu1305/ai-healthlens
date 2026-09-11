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
  buildSynthesisReassuring,
  MAX_REASSURING,
  buildCannotDetermine,
  GLOBAL_CANNOT_DETERMINE,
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
import { COMBINATION_RULES } from "@/lib/questions/combinations";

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

describe("Task 2 — reassuring findings section", () => {
  const norm = (canonical: string, value: number, unit: string): SynthParam =>
    P({ canonical, value, unit, flag: "normal", refLow: 0, refHigh: 100, bodyRole: "does a thing" });

  it("positive: names up to 3 clinically meaningful within-range parameters", () => {
    const params = [
      norm("HbA1c", 5.2, "%"),
      norm("Creatinine", 0.9, "mg/dL"),
      norm("TSH", 2.1, "mIU/L"),
      norm("LDL Cholesterol", 90, "mg/dL"),
    ];
    const r = buildSynthesisReassuring(params);
    expect(r.length).toBe(MAX_REASSURING);
    expect(r[0]).toBe("Your HbA1c (5.2 %) is within your lab's range.");
    expect(r.every((s) => s.includes("within your lab's range"))).toBe(true);
  });

  it("negative: does not surface trivial markers (RDW, MCHC, MPV)", () => {
    const params = [
      norm("RDW", 13, "%"),
      norm("MCHC", 33, "g/dL"),
      norm("MPV", 10, "fL"),
    ];
    expect(buildSynthesisReassuring(params)).toHaveLength(0);
  });

  it("negative: does not surface flagged parameters as reassuring", () => {
    const params = [
      P({ canonical: "HbA1c", value: 9, unit: "%", flag: "high", refLow: 0, refHigh: 5.6 }),
      norm("Creatinine", 0.9, "mg/dL"),
    ];
    const r = buildSynthesisReassuring(params);
    expect(r.some((s) => s.includes("HbA1c"))).toBe(false);
    expect(r.some((s) => s.includes("Creatinine"))).toBe(true);
  });

  it("negative: absent when no comparable within-range parameter exists", () => {
    const params = [
      P({ canonical: "HbA1c", value: 5.2, unit: "%", flag: "normal", refLow: null, refHigh: null }),
    ];
    expect(buildSynthesisReassuring(params)).toHaveLength(0);
  });

  it("edge: all parameters flagged → no reassuring section", () => {
    const params = [
      P({ canonical: "HbA1c", value: 9, unit: "%", flag: "high", refLow: 0, refHigh: 5.6 }),
      P({ canonical: "LDL Cholesterol", value: 200, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 }),
    ];
    expect(buildReportSummary(params).reassuring).toHaveLength(0);
  });

  it("edge: 1 within-range meaningful → shows 1; more than 3 → shows only 3", () => {
    expect(buildSynthesisReassuring([norm("TSH", 2, "mIU/L")])).toHaveLength(1);
    const many = [
      norm("HbA1c", 5, "%"),
      norm("TSH", 2, "mIU/L"),
      norm("Creatinine", 0.9, "mg/dL"),
      norm("LDL Cholesterol", 90, "mg/dL"),
      norm("Hemoglobin", 14, "g/dL"),
    ];
    expect(buildSynthesisReassuring(many)).toHaveLength(3);
  });

  it("negative: reassuring sentences carry no T2/T3 violation", () => {
    const params = [norm("HbA1c", 5, "%"), norm("Creatinine", 0.9, "mg/dL"), norm("TSH", 2, "mIU/L")];
    for (const s of buildSynthesisReassuring(params)) {
      expect(diagnosticInferenceViolations(s)).toHaveLength(0);
      expect(predictionViolations(s)).toHaveLength(0);
    }
  });
});

describe("Task 3 — what this report cannot determine", () => {
  it("positive: includes the fired rule's cannotConclude AND the global sentence", () => {
    const s = buildReportSummary(lipidReport);
    expect(s.partB.some((b) => b.ruleId === "tg-hdl")).toBe(true);
    expect(s.cannotDetermine.some((c) => c.includes("balance of your cholesterol numbers"))).toBe(true);
    expect(s.cannotDetermine).toContain(GLOBAL_CANNOT_DETERMINE);
  });

  it("positive: the global limitation sentence always appears", () => {
    const allNormal = [
      P({ canonical: "TSH", flag: "normal", refLow: 0, refHigh: 4 }),
    ];
    const s = buildReportSummary(allNormal);
    expect(s.cannotDetermine).toContain(GLOBAL_CANNOT_DETERMINE);
  });

  it("edge: no combination rules fired → only the global sentence", () => {
    const single = [
      P({ canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 }),
    ];
    const s = buildReportSummary(single);
    expect(s.partB).toHaveLength(0);
    expect(s.cannotDetermine).toEqual([GLOBAL_CANNOT_DETERMINE]);
  });

  it("edge: multiple rules fire → deduplicated, global appears exactly once", () => {
    const params: SynthParam[] = [
      P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
      P({ canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 }),
      P({ canonical: "Ferritin", value: 5, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 }),
      P({ canonical: "Hemoglobin", value: 9, unit: "g/dL", flag: "low", refLow: 12, refHigh: 16 }),
    ];
    const s = buildReportSummary(params);
    const globals = s.cannotDetermine.filter((c) => c === GLOBAL_CANNOT_DETERMINE);
    expect(globals).toHaveLength(1);
    expect(new Set(s.cannotDetermine).size).toBe(s.cannotDetermine.length);
  });

  it("negative: no cannotDetermine sentence crosses T2/T3, no medication named as advice", () => {
    const params: SynthParam[] = [
      P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
      P({ canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 }),
      P({ canonical: "Fasting Glucose", value: 140, unit: "mg/dL", flag: "high", refLow: 70, refHigh: 99 }),
      P({ canonical: "HbA1c", value: 7, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 }),
    ];
    for (const c of buildReportSummary(params).cannotDetermine) {
      expect(diagnosticInferenceViolations(c), c).toHaveLength(0);
      expect(predictionViolations(c), c).toHaveLength(0);
    }
  });

  it("buildCannotDetermine works directly on a PartB list", () => {
    const partB = buildSynthesisPartB(lipidReport);
    const list = buildCannotDetermine(partB);
    expect(list[list.length - 1]).toBe(GLOBAL_CANNOT_DETERMINE);
  });

  it("every rule's cannotConclude + the global sentence pass the T2/T3 line", () => {
    expect(diagnosticInferenceViolations(GLOBAL_CANNOT_DETERMINE)).toHaveLength(0);
    expect(predictionViolations(GLOBAL_CANNOT_DETERMINE)).toHaveLength(0);
    for (const rule of COMBINATION_RULES) {
      if (!rule.cannotConclude) continue;
      expect(diagnosticInferenceViolations(rule.cannotConclude), rule.id).toHaveLength(0);
      expect(predictionViolations(rule.cannotConclude), rule.id).toHaveLength(0);
    }
  });

  it("every named pattern rule carries a cannotConclude (Task 3 contract)", () => {
    for (const rule of COMBINATION_RULES) {
      if (rule.patternName) expect(rule.cannotConclude, rule.id).toBeTruthy();
    }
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
    // FIX-7 — Part A holds only the capped named sentences; the overflow is a
    // structured count rendered as an anchor on screen (no "listed below" line).
    expect(summary.partA.length).toBeLessThanOrEqual(MAX_PART_A_SENTENCES);
    expect(summary.partB.length).toBeLessThanOrEqual(MAX_PART_B_STATEMENTS);
    expect(summary.partAOverflow).toBe(40 - MAX_PART_A_SENTENCES);
    // The uncapped PDF path lists every flagged parameter, no overflow.
    expect(buildReportSummary(params, { partACap: Infinity }).partAOverflow).toBe(0);
    expect(buildReportSummary(params, { partACap: Infinity }).partA.length).toBe(40);
  });
});
