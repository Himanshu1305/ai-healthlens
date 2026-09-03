/**
 * tests/foods-model.test.ts — FOODS Phase 1: the nutrient-hub content model,
 * route wiring, and the verify-content guard (validateHub). The guard is the
 * single source of truth for F1 (cited figures), F2/F3/F4 (no claim/hedge/
 * diagnosis), ≥6 FAQ, and F6 (image licence + attribution).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { validateHub, FOOD_HUBS, getFoodHub } from "@/content/foods/data";
import type { NutrientHub } from "@/content/foods/types";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

function validHub(): NutrientHub {
  return {
    slug: "iron-rich-foods",
    nutrient: "Iron",
    h1: "Iron-rich foods: what they contain and why iron matters",
    title: "Iron-rich foods: what they contain",
    metaDescription:
      "Iron-rich foods with per-100g figures cited to ICMR-NIN and USDA, plus what affects how much your body absorbs — heme, non-heme, vitamin C and phytates.",
    primaryKeyword: "iron rich foods",
    opening: "Iron is needed to make haemoglobin, the protein in red blood cells that carries oxygen [WHO].",
    tableHeading: "How much iron is in common foods",
    tableIntro: "Figures are per 100 g edible portion, from published composition data.",
    foods: [
      { food: "Spinach", per100g: 2.7, unit: "mg", type: "Non-heme", veg: true, source: { body: "USDA", detail: "FoodData Central" } },
      { food: "Sesame seeds", per100g: 14.6, unit: "mg", type: "Non-heme", veg: true, source: { body: "USDA", detail: "FoodData Central" } },
    ],
    absorption: {
      heading: "What affects how much iron your body absorbs",
      intro: "How much iron a food contains is only half the story.",
      points: [{ text: "Vitamin C improves absorption of non-heme iron from plants [ICMR-NIN]." }],
    },
    vegetarian: { heading: "Vegetarian and vegan sources", body: "Plant iron is non-heme and absorbs less efficiently [ICMR-NIN]." },
    parameterHeading: "Iron and your blood test",
    parameterIntro: "Iron status shows up in several tests, including haemoglobin.",
    parameterLinks: [{ slug: "hemoglobin", label: "Understand your haemoglobin result" }],
    faqs: [
      { q: "Which foods have the most iron?", a: "Organ meats and seeds are among the richest [USDA]." },
      { q: "What are the best vegetarian sources of iron?", a: "Legumes, seeds and dark leafy greens [ICMR-NIN]." },
      { q: "Does tea affect iron absorption?", a: "Tannins in tea and coffee reduce non-heme absorption [WHO]." },
      { q: "How much iron does an adult need per day?", a: "An adult needs roughly 17 mg per day [ICMR-NIN]." },
      { q: "Can you get too much iron from food?", a: "Excess from food alone is uncommon in healthy people [WHO]." },
      { q: "Which fruits contain iron?", a: "Dates and dried fruit contribute modest amounts [USDA]." },
    ],
    sources: [
      { label: "USDA", document: "FoodData Central", url: "https://fdc.nal.usda.gov/" },
      { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017", url: "https://www.nin.res.in/" },
    ],
    images: [],
    publishEnv: "production",
    lastReviewed: "2026-09-03",
  };
}

describe("Phase 1 — positive: the model + route", () => {
  it("validateHub accepts a complete, cited hub", () => {
    expect(validateHub(validHub())).toEqual([]);
  });
  it("the route + index read from the registry (getFoodHub / publishedFoodHubs)", () => {
    const route = read("app/foods/[slug]/page.tsx");
    const index = read("app/foods/page.tsx");
    expect(route).toMatch(/getFoodHub\(slug\)/);
    expect(route).toMatch(/generateStaticParams[\s\S]*?publishedFoodHubs\(\)/);
    expect(index).toMatch(/publishedFoodHubs\(\)/);
    expect(index).toMatch(/data-testid="hub-list"/);
  });
  it("the sitemap and verifiers include the foods type", () => {
    expect(read("app/sitemap.ts")).toMatch(/publishedFoodHubs\(\)[\s\S]*?\/foods\/\$\{h\.slug\}/);
    expect(read("scripts/verify-content.ts")).toMatch(/scanFoods\(\)/);
    expect(read("scripts/verify-seo.ts")).toMatch(/publishedFoodHubs\(\)/);
  });
  it("FOOD_HUBS is a real array and getFoodHub resolves a registered slug or null", () => {
    expect(Array.isArray(FOOD_HUBS)).toBe(true);
    expect(getFoodHub("does-not-exist")).toBeNull();
  });
});

describe("Phase 1 — negative (critical): the guard rejects violations", () => {
  it("an UNCITED figure fails (F1)", () => {
    const h = validHub();
    h.foods[0].source = { body: "", detail: "" };
    expect(validateHub(h).some((e) => /no citation body/.test(e))).toBe(true);
  });
  it("a figure cited to a non-ICMR/USDA source fails (F1)", () => {
    const h = validHub();
    h.foods[0].source = { body: "Wikipedia", detail: "Iron" };
    expect(validateHub(h).some((e) => /must be ICMR-NIN or USDA/.test(e))).toBe(true);
  });
  it("a banned health-claim phrase fails (F2)", () => {
    const h = validHub();
    h.faqs[0].a = "Spinach is the best food for anaemia and will fix your iron.";
    expect(validateHub(h).some((e) => /health claim|will raise|F2/.test(e))).toBe(true);
  });
  it('"widely considered" fails (F3)', () => {
    const h = validHub();
    h.opening = "Spinach is widely considered rich in iron [ICMR-NIN].";
    expect(validateHub(h).some((e) => /widely considered/.test(e))).toBe(true);
  });
  it("fewer than 6 FAQ pairs fails", () => {
    const h = validHub();
    h.faqs = h.faqs.slice(0, 5);
    expect(validateHub(h).some((e) => /FAQ pairs \(<6\)/.test(e))).toBe(true);
  });
  it("an image without attribution / licence fails (F6)", () => {
    const h = validHub();
    h.images = [{ src: "/x.jpg", alt: "A bowl of cooked spinach", credit: "", licenceName: "", licenceUrl: "http://x", sourceUrl: "https://example.com/x" }];
    const errs = validateHub(h);
    expect(errs.some((e) => /attribution credit|licence name|not from Wikimedia/.test(e))).toBe(true);
  });
  it("a prose figure with no citation fails (F1)", () => {
    const h = validHub();
    h.faqs[3].a = "An adult needs roughly 17 mg per day.";
    expect(validateHub(h).some((e) => /prose figure without a citation/.test(e))).toBe(true);
  });
});

describe("Phase 1 — edge", () => {
  it("a hub with no image validates", () => {
    const h = validHub();
    h.images = [];
    expect(validateHub(h)).toEqual([]);
  });
  it("the composition table scrolls within its container at 390px (overflow-x-auto)", () => {
    expect(read("app/foods/[slug]/page.tsx")).toMatch(/overflow-x-auto[\s\S]*?data-testid="composition-table"/);
  });
});
