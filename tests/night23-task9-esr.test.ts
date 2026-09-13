/**
 * tests/night23-task9-esr.test.ts — NIGHT23 Task 9 (ESR).
 */
import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("Task 9 — ESR", () => {
  const esr = getParameterPageByCanonical("ESR")!;
  it("POSITIVE: renders with full template; primary inflammation-immunity, secondary blood-haemoglobin", () => {
    expect(esr).toBeTruthy();
    expect(esr.answerBlock?.trim().length).toBeGreaterThan(0);
    expect(esr.primarySystem).toBe("inflammation-immunity");
    expect(esr.secondarySystems).toContain("blood-haemoglobin");
  });
  it("POSITIVE: notes non-specificity + the Westergren/Wintrobe method", () => {
    expect(esr.cannotTellYou).toMatch(/non-specific/i);
    expect(esr.cannotTellYou).toMatch(/Westergren|Wintrobe/);
  });
  it("T2 GATE: surfaced strings pass both checkers", () => {
    for (const s of [esr.answerBlock ?? "", esr.purpose ?? "", esr.cannotTellYou ?? ""]) {
      if (!s) continue;
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
    }
  });
});
