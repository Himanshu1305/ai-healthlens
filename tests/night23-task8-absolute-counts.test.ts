/**
 * tests/night23-task8-absolute-counts.test.ts — NIGHT23 Task 8 (WBC differential
 * absolute counts — all 5 present; Neutrophils chemo note; no alarm words).
 */
import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const FIVE = [
  "Absolute Neutrophil Count", "Absolute Lymphocyte Count", "Absolute Monocyte Count",
  "Absolute Eosinophil Count", "Absolute Basophil Count",
];

describe("Task 8 — WBC differential absolute counts", () => {
  it("POSITIVE: all 5 render with blood-haemoglobin primary + inflammation-immunity secondary", () => {
    for (const c of FIVE) {
      const p = getParameterPageByCanonical(c)!;
      expect(p, c).toBeTruthy();
      expect(p.primarySystem).toBe("blood-haemoglobin");
      expect(p.secondarySystems).toContain("inflammation-immunity");
    }
  });

  it("POSITIVE: Neutrophils carries the chemotherapy-monitoring cannotTellYou", () => {
    const anc = getParameterPageByCanonical("Absolute Neutrophil Count")!;
    expect(anc.cannotTellYou).toMatch(/chemotherapy/i);
    expect(anc.cannotTellYou).toMatch(/hard to interpret/i);
  });

  it("NEGATIVE: no page uses 'dangerous', 'safe', or 'critical level'", () => {
    for (const c of FIVE) {
      const p = getParameterPageByCanonical(c)!;
      const all = [p.answerBlock, p.whatItIs, p.purpose, p.highMeans, p.lowMeans, p.cannotTellYou].filter(Boolean).join(" ").toLowerCase();
      expect(all.includes("dangerous"), c).toBe(false);
      expect(/\bsafe\b/.test(all), c).toBe(false);
      expect(all.includes("critical level"), c).toBe(false);
    }
  });

  it("T2 GATE: every surfaced string on all 5 passes both checkers", () => {
    for (const c of FIVE) {
      const p = getParameterPageByCanonical(c)!;
      for (const s of [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.cannotTellYou ?? ""]) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), c).toEqual([]);
        expect(predictionViolations(s), c).toEqual([]);
      }
    }
  });
});
