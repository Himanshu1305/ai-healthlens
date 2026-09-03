/**
 * tests/foods-parameter-card.test.ts — FOODS Phase 6: the prominent food card on
 * the five matching parameter pages. Verifies the reverse map (parameter → hub),
 * that every pick resolves to a cited FoodRow, that the card never appears on a
 * parameter without a hub, and that the note is advice-free (F2 / 6.4).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { foodSummaryForParameter, publishedFoodHubs, validateHub } from "@/content/foods/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const EXPECTED: Record<string, string> = {
  hemoglobin: "iron-rich-foods",
  "vitamin-b12": "vitamin-b12-rich-foods",
  "vitamin-d-25-oh": "vitamin-d-rich-foods",
  calcium: "calcium-rich-foods",
  magnesium: "magnesium-rich-foods",
};

describe("Phase 6 — the parameter food card", () => {
  it("each of the five parameters resolves to its matching hub", () => {
    for (const [param, hubSlug] of Object.entries(EXPECTED)) {
      const s = foodSummaryForParameter(param);
      expect(s, param).not.toBeNull();
      expect(s!.hub.slug, param).toBe(hubSlug);
    }
  });

  it("every card shows 3–5 foods, each with a real cited figure", () => {
    for (const param of Object.keys(EXPECTED)) {
      const s = foodSummaryForParameter(param)!;
      expect(s.rows.length, param).toBeGreaterThanOrEqual(3);
      expect(s.rows.length, param).toBeLessThanOrEqual(5);
      for (const r of s.rows) {
        expect(Number.isFinite(r.per100g), `${param}:${r.food}`).toBe(true);
        expect(["ICMR-NIN", "USDA"]).toContain(r.source.body);
      }
    }
  });

  it("the note is advice-free (banned-phrase list) and figure-free", () => {
    for (const hub of publishedFoodHubs()) {
      // The note is scanned by validateHub via proseTexts — a clean hub means the
      // note carries no "eat X to fix Y" instruction and no uncited figure (6.4).
      expect(validateHub(hub), hub.slug).toEqual([]);
      if (hub.parameterSummary)
        expect(/\d+\s*(?:mg|µg|mcg|iu)\b/i.test(hub.parameterSummary.note), hub.slug).toBe(false);
    }
  });

  it("no card on a parameter WITHOUT a matching hub (e.g. ldl-cholesterol)", () => {
    expect(foodSummaryForParameter("ldl-cholesterol")).toBeNull();
    expect(foodSummaryForParameter("does-not-exist")).toBeNull();
  });

  it("the parameter page renders the card component", () => {
    const src = read("app/parameters/[slug]/page.tsx");
    expect(src).toMatch(/foodSummaryForParameter\(p\.slug\)/);
    expect(src).toMatch(/<FoodSummaryCard/);
  });

  it("every published hub with a summary has picks that exist in its table", () => {
    for (const hub of publishedFoodHubs()) {
      if (!hub.parameterSummary) continue;
      for (const name of hub.parameterSummary.picks)
        expect(hub.foods.some((f) => f.food === name), `${hub.slug}:${name}`).toBe(true);
    }
  });
});
