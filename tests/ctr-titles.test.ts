import { describe, it, expect } from "vitest";
import * as T from "@/lib/seo/ctr-titles";
import { FOOD_PAGES } from "@/content/foods/food-pages";
import { getFoodHub } from "@/content/foods/data";
import { langPagesAll } from "@/content/i18n/data";
import { LANG_CODES } from "@/content/i18n/config";

const BANNED = /\b(you have|diagnos|cure|treat(ment)?|dose|mg\/day)\b/i;

describe("CTR titles", () => {
  it("food pages: calories + protein, within 70, description within 155", () => {
    for (const p of FOOD_PAGES) {
      const t = T.foodPageTitle(p), d = T.foodPageDescription(p);
      expect(t.length, p.slug).toBeLessThanOrEqual(70);
      expect(t).toContain(p.name);
      expect(d.length, p.slug).toBeLessThanOrEqual(155);
      expect(`${t} ${d}`).not.toMatch(BANNED);
    }
    const c = FOOD_PAGES.find((p) => p.slug === "coconut")!;
    expect(T.foodPageTitle(c)).toBe("Coconut Nutrition per 100g: 354 Calories, 3.3g Protein");
  });
  it("hub title matches the search and stays within 60", () => {
    const h = getFoodHub("zinc-rich-foods")!;
    expect(T.hubTitle(h)).toMatch(/^Foods High in Zinc: Top \d+ Sources per 100g$/);
    expect(T.hubTitle(h).length).toBeLessThanOrEqual(60);
    expect(T.hubDescription(h).length).toBeLessThanOrEqual(155);
  });
  it("understand titles lead with 'normal range'", () => {
    expect(T.understandTitle("Understanding your Vitamin B12 results")).toBe("Vitamin B12 Normal Range: What High or Low Results Mean");
    expect(T.understandTitle("Something else")).toBe("Something else");
  });
  it("native pages carry 'meaning in <language>' and stay safe", () => {
    for (const l of LANG_CODES) for (const p of langPagesAll(l)) {
      const t = T.langParamTitle(l, p.testName, p.h1);
      expect(t).toContain(p.testName.trim());
      expect(t).not.toMatch(BANNED);
      expect(T.langParamDescription(l, p.testName, p.metaDescription).length).toBeLessThanOrEqual(170);
    }
    expect(T.langParamTitle("ta", "MCHC", "x")).toBe("MCHC Meaning in Tamil: Normal Range, High & Low");
    expect(T.langParamTitle("hi", "Neutrophils", "x")).toBe("Neutrophils Test in Hindi: Kya Hota Hai, Normal Range");
  });
});
