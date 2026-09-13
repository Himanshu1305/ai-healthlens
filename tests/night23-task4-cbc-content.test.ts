/**
 * tests/night23-task4-cbc-content.test.ts — NIGHT23 Task 4 (CBC content pages for
 * the genuinely-missing absolute differential counts: AMC, AEC, ABC).
 */
import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { resolveAlias } from "@/lib/parameters/aliases";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW = ["Absolute Monocyte Count", "Absolute Eosinophil Count", "Absolute Basophil Count"];

describe("Task 4 — CBC content pages (AMC/AEC/ABC)", () => {
  it("POSITIVE: all 3 render with the full template + taxonomy wiring", () => {
    for (const c of NEW) {
      const p = getParameterPageByCanonical(c)!;
      expect(p, c).toBeTruthy();
      expect(p.answerBlock?.trim().length, c).toBeGreaterThan(0);
      expect(p.primarySystem).toBe("blood-haemoglobin");
      expect(p.secondarySystems).toContain("inflammation-immunity");
      expect(p.lastReviewed).toBeTruthy();
    }
  });

  it("POSITIVE: the AMC/AEC/ABC abbreviations resolve via alias", () => {
    expect(resolveAlias("AMC")).toBe("Absolute Monocyte Count");
    expect(resolveAlias("AEC")).toBe("Absolute Eosinophil Count");
    expect(resolveAlias("ABC")).toBe("Absolute Basophil Count");
  });

  it("NEGATIVE: no new page states a diagnosis or prediction (T2 gate)", () => {
    for (const c of NEW) {
      const p = getParameterPageByCanonical(c)!;
      for (const s of [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.highMeans ?? "", p.lowMeans ?? ""]) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), c).toEqual([]);
        expect(predictionViolations(s), c).toEqual([]);
      }
    }
  });

  it("EDGE: slugs are valid and distinct", () => {
    const slugs = NEW.map((c) => getParameterPageByCanonical(c)!.slug);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
    expect(new Set(slugs).size).toBe(3);
  });
});
