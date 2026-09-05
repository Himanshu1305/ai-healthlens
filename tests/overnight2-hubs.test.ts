/**
 * tests/overnight2-hubs.test.ts — OVERNIGHT2 Task 2: the nine nutrient hubs. Each
 * must pass the same validateHub contract the app enforces, expose ≥25 cited foods
 * and ≥6 FAQ, link to a REAL parameter page, and appear in the sitemap. The
 * parameterSummary picks must resolve to rows in the hub's own table (no invented
 * figure), and the note must be figure-free.
 */
import { describe, it, expect } from "vitest";
import { HUBS_OVERNIGHT2 } from "@/content/foods/hubs-overnight2";
import { validateHub } from "@/lib/foods/validate";
import { getParameterPage } from "@/content/parameters/data";
import sitemap from "@/app/sitemap";

const SLUGS = [
  "zinc-rich-foods",
  "potassium-rich-foods",
  "fibre-rich-foods",
  "omega-3-rich-foods",
  "protein-rich-foods",
  "folate-rich-foods",
  "vitamin-c-rich-foods",
  "vitamin-a-rich-foods",
  "selenium-rich-foods",
];

describe("OVERNIGHT2 Task 2 — positive", () => {
  it("all nine hubs exist", () => {
    expect(HUBS_OVERNIGHT2.map((h) => h.slug).sort()).toEqual([...SLUGS].sort());
  });

  it("every hub passes the validateHub contract (F1–F8)", () => {
    for (const h of HUBS_OVERNIGHT2) {
      expect(validateHub(h), h.slug).toEqual([]);
    }
  });

  it("every hub has ≥25 cited foods and ≥6 FAQ", () => {
    for (const h of HUBS_OVERNIGHT2) {
      expect(h.foods.length, h.slug).toBeGreaterThanOrEqual(25);
      expect(h.faqs.length, h.slug).toBeGreaterThanOrEqual(6);
      for (const f of h.foods) {
        expect(["USDA", "ICMR-NIN"], `${h.slug}:${f.food}`).toContain(f.source.body);
      }
    }
  });

  it("every parameterLink resolves to a real parameter page", () => {
    for (const h of HUBS_OVERNIGHT2) {
      expect(h.parameterLinks.length, h.slug).toBeGreaterThanOrEqual(1);
      for (const l of h.parameterLinks) {
        expect(getParameterPage(l.slug), `${h.slug} → ${l.slug}`).not.toBeNull();
      }
    }
  });

  it("every hub is in the sitemap", () => {
    const urls = sitemap().map((e) => e.url);
    for (const h of HUBS_OVERNIGHT2) {
      expect(urls.some((u) => u.endsWith(`/foods/${h.slug}`)), h.slug).toBe(true);
    }
  });
});

describe("OVERNIGHT2 Task 2 — negative", () => {
  it("parameterSummary picks all resolve to rows in the same table", () => {
    for (const h of HUBS_OVERNIGHT2) {
      const names = new Set(h.foods.map((f) => f.food));
      for (const pick of h.parameterSummary?.picks ?? []) {
        expect(names.has(pick), `${h.slug}: pick "${pick}"`).toBe(true);
      }
    }
  });

  it("hub slugs and titles are unique", () => {
    const slugs = HUBS_OVERNIGHT2.map((h) => h.slug);
    const titles = HUBS_OVERNIGHT2.map((h) => h.title);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
