/**
 * tests/bigbatch-parameter-food.test.ts — BIGBATCH Phase 7: food sections on the
 * parameters with a REAL nutrient connection. The connection must be mapped (never
 * invented, E3); the five hub-linked parameters keep their own card (no double);
 * every food shown carries a cited figure; a diet-affected parameter (uric acid)
 * gets an honest "Foods to be mindful of" note, not a food list.
 */
import { describe, it, expect } from "vitest";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { getFoodHub } from "@/content/foods/data";

describe("BIGBATCH Phase 7 — positive", () => {
  it("iron-studies + vitamin/mineral parameters get a cited 'provide' section", () => {
    for (const slug of ["serum-iron", "ferritin", "tibc", "folate", "vitamin-c", "potassium", "zinc", "vitamin-a"]) {
      const s = parameterFoodSection(slug);
      expect(s, slug).not.toBeNull();
      expect(s!.framing).toBe("provide");
      expect(s!.foods.length).toBeGreaterThanOrEqual(1);
      for (const f of s!.foods) {
        expect(["ICMR-NIN", "USDA"]).toContain(f.source);
        expect(Number.isFinite(f.per100g)).toBe(true);
      }
    }
  });

  it("the section links to the matching hub where one exists (iron studies → iron hub)", () => {
    const s = parameterFoodSection("serum-iron")!;
    expect(s.hubSlug).toBe("iron-rich-foods");
    expect(getFoodHub(s.hubSlug!)).not.toBeNull();
    // the foods are sorted richest-first
    for (let i = 1; i < s.foods.length; i++) expect(s.foods[i - 1].per100g).toBeGreaterThanOrEqual(s.foods[i].per100g);
  });
});

describe("BIGBATCH Phase 7 — negative (critical): no invented connection, no double card", () => {
  it("a parameter with NO food connection gets NO section (E3)", () => {
    // NOTE: tsh moved out — OVERNIGHT2 Task 3 gives the thyroid tests a cited
    // selenium section (a real physiological link), so tsh is no longer connectionless.
    for (const slug of ["alt-sgpt", "ggt", "ldh", "psa", "troponin-i", "urine-ph", "cortisol"]) {
      expect(parameterFoodSection(slug), slug).toBeNull();
    }
  });

  it("the five hub-linked parameters are NOT in this map (they keep their own FoodSummaryCard — no double)", () => {
    for (const slug of ["hemoglobin", "calcium", "magnesium", "vitamin-b12", "vitamin-d-25-oh"]) {
      expect(parameterFoodSection(slug), slug).toBeNull();
    }
  });
});

describe("BIGBATCH Phase 7 — edge", () => {
  it("a diet-affected parameter shows an honest 'Foods to be mindful of' note, not an eat list", () => {
    const s = parameterFoodSection("uric-acid")!;
    expect(s.framing).toBe("mindful");
    expect(s.heading).toMatch(/mindful/i);
    expect(s.foods).toHaveLength(0);
    expect(s.mindfulNote).toMatch(/purine/i);
    expect(s.mindfulNote).not.toMatch(/\beat\b.*\bto\b/i);
  });

  it("the wiring is present on the parameter page (disjoint from the hub card)", async () => {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(new URL("../app/parameters/[slug]/page.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/parameterFoodSection\(p\.slug\)/);
    expect(src).toMatch(/!foodCard && foodSection/);
  });
});
