/**
 * tests/overnight2-food-images.test.ts — OVERNIGHT2 Task 19: Wikimedia Commons images
 * on food pages. Every entry is a verified, commercial-use-licensed Commons file with
 * meaningful alt, an author credit, an https licence deed and an https Commons File
 * page. The FoodPageView renders it lazily in a fixed-aspect box with attribution.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { FOOD_IMAGES, validateFoodImages } from "@/content/foods/food-images";
import { getFoodPage } from "@/content/foods/food-pages";

const root = fileURLToPath(new URL("..", import.meta.url));
const view = readFileSync(join(root, "components/FoodPageView.tsx"), "utf8");

describe("OVERNIGHT2 Task 19 — positive", () => {
  it("a verified batch of food images exists and every one passes the F6 contract", () => {
    expect(Object.keys(FOOD_IMAGES).length).toBeGreaterThanOrEqual(10);
    expect(validateFoodImages()).toEqual([]);
  });

  it("every image maps to a real published food page", () => {
    for (const slug of Object.keys(FOOD_IMAGES)) {
      expect(getFoodPage(slug), slug).not.toBeNull();
    }
  });

  it("every licence permits commercial use (no NonCommercial)", () => {
    for (const [slug, img] of Object.entries(FOOD_IMAGES)) {
      expect(/NonCommercial|CC BY-NC|-NC-/i.test(img.licenceName), slug).toBe(false);
      expect(img.licenceName).toMatch(/^(CC BY|CC BY-SA|CC0|Public domain)/);
    }
  });

  it("the view renders the image lazily, in a fixed-aspect box, with attribution", () => {
    expect(view).toMatch(/FOOD_IMAGES\[page\.slug\]/);
    expect(view).toMatch(/data-testid="food-image"/);
    expect(view).toMatch(/loading="lazy"/);
    expect(view).toMatch(/aspect-\[3\/2\]/); // prevents layout shift
    expect(view).toMatch(/width=\{1200\}/);
    expect(view).toMatch(/height=\{800\}/);
    expect(view).toMatch(/data-testid="food-image-credit"/);
  });
});

describe("OVERNIGHT2 Task 19 — negative", () => {
  it("every src is an https Commons upload URL and every alt is meaningful", () => {
    for (const [slug, img] of Object.entries(FOOD_IMAGES)) {
      expect(img.src, slug).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(/^image of/i.test(img.alt), slug).toBe(false);
      expect(img.alt.length, slug).toBeGreaterThan(10);
    }
  });
});
