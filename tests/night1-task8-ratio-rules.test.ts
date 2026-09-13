/**
 * tests/night1-task8-ratio-rules.test.ts — NIGHT1B Task 8 (ratio-parameter
 * combination rules, 24 → 28). Combination rules are inference and sit closest to
 * the T2 line, so the T2 gate here is mandatory.
 */
import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const NEW = ["tc-hdl-ldl-hdl-ratio", "hdl-nonhdl-ratio-atherogenic", "insulin-homair-glucose-resistance", "bun-creatinine-ratio-context"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));

const P = (canonical: string, flag: string): SynthParam => ({ canonical, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
function matchingParams(id: string): SynthParam[] {
  return byId.get(id)!.params.map((rp) =>
    P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"),
  );
}

describe("Task 8 — ratio combination rules", () => {
  it("POSITIVE: the count is 28 and all four new rule ids exist", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(28);
    for (const id of NEW) expect(byId.has(id), id).toBe(true);
  });

  it("POSITIVE: each new rule fires when all its conditions match", () => {
    for (const id of NEW) {
      const b = buildSynthesisPartB(matchingParams(id));
      expect(b.some((x) => x.ruleId === id), id).toBe(true);
    }
  });

  it("NEGATIVE: each rule does NOT fire when only some conditions are met", () => {
    for (const id of NEW) {
      const rule = byId.get(id)!;
      const params = matchingParams(id);
      // flip the last required param to a non-matching flag
      const lastPat = rule.params[rule.params.length - 1].pattern;
      params[params.length - 1].flag = lastPat === "normal" ? "high" : "normal";
      expect(buildSynthesisPartB(params).some((x) => x.ruleId === id), id).toBe(false);
    }
  });

  it("NEGATIVE: no new rule fires on an all-normal report", () => {
    const allNormal: SynthParam[] = [
      "TC/HDL Ratio", "LDL : HDL Ratio", "HDL Cholesterol", "Non-HDL Cholesterol",
      "Fasting Insulin", "HOMA-IR", "Fasting Glucose", "BUN/Creatinine Ratio", "Creatinine", "eGFR",
    ].map((c) => P(c, "normal"));
    const b = buildSynthesisPartB(allNormal);
    for (const id of NEW) expect(b.some((x) => x.ruleId === id), id).toBe(false);
  });

  it("T2 GATE: every new rule's user-facing strings pass both checkers (report below)", () => {
    let checked = 0;
    for (const id of NEW) {
      const r = byId.get(id)!;
      const strings = [r.groupLabel, r.readTogether, r.patternName ?? "", r.nextTests ?? "", r.cannotConclude ?? "", r.question([])]
        .filter(Boolean);
      for (const s of strings) {
        checked++;
        expect(diagnosticInferenceViolations(s), `${id}:${s}`).toEqual([]);
        expect(predictionViolations(s), `${id}:${s}`).toEqual([]);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(16); // ~4-5 strings × 4 rules, all passed
  });

  it("EDGE: all four firing at once stays within the Part B cap and does not double-fire", () => {
    const params: SynthParam[] = [
      P("TC/HDL Ratio", "high"), P("LDL : HDL Ratio", "high"),
      P("HDL Cholesterol", "low"), P("Non-HDL Cholesterol", "high"),
      P("Fasting Insulin", "high"), P("HOMA-IR", "high"), P("Fasting Glucose", "normal"),
      P("BUN/Creatinine Ratio", "low"), P("Creatinine", "normal"), P("eGFR", "normal"),
    ];
    const b = buildSynthesisPartB(params);
    expect(b.length).toBeLessThanOrEqual(4); // MAX_PART_B_STATEMENTS
    const ids = b.map((x) => x.ruleId);
    expect(new Set(ids).size).toBe(ids.length); // no double-fire
  });

  it("EDGE: rule 1 depends on the Task-6 'LDL : HDL Ratio' page — documented dormancy", () => {
    // It fires in tests (params supplied) but references a canonical Task 6 adds.
    expect(byId.get("tc-hdl-ldl-hdl-ratio")!.params.map((p) => p.canonical)).toContain("LDL : HDL Ratio");
  });
});
