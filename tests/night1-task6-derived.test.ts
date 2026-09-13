/**
 * tests/night1-task6-derived.test.ts — NIGHT1B Task 6 (derived/calculated pages).
 * Most of the 12 already existed; the genuinely new ones are LDL : HDL Ratio,
 * Beta Cell Function (%B) and Insulin Sensitivity (%S). These assert the new pages
 * render with the full template, the "calculated — moves with its inputs" framing,
 * no duplicate titles/meta, and no T2 violation.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW = ["LDL : HDL Ratio", "Beta Cell Function (%B)", "Insulin Sensitivity (%S)"];
// The full set the task names; the rest already existed and are asserted present.
const ALL_12 = [
  "TC/HDL Ratio", "LDL : HDL Ratio", "VLDL Cholesterol", "A/G Ratio", "Globulin",
  "AST/ALT Ratio", "Indirect Bilirubin", "BUN/Creatinine Ratio", "eGFR",
  "Estimated Average Glucose", "Beta Cell Function (%B)", "Insulin Sensitivity (%S)",
];

describe("Task 6 — derived/calculated parameter pages", () => {
  it("POSITIVE: all 12 derived parameters resolve to a page with the full template", () => {
    for (const c of ALL_12) {
      const p = getParameterPageByCanonical(c);
      expect(p, c).toBeTruthy();
      expect(p!.answerBlock?.trim().length, c).toBeGreaterThan(0); // answer-first block
      expect(p!.metaDescription.length, c).toBeGreaterThanOrEqual(80);
      expect(p!.lastReviewed, c).toBeTruthy(); // MedicalWebPage schema inputs
    }
  });

  it("POSITIVE: the three NEW pages state the 'calculated, moves with inputs' framing", () => {
    for (const c of NEW) {
      const p = getParameterPageByCanonical(c)!;
      const text = `${p.answerBlock} ${p.whatItIs} ${p.purpose ?? ""}`.toLowerCase();
      expect(/calculat|worked out|moves|shifts|rises and falls/.test(text), c).toBe(true);
    }
  });

  it("NEGATIVE: no duplicate title or meta description across ALL parameter pages", () => {
    const titles = PARAMETER_PAGES.map((p) => p.title);
    const metas = PARAMETER_PAGES.map((p) => p.metaDescription);
    expect(new Set(titles).size, "duplicate titles").toBe(titles.length);
    expect(new Set(metas).size, "duplicate metas").toBe(metas.length);
  });

  it("NEGATIVE: no new page crosses the T2 line (answer/whatItIs/purpose/highMeans/lowMeans)", () => {
    for (const c of NEW) {
      const p = getParameterPageByCanonical(c)!;
      for (const s of [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.highMeans ?? "", p.lowMeans ?? ""]) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), `${c}`).toEqual([]);
        expect(predictionViolations(s), `${c}`).toEqual([]);
      }
    }
  });

  it("EDGE: each new page has a valid slug + primary system (taxonomy attached)", () => {
    for (const c of NEW) {
      const p = getParameterPageByCanonical(c)!;
      expect(p.slug).toMatch(/^[a-z0-9-]+$/);
      expect(p.primarySystem.length).toBeGreaterThan(0);
    }
  });
});
