import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
const NEW = ["xsys-alt-ggt-tg-glucose-masld","xsys-albumin-bili-deritis-liver","xsys-creat-egfr-urate-kidney","xsys-hscrp-ldl-hdl-inflammatory","xsys-egfr-bun-creat-ratio"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"));
describe("Task 26 — cross-system rules", () => {
  it("POSITIVE: 58 total; all 5 fire", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(58);
    for (const id of NEW) expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(true);
  });
  it("NEGATIVE: none on all-normal", () => {
    const names=[...new Set(NEW.flatMap(id=>byId.get(id)!.params.map(p=>p.canonical)))];
    const an=names.map(c=>P(c,"normal"));
    for (const id of NEW) expect(buildSynthesisPartB(an).some(x=>x.ruleId===id),id).toBe(false);
  });
  it("T2 GATE: strings pass both checkers", () => {
    for (const id of NEW) { const r=byId.get(id)!;
      for (const s of [r.groupLabel,r.readTogether,r.patternName??"",r.nextTests??"",r.cannotConclude??"",r.question([])]) {
        if(!s) continue; expect(diagnosticInferenceViolations(s),`${id}:${s}`).toEqual([]); expect(predictionViolations(s),`${id}:${s}`).toEqual([]); }}
  });
});
