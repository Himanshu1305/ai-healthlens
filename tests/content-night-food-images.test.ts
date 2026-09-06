/**
 * tests/content-night-food-images.test.ts — CONTENT_NIGHT Task 6. The 30 food pages
 * that shipped without a picture now carry a Wikimedia Commons image, each sourced
 * from the Commons API and filtered to a commercial-use licence. This guards the new
 * batch specifically (the OVERNIGHT2 test guards the F6 contract over ALL entries):
 * every new slug resolves to a real food page, carries a real licence + attribution,
 * and a food page that still has no image must render cleanly (image is optional).
 */
import { describe, it, expect } from "vitest";
import { FOOD_IMAGES, validateFoodImages } from "@/content/foods/food-images";
import { getFoodPage, FOOD_PAGES } from "@/content/foods/food-pages";

/** The 30 pages CONTENT_NIGHT Task 6 added images for. */
const TASK6_SLUGS = [
  "apple", "avocado", "barley", "broccoli", "cauliflower", "chana", "coconut",
  "cucumber", "curd", "flaxseed", "garlic", "grapes", "kiwi", "lemon", "milk",
  "mushroom", "oats", "onion", "orange", "paneer", "papaya", "pear", "pineapple",
  "pumpkin", "pumpkin-seeds", "rajma", "soybean", "sweet-potato", "walnuts", "watermelon",
];

describe("Task 6 — food images (positive)", () => {
  it("every Task 6 food now has an image on a real published page", () => {
    for (const slug of TASK6_SLUGS) {
      const img = FOOD_IMAGES[slug];
      expect(img, `${slug} image`).toBeTruthy();
      expect(getFoodPage(slug), `${slug} page`).not.toBeNull();
    }
  });

  it("every Task 6 image has non-empty alt text and an attribution credit", () => {
    for (const slug of TASK6_SLUGS) {
      const img = FOOD_IMAGES[slug];
      expect(img.alt.trim().length, `${slug} alt`).toBeGreaterThan(10);
      expect(/^image of/i.test(img.alt), `${slug} weak alt`).toBe(false);
      expect(img.credit.trim().length, `${slug} credit`).toBeGreaterThan(0);
    }
  });
});

describe("Task 6 — food images (negative)", () => {
  it("no image ships without a verified commercial licence or with an empty src", () => {
    expect(validateFoodImages()).toEqual([]);
    for (const slug of TASK6_SLUGS) {
      const img = FOOD_IMAGES[slug];
      expect(img.licenceName, `${slug} licence`).toMatch(/^(CC BY|CC BY-SA|CC0|Public domain)/);
      expect(/NonCommercial|CC BY-NC|-NC-/i.test(img.licenceName), `${slug} NC`).toBe(false);
      expect(img.src, `${slug} src`).toMatch(/^https:\/\/upload\.wikimedia\.org\/\S+/);
      expect(img.src.includes("?utm"), `${slug} tracking param`).toBe(false);
      expect(img.sourceUrl, `${slug} sourceUrl`).toMatch(/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
});

describe("Task 6 — food images (edge)", () => {
  it("a food page that still has no image is valid — the image is optional", () => {
    const withoutImage = FOOD_PAGES.filter((p) => !FOOD_IMAGES[p.slug]);
    // The batch is not exhaustive; pages without an image must still be real pages
    // that render (FoodPageView guards on FOOD_IMAGES[page.slug] before rendering it).
    for (const p of withoutImage) {
      expect(getFoodPage(p.slug), p.slug).not.toBeNull();
      expect(p.slug.trim().length).toBeGreaterThan(0);
    }
    // Sanity: the record only ever holds entries keyed by a real food page.
    for (const slug of Object.keys(FOOD_IMAGES)) {
      expect(getFoodPage(slug), slug).not.toBeNull();
    }
  });
});
