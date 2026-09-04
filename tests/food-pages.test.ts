/**
 * tests/food-pages.test.ts — BIGBATCH Phase 6: the individual food pages. Every
 * generated page must be valid (validateFoodPage — cited figures, ≥8 nutrients,
 * ≥5 FAQ, ≥1 real parameter link, no health claims, no "widely considered"),
 * uniquely titled, and correctly linked. The index lists them all.
 */
import { describe, it, expect } from "vitest";
import { publishedFoodPages, validateFoodPage } from "@/content/foods/food-pages";
import { getParameterPage } from "@/content/parameters/data";
import { getFoodHub } from "@/content/foods/data";

const pages = publishedFoodPages();

describe("Phase 6 — positive", () => {
  it("there are food pages, and every one is valid (G1–G5)", () => {
    expect(pages.length).toBeGreaterThanOrEqual(40);
    for (const p of pages) expect(validateFoodPage(p), p.slug).toEqual([]);
  });

  it("every page has a unique title and a unique slug", () => {
    const titles = pages.map((p) => p.title);
    const slugs = pages.map((p) => p.slug);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("every parameter link points to a REAL parameter page, and every hub link to a real hub", () => {
    for (const p of pages) {
      expect(p.parameterLinks.length, p.slug).toBeGreaterThanOrEqual(1);
      for (const l of p.parameterLinks) {
        expect(getParameterPage(l.parameterSlug), `${p.slug} → ${l.parameterSlug}`).not.toBeNull();
        if (l.hubSlug) expect(getFoodHub(l.hubSlug), `${p.slug} → hub ${l.hubSlug}`).not.toBeNull();
      }
    }
  });

  it("every nutrient figure is cited to ICMR-NIN or USDA (G1)", () => {
    for (const p of pages) {
      expect(p.nutrients.length, p.slug).toBeGreaterThanOrEqual(8);
      for (const n of p.nutrients) {
        expect(["ICMR-NIN", "USDA"], `${p.slug}:${n.nutrient}`).toContain(n.source.body);
        expect(Number.isFinite(n.per100g)).toBe(true);
      }
    }
  });
});

describe("Phase 6 — negative (critical): no health claims, no uncited figures", () => {
  const BANNED = /widely considered|\beat\b[^.]*\bto\s+(?:fix|lower|treat|cure|prevent)|\bwill\s+(?:raise|lower|cure|prevent)|best\s+(?:food|fruit)\s+for|\bcures?\b|\btreats?\b|\bprevents?\s+(?:diabetes|an[ae]mia|cancer|disease)|diagnos/i;
  const FIGURE = /\d+(?:\.\d+)?\s*(?:mg|µg|mcg|iu|kcal|%)\b/i;
  const CITED = /\[[^\]]+\]/;

  it("no page contains a banned health-claim phrase", () => {
    for (const p of pages) {
      const prose = [p.opening, p.vegNotes ?? "", ...p.parameterLinks.map((l) => l.fact), ...p.faqs.flatMap((f) => [f.q, f.a])].join("  ");
      expect(BANNED.test(prose), `${p.slug}: "${prose.match(BANNED)?.[0]}"`).toBe(false);
    }
  });

  it("every prose figure carries a bracketed citation", () => {
    for (const p of pages) {
      const prose = [p.opening, p.vegNotes ?? "", ...p.parameterLinks.map((l) => l.fact), ...p.faqs.flatMap((f) => [f.a])];
      for (const t of prose) {
        if (FIGURE.test(t)) expect(CITED.test(t), `${p.slug}: "${t.slice(0, 70)}"`).toBe(true);
      }
    }
  });
});

describe("Phase 6 — edge", () => {
  it("a food that maps to multiple hubs links to all of them (e.g. spinach → iron/calcium/magnesium)", () => {
    const spinach = pages.find((p) => p.slug === "spinach");
    expect(spinach).toBeTruthy();
    const hubs = new Set(spinach!.parameterLinks.map((l) => l.hubSlug).filter(Boolean));
    expect(hubs.has("iron-rich-foods")).toBe(true);
    expect(hubs.has("calcium-rich-foods")).toBe(true);
    expect(hubs.has("magnesium-rich-foods")).toBe(true);
  });

  it("a food with no matching hub still links to at least one parameter (e.g. apple)", () => {
    const apple = pages.find((p) => p.slug === "apple");
    expect(apple).toBeTruthy();
    expect(apple!.parameterLinks.length).toBeGreaterThanOrEqual(1);
    expect(apple!.parameterLinks.every((l) => !l.hubSlug || getFoodHub(l.hubSlug))).toBe(true);
  });

  it("every meta description is 120–155 chars", () => {
    for (const p of pages) {
      expect(p.metaDescription.length, p.slug).toBeGreaterThanOrEqual(120);
      expect(p.metaDescription.length, p.slug).toBeLessThanOrEqual(155);
    }
  });
});
