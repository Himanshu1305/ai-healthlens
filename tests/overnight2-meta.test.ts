/**
 * tests/overnight2-meta.test.ts — OVERNIGHT2 Task 14: meta descriptions across every
 * page type (parameters, food pages, nutrient hubs, articles) are all ≤155 chars,
 * ≥120, and unique — no two pages share a description after the content additions.
 */
import { describe, it, expect } from "vitest";
import { publishedParameterPages } from "@/content/parameters/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedFoodHubs } from "@/content/foods/data";
import { getAllArticles } from "@/content/learn/articles";

function allMetas(): Array<{ id: string; meta: string }> {
  return [
    ...publishedParameterPages().map((p) => ({ id: `param:${p.slug}`, meta: p.metaDescription })),
    ...publishedFoodPages().map((f) => ({ id: `food:${f.slug}`, meta: f.metaDescription })),
    ...publishedFoodHubs().map((h) => ({ id: `hub:${h.slug}`, meta: h.metaDescription })),
    ...getAllArticles().map((a) => ({ id: `article:${a.slug}`, meta: a.description })),
  ];
}

describe("OVERNIGHT2 Task 14 — meta descriptions", () => {
  it("every meta description is 120–155 chars", () => {
    for (const { id, meta } of allMetas()) {
      expect(meta.length, `${id} too short`).toBeGreaterThanOrEqual(120);
      expect(meta.length, `${id} too long`).toBeLessThanOrEqual(155);
    }
  });

  it("no two pages share a meta description", () => {
    const metas = allMetas();
    const seen = new Map<string, string>();
    const dups: string[] = [];
    for (const { id, meta } of metas) {
      const key = meta.trim().toLowerCase();
      if (seen.has(key)) dups.push(`${id} == ${seen.get(key)}`);
      else seen.set(key, id);
    }
    expect(dups, dups.join(" | ")).toEqual([]);
  });
});
