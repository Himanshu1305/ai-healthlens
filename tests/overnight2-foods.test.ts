/**
 * tests/overnight2-foods.test.ts — OVERNIGHT2 Task 4: the two gap food pages
 * (soybean, pumpkin seeds) that round the set to 50. Each must validate, carry
 * cited nutrients, link to at least one hub, and appear in the sitemap.
 */
import { describe, it, expect } from "vitest";
import { getFoodPage, publishedFoodPages, validateFoodPage } from "@/content/foods/food-pages";
import { getFoodHub } from "@/content/foods/data";
import sitemap from "@/app/sitemap";

const NEW = ["soybean", "pumpkin-seeds"];

describe("OVERNIGHT2 Task 4", () => {
  it("both new food pages exist and validate", () => {
    expect(publishedFoodPages().length).toBeGreaterThanOrEqual(50);
    for (const slug of NEW) {
      const p = getFoodPage(slug);
      expect(p, slug).not.toBeNull();
      expect(validateFoodPage(p!), slug).toEqual([]);
      expect(p!.nutrients.length, slug).toBeGreaterThanOrEqual(6);
    }
  });

  it("each links to at least one real hub", () => {
    for (const slug of NEW) {
      const hubs = getFoodPage(slug)!.parameterLinks.map((l) => l.hubSlug).filter(Boolean) as string[];
      expect(hubs.length, slug).toBeGreaterThanOrEqual(1);
      for (const h of hubs) expect(getFoodHub(h), `${slug} → ${h}`).not.toBeNull();
    }
  });

  it("both appear in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    for (const slug of NEW) {
      expect(urls.some((u) => u.endsWith(`/foods/${slug}`)), slug).toBe(true);
    }
  });
});
