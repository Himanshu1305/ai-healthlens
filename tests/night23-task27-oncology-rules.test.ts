import { describe, it, expect } from "vitest";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import { buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
const NEW = ["onco-anc-esr-context", "onco-ldh-hb-esr-context"];
const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
const P = (c: string, flag: string): SynthParam => ({ canonical: c, value: 5, unit: "u", flag, refLow: 0, refHigh: 10 });
const matching = (id: string) => byId.get(id)!.params.map((rp) => P(rp.canonical, rp.pattern === "low" ? "low" : "high"));
describe("Task 27 — oncology supportive rules (reviewer-gated)", () => {
  it("POSITIVE: 60 rules total; both exist and are reviewPending", () => {
    expect(COMBINATION_RULES.length).toBe(80); // NIGHT5 Group D +20
    for (const id of NEW) { expect(byId.has(id), id).toBe(true); expect(byId.get(id)!.reviewPending, id).toBe(true); }
  });
  it("NEGATIVE: gated — neither surfaces in Part B even when its conditions match", () => {
    for (const id of NEW) expect(buildSynthesisPartB(matching(id)).some((x) => x.ruleId === id), id).toBe(false);
  });
  it("NEGATIVE: no rule uses 'febrile neutropenia' or names a condition", () => {
    for (const id of NEW) {
      const blob = JSON.stringify(byId.get(id)).toLowerCase();
      expect(blob.includes("febrile")).toBe(false);
      expect(blob.includes("neutropenia")).toBe(false);
      expect(/cancer|leukaemia|lymphoma|sepsis/.test(blob)).toBe(false);
    }
  });
  it("T2 GATE (line by line): every sentence passes both checkers", () => {
    for (const id of NEW) { const r = byId.get(id)!;
      for (const s of [r.groupLabel, r.readTogether, r.cannotConclude ?? "", r.question([])]) {
        expect(diagnosticInferenceViolations(s), `${id}:${s}`).toEqual([]);
        expect(predictionViolations(s), `${id}:${s}`).toEqual([]);
      }}
  });
});
