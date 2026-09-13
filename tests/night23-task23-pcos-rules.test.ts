import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW = ["pcos-androgen-excess","pcos-insulin-hormonal","pcos-bioavailable-androgen","pcos-adrenal-consideration","pcos-ovarian-reserve"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"));

describe("Task 23 — PCOS rules (context-note only)", () => {
  it("POSITIVE: 43 total; all 5 fire on matching values", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(43);
    for (const id of NEW) expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(true);
  });
  it("NEGATIVE: no rule fires when only one condition is met; none has a patternName (no diagnosis)", () => {
    for (const id of NEW) {
      const r = byId.get(id)!;
      expect(r.patternName, id).toBeUndefined();
      const ps = matching(id); ps[ps.length - 1].flag = "normal"; // break last
      if (r.params[r.params.length-1].pattern !== "normal")
        expect(buildSynthesisPartB(ps).some((x) => x.ruleId === id), id).toBe(false);
    }
  });
  it("POSITIVE: every rule's copy carries the Rotterdam-criteria context caveat", () => {
    for (const id of NEW) {
      const r = byId.get(id)!;
      expect(r.cannotConclude, id).toMatch(/Rotterdam criteria/);
      expect(r.readTogether, id).toMatch(/cannot confirm PCOS/);
    }
  });
  it("T2 GATE (strict): every PCOS string passes both checkers", () => {
    for (const id of NEW) {
      const r = byId.get(id)!;
      for (const s of [r.groupLabel, r.readTogether, r.cannotConclude ?? "", r.question([])]) {
        expect(diagnosticInferenceViolations(s), `${id}:${s}`).toEqual([]);
        expect(predictionViolations(s), `${id}:${s}`).toEqual([]);
      }
    }
  });
});
