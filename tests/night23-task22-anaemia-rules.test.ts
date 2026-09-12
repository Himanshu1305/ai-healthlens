import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW = ["anaemia-micro-low-ferritin","anaemia-micro-high-ferritin","anaemia-macro-b12","anaemia-macro-folate","anaemia-macro-b12-folate","anaemia-normo-high-rdw","anaemia-normo-normal-studies","iron-depletion-pre-anaemia","iron-studies-deficiency","iron-studies-chronic-disease"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"));

describe("Task 22 — anaemia subtype rules", () => {
  it("POSITIVE: 38 rules total; all 10 new ids present + fire on a matching report", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(38);
    for (const id of NEW) {
      expect(byId.has(id), id).toBe(true);
      expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(true);
    }
  });
  it("NEGATIVE: none fires on an all-normal report; each needs ALL its conditions", () => {
    const names = [...new Set(NEW.flatMap((id) => byId.get(id)!.params.map((p) => p.canonical)))];
    const allNormal = names.map((c) => P(c, "normal"));
    for (const id of NEW) expect(buildSynthesisPartB(allNormal).some((x) => x.ruleId === id), id).toBe(false);
    // flip last condition → rule must not fire
    for (const id of NEW) {
      const rule = byId.get(id)!; const ps = matching(id);
      const lastPat = rule.params[rule.params.length - 1].pattern;
      ps[ps.length - 1].flag = lastPat === "normal" ? "high" : "normal";
      expect(buildSynthesisPartB(ps).some((x) => x.ruleId === id), id).toBe(false);
    }
  });
  it("T2 GATE: every new rule's strings pass both checkers", () => {
    for (const id of NEW) {
      const r = byId.get(id)!;
      for (const s of [r.groupLabel, r.readTogether, r.patternName ?? "", r.nextTests ?? "", r.cannotConclude ?? "", r.question([])]) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), `${id}:${s}`).toEqual([]);
        expect(predictionViolations(s), `${id}:${s}`).toEqual([]);
      }
    }
  });
});
