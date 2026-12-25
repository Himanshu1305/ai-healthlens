import { describe, it, expect } from "vitest";
import { foodLinkForResult } from "@/lib/results/food-link";
import { FOOD_HUBS } from "@/content/foods/data";

describe("foods-rich-in link on results", () => {
  it("never shows for a normal, high or critical result", () => {
    for (const flag of ["normal", "high", "borderline_high", "critical_low", "critical_high"]) {
      expect(foodLinkForResult("Vitamin B12", flag)).toBeNull();
    }
  });
  it("shows a cited hub for at least one low nutrient result", () => {
    const hits = ["Vitamin B12", "Haemoglobin", "Hemoglobin", "Vitamin D (25-OH)", "Calcium", "Magnesium", "Ferritin", "Serum Iron"]
      .map((c) => foodLinkForResult(c, "low"))
      .filter(Boolean);
    expect(hits.length).toBeGreaterThan(0);
    const hubSlugs = new Set(FOOD_HUBS.map((h) => h.slug));
    for (const h of hits) expect(hubSlugs.has(h!.href.replace("/foods/", ""))).toBe(true);
  });
  it("gives nothing for a test with no food connection", () => {
    expect(foodLinkForResult("ALT (SGPT)", "low")).toBeNull();
    expect(foodLinkForResult("Unknown Assay", "low")).toBeNull();
  });
});
