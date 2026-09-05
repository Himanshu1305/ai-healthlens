/**
 * tests/overnight2-linking.test.ts — OVERNIGHT2 Task 13: the internal-linking mesh
 * after 50 food pages + 14 hubs. Asserts the invariants a sweep must hold:
 *   1. every food hub links to a real parameter page;
 *   2. every parameter page with a food section links to a real hub;
 *   3. every food page links to at least one real hub;
 *   4. every article links to at least one real parameter page;
 * and that no internal food/hub link points at a non-existent route.
 * (Invariant 5 — /why-readmyreport parameter examples — is delivered in Task 15.)
 */
import { describe, it, expect } from "vitest";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedFoodHubs, getFoodHub } from "@/content/foods/data";
import { publishedParameterPages, getParameterPage, getParameterPageByCanonical } from "@/content/parameters/data";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { getAllArticles } from "@/content/learn/articles";
import { slugFromCanonical } from "@/lib/parameters/catalog";

const resolveParam = (c: string) => slugFromCanonical(c) ?? getParameterPageByCanonical(c)?.slug ?? null;

describe("OVERNIGHT2 Task 13 — the linking mesh", () => {
  it("1. every hub links to a real parameter page", () => {
    const hubs = publishedFoodHubs();
    expect(hubs.length).toBe(14);
    for (const h of hubs) {
      expect(h.parameterLinks.length, h.slug).toBeGreaterThanOrEqual(1);
      for (const l of h.parameterLinks) expect(getParameterPage(l.slug), `${h.slug}→${l.slug}`).not.toBeNull();
    }
  });

  it("2. every parameter food section links to a real hub (where it names one)", () => {
    for (const p of publishedParameterPages()) {
      const s = parameterFoodSection(p.slug);
      if (s?.hubSlug) expect(getFoodHub(s.hubSlug), `${p.slug}→${s.hubSlug}`).not.toBeNull();
    }
  });

  it("3. every food page links to at least one real hub", () => {
    for (const p of publishedFoodPages()) {
      const hubs = p.parameterLinks.map((l) => l.hubSlug).filter(Boolean) as string[];
      expect(hubs.length, `${p.slug} has a hub link`).toBeGreaterThanOrEqual(1);
      for (const h of hubs) expect(getFoodHub(h), `${p.slug}→${h}`).not.toBeNull();
    }
  });

  it("4. every article links to at least one real parameter page", () => {
    for (const a of getAllArticles()) {
      const resolved = (a.relatedParameters ?? []).map(resolveParam).filter(Boolean);
      expect(resolved.length, `${a.slug} resolvable param links`).toBeGreaterThanOrEqual(1);
    }
  });

  it("no food-page parameter link points at a non-existent parameter route", () => {
    for (const p of publishedFoodPages()) {
      for (const l of p.parameterLinks) {
        expect(getParameterPage(l.parameterSlug), `${p.slug}→${l.parameterSlug}`).not.toBeNull();
      }
    }
  });
});
