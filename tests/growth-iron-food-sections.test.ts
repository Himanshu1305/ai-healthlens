/**
 * tests/growth-iron-food-sections.test.ts — GROWTH Task 2. The iron-study
 * parameters (ferritin, transferrin, serum-iron, TIBC) each show a food section
 * with 3–5 cited foods, a link to the iron hub, and a cited note on absorption
 * factors. The note is composition/function only — no health claim, no dose.
 */
import { describe, it, expect } from "vitest";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { getParameterPage } from "@/content/parameters/data";

const IRON_PARAMS = ["ferritin", "transferrin", "serum-iron", "tibc"];
const BANNED = ["cure", "treat", "diagnose", "eat this to", "will fix", "prevents disease"];

describe("GROWTH Task 2 — iron-study food sections", () => {
  it("every iron parameter page exists and is published", () => {
    for (const slug of IRON_PARAMS) {
      const p = getParameterPage(slug);
      expect(p, slug).not.toBeNull();
    }
  });

  it("each shows a provide section with 3–5 cited foods and the iron hub link", () => {
    for (const slug of IRON_PARAMS) {
      const s = parameterFoodSection(slug);
      expect(s, slug).not.toBeNull();
      expect(s!.framing, slug).toBe("provide");
      expect(s!.foods.length, slug).toBeGreaterThanOrEqual(3);
      expect(s!.foods.length, slug).toBeLessThanOrEqual(5);
      expect(s!.hubSlug, slug).toBe("iron-rich-foods");
      for (const f of s!.foods) {
        expect(f.source.trim().length, `${slug}/${f.name}`).toBeGreaterThan(0);
        expect(f.per100g, `${slug}/${f.name}`).toBeGreaterThan(0);
      }
    }
  });

  it("each carries a cited absorption note with no health claim", () => {
    for (const slug of IRON_PARAMS) {
      const s = parameterFoodSection(slug);
      expect(s!.absorptionNote, slug).toBeTruthy();
      expect(s!.absorptionNote!, slug).toMatch(/\[[^\]]+\]/); // inline citation
      const lower = s!.absorptionNote!.toLowerCase();
      for (const phrase of BANNED) expect(lower.includes(phrase), `${slug}: "${phrase}"`).toBe(false);
    }
  });

  it("a parameter with no nutrient connection gets no section", () => {
    // ALT (SGPT) is a liver enzyme with no mapped food connection (E3).
    expect(parameterFoodSection("alt")).toBeNull();
  });
});
