import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
const NEW = ["metsyn-tg-hdl-glucose-homa","metsyn-tg-hdl-hscrp","metsyn-ldl-nonhdl-hdl-glucose","metsyn-hba1c-insulin-homa-glucose","metsyn-urate-tg-glucose-triad"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"));
describe("Task 25 — metabolic syndrome cluster rules", () => {
  it("POSITIVE: 53 total; all 5 fire", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(53);
    for (const id of NEW) expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(true);
  });
  it("NEGATIVE: none on all-normal; metsyn cluster is a context note (no diagnosis claim)", () => {
    const names=[...new Set(NEW.flatMap(id=>byId.get(id)!.params.map(p=>p.canonical)))];
    const an=names.map(c=>P(c,"normal"));
    for (const id of NEW) expect(buildSynthesisPartB(an).some(x=>x.ruleId===id),id).toBe(false);
    expect(byId.get("metsyn-tg-hdl-glucose-homa")!.cannotConclude).toMatch(/not a diagnosis/i);
  });
  it("T2 GATE: strings pass both checkers", () => {
    for (const id of NEW) { const r=byId.get(id)!;
      for (const s of [r.groupLabel,r.readTogether,r.patternName??"",r.cannotConclude??"",r.question([])]) {
        if(!s) continue; expect(diagnosticInferenceViolations(s),`${id}:${s}`).toEqual([]); expect(predictionViolations(s),`${id}:${s}`).toEqual([]); }}
  });
});
