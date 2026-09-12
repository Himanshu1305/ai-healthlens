import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW = ["tsh-ft4-tpo-subclinical-autoimmune","tsh-ft4-no-tpo-subclinical","tsh-normal-tpo-euthyroid-autoimmune","tsh-ft4-tpo-overt-autoimmune","tsh-hscrp-inflammation"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "normal" ? "normal" : rp.pattern === "low" ? "low" : "high"));

describe("Task 24 — thyroid antibody rules", () => {
  it("POSITIVE: 48 total; all 5 fire", () => {
    expect(COMBINATION_RULES.length).toBeGreaterThanOrEqual(48);
    for (const id of NEW) expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(true);
  });
  it("NEGATIVE: none on all-normal", () => {
    const names=[...new Set(NEW.flatMap(id=>byId.get(id)!.params.map(p=>p.canonical)))];
    const an=names.map(c=>P(c,"normal"));
    for (const id of NEW) if (id!=="tsh-normal-tpo-euthyroid-autoimmune") expect(buildSynthesisPartB(an).some(x=>x.ruleId===id),id).toBe(false);
  });
  it("T2 GATE: strings pass both checkers", () => {
    for (const id of NEW) { const r=byId.get(id)!;
      for (const s of [r.groupLabel,r.readTogether,r.patternName??"",r.nextTests??"",r.cannotConclude??"",r.question([])]) {
        if(!s) continue; expect(diagnosticInferenceViolations(s),`${id}:${s}`).toEqual([]); expect(predictionViolations(s),`${id}:${s}`).toEqual([]);
      }}
  });
});
