/**
 * Content V2 — Phase 4: food sources, India AND international, foods only.
 * Only where diet is meaningful — padding is a failure, so the anti-padding
 * negatives (creatinine, eGFR, MCV, RDW have NO food section) matter most.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES, getParameterPageByCanonical } from "@/content/parameters/data";

const DOSE_RE = /\b\d[\d,]*(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)\b(?![/a-zA-Z])/i;
const SUPPLEMENT_RE = /\b(tablet|capsule|softgel|supplement|gummy|gummies|multivitamin)s?\b/i;
const INDIA_FOODS =
  /\b(ragi|dal|dals|methi|amla|paneer|jaggery|sesame|til|curd|bangda|mackerel|rohu|coconut|guava|groundnut|papaya|mango)\b/i;

function foodEntries() {
  return PARAMETER_PAGES.filter((p) => p.foodSources);
}

describe("contentv2 phase 4 — food sources (positive)", () => {
  it("key nutrients all have food sources, both regions, each cited", () => {
    for (const name of [
      "Vitamin D (25-OH)",
      "Vitamin B12",
      "Serum Iron",
      "Calcium",
      "Folate",
      "Vitamin C",
    ]) {
      const p = getParameterPageByCanonical(name)!;
      expect(p.foodSources, `${name} has no foodSources`).toBeTruthy();
      expect(p.foodSources!.indian?.foods.trim(), `${name} indian`).toBeTruthy();
      expect(p.foodSources!.international?.foods.trim(), `${name} international`).toBeTruthy();
      expect(p.foodSources!.indian!.source.document?.trim(), `${name} indian cite`).toBeTruthy();
      expect(
        p.foodSources!.international!.source.document?.trim(),
        `${name} intl cite`,
      ).toBeTruthy();
    }
  });

  it("the Indian entry names foods a reader in India would recognise", () => {
    for (const name of ["Calcium", "Folate", "Vitamin C", "Serum Iron"]) {
      const p = getParameterPageByCanonical(name)!;
      expect(
        INDIA_FOODS.test(p.foodSources!.indian!.foods),
        `${name} indian foods not India-specific: ${p.foodSources!.indian!.foods}`,
      ).toBe(true);
    }
  });
});

describe("contentv2 phase 4 — food sources (negative)", () => {
  it("no food section contains a dose, unit, or supplement product", () => {
    for (const p of foodEntries()) {
      for (const entry of [p.foodSources!.indian, p.foodSources!.international]) {
        if (!entry) continue;
        expect(DOSE_RE.test(entry.foods), `${p.canonical}: dose in "${entry.foods}"`).toBe(false);
        expect(
          SUPPLEMENT_RE.test(entry.foods),
          `${p.canonical}: supplement in "${entry.foods}"`,
        ).toBe(false);
      }
    }
  });

  it("creatinine, eGFR, MCV and RDW have NO food section (anti-padding)", () => {
    for (const name of ["Creatinine", "eGFR", "MCV", "RDW"]) {
      expect(
        getParameterPageByCanonical(name)!.foodSources,
        `${name} should have no food section`,
      ).toBeUndefined();
    }
  });

  it("no food claim is uncited (every present entry has a body)", () => {
    for (const p of foodEntries()) {
      for (const entry of [p.foodSources!.indian, p.foodSources!.international]) {
        if (!entry) continue;
        expect(entry.source.body.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("contentv2 phase 4 — food sources (edge)", () => {
  it("the schema supports a single-region entry (indian XOR international)", () => {
    // No nutrient here needed the fallback (both IFCT + USDA data existed for all),
    // but the type must permit it. Assert the shape allows one side to be omitted.
    const sample: NonNullable<
      (typeof PARAMETER_PAGES)[number]["foodSources"]
    > = { international: { foods: "x", source: { body: "USDA", detail: "", document: "USDA", year: "2024" } } };
    expect(sample.indian).toBeUndefined();
    expect(sample.international).toBeTruthy();
  });

  it("food sources are selective, not authored onto every parameter", () => {
    const withFood = foodEntries().length;
    expect(withFood).toBeGreaterThan(10);
    expect(withFood).toBeLessThan(40); // nowhere near all 151
  });

  it("Indian and international entries are genuinely different text", () => {
    for (const p of foodEntries()) {
      const inFoods = p.foodSources!.indian?.foods;
      const intl = p.foodSources!.international?.foods;
      if (inFoods && intl) expect(inFoods).not.toBe(intl);
    }
  });
});
