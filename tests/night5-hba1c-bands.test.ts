/**
 * tests/night5-hba1c-bands.test.ts — NIGHT5 Task 2. Verifies (as a durable test,
 * not a one-off live click) that the HbA1c authored VALUE_BANDS render via
 * valueBandScale with the correct band highlighted at every guideline boundary, and
 * that NO band label / body copy asserts a condition ("you have diabetes"). This
 * closes the open PROJECT_CONTEXT item "HbA1c full named bands — needs verification".
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { valueBandScale } from "@/lib/results/value-band-scale";
import { VALUE_BANDS } from "@/content/parameters/value-bands";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("NIGHT5 Task 2 — HbA1c named bands render correctly + T2-clean", () => {
  it("POSITIVE: three named bands (below / prediabetes / diabetes), ordered low→high", () => {
    const scale = valueBandScale("HbA1c", 5.4);
    expect(scale).not.toBeNull();
    expect(scale!.bands.map((b) => b.label)).toEqual([
      "Below the prediabetes range",
      "Prediabetes range",
      "Diabetes range",
    ]);
    expect(scale!.source).toBe("ADA");
  });

  it("POSITIVE: the value is highlighted in the correct band", () => {
    expect(valueBandScale("HbA1c", 5.4)!.activeIndex).toBe(0);
    expect(valueBandScale("HbA1c", 6.0)!.activeIndex).toBe(1);
    expect(valueBandScale("HbA1c", 8.0)!.activeIndex).toBe(2);
  });

  it("EDGE: boundary values 5.6 / 5.7 / 6.4 / 6.5 land in exactly one band ([low,high))", () => {
    expect(valueBandScale("HbA1c", 5.6)!.activeIndex, "5.6 → below").toBe(0);
    expect(valueBandScale("HbA1c", 5.7)!.activeIndex, "5.7 → prediabetes").toBe(1);
    expect(valueBandScale("HbA1c", 6.4)!.activeIndex, "6.4 → prediabetes").toBe(1);
    expect(valueBandScale("HbA1c", 6.5)!.activeIndex, "6.5 → diabetes").toBe(2);
  });

  it("NEGATIVE: no band label or body copy asserts a condition (T2 gate)", () => {
    const sets = VALUE_BANDS["HbA1c"];
    let checked = 0;
    for (const set of sets) {
      for (const b of set.bands) {
        const blob = [b.label, b.whatItMeans, ...(b.discussWithDoctor ?? [])].join("  ");
        checked++;
        expect(diagnosticInferenceViolations(blob), b.label).toHaveLength(0);
        expect(predictionViolations(blob), b.label).toHaveLength(0);
        // Never "you have diabetes" or equivalent — labels name the RANGE only.
        expect(/you have (diabetes|prediabetes)/i.test(blob), b.label).toBe(false);
        expect(b.label.toLowerCase()).toContain("range");
      }
    }
    expect(checked).toBe(3);
  });
});
