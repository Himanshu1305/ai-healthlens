/**
 * tests/overnight2-parameter-food.test.ts — OVERNIGHT2 Task 3: food sections on the
 * remaining parameter pages. The selenium parameter and the functional thyroid tests
 * gain a cited selenium card sourced from the selenium hub's own table (no food page
 * covers selenium), and the existing vitamin/mineral cards now link their new hub.
 * No invented connection: a parameter with no real nutrient link still gets nothing.
 */
import { describe, it, expect } from "vitest";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { getFoodHub } from "@/content/foods/data";

const THYROID = ["tsh", "total-t3", "total-t4", "free-t3-ft3", "free-t4-ft4", "reverse-t3"];

describe("OVERNIGHT2 Task 3 — positive", () => {
  it("selenium and the thyroid tests get a cited selenium card from the hub table", () => {
    const seleniumFoods = new Set((getFoodHub("selenium-rich-foods")?.foods ?? []).map((f) => f.food));
    for (const slug of ["selenium", ...THYROID]) {
      const s = parameterFoodSection(slug);
      expect(s, slug).not.toBeNull();
      expect(s!.framing, slug).toBe("provide");
      expect(s!.hubSlug, slug).toBe("selenium-rich-foods");
      expect(s!.foods.length, slug).toBeGreaterThanOrEqual(3);
      // Every listed food and its figure comes from the selenium hub — never invented.
      for (const f of s!.foods) {
        expect(seleniumFoods.has(f.name), `${slug}:${f.name}`).toBe(true);
        expect(["USDA", "ICMR-NIN"], `${slug}:${f.name}`).toContain(f.source);
      }
    }
  });

  it("the thyroid cards carry a cited lead sentence; the selenium card too", () => {
    for (const slug of ["selenium", ...THYROID]) {
      const s = parameterFoodSection(slug);
      expect(s!.lead, slug).toBeTruthy();
      expect(/\[[^\]]+\]/.test(s!.lead!), slug).toBe(true); // has a citation marker
    }
  });

  it("the existing vitamin/mineral cards now link their Task-2 hub", () => {
    const wired: Record<string, string> = {
      folate: "folate-rich-foods",
      "vitamin-c": "vitamin-c-rich-foods",
      "vitamin-a": "vitamin-a-rich-foods",
      potassium: "potassium-rich-foods",
      zinc: "zinc-rich-foods",
    };
    for (const [slug, hub] of Object.entries(wired)) {
      expect(parameterFoodSection(slug)?.hubSlug, slug).toBe(hub);
    }
  });
});

describe("OVERNIGHT2 Task 3 — negative", () => {
  it("no health-claim wording in any lead or mindful note", () => {
    const BANNED = /\beat\b[^.]*\bto\s+(?:fix|lower|raise|boost|treat|cure)|\bcures?\b|\btreats?\b|widely considered/i;
    for (const slug of ["selenium", ...THYROID, "uric-acid"]) {
      const s = parameterFoodSection(slug);
      const text = `${s?.lead ?? ""} ${s?.mindfulNote ?? ""}`;
      expect(BANNED.test(text), `${slug}: ${text.match(BANNED)?.[0]}`).toBe(false);
    }
  });

  it("a non-nutrient enzyme still gets no section (no invented connection)", () => {
    for (const slug of ["ggt", "ldh", "alt-sgpt"]) {
      expect(parameterFoodSection(slug), slug).toBeNull();
    }
  });
});
