/**
 * tests/overnight2-dietary.test.ts — OVERNIGHT2 Task 6: cited "Dietary factors"
 * notes on the non-nutrient parameters whose result responds to diet (glucose,
 * HbA1c, cholesterol, LDL, triglycerides, urea, creatinine). Each note is cited,
 * links to a relevant hub, and makes no treatment claim. A dietary parameter must
 * NOT also spawn a provide-style FoodSummaryCard (no double card).
 */
import { describe, it, expect } from "vitest";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { foodSummaryForParameter, getFoodHub } from "@/content/foods/data";

const DIETARY: Record<string, string> = {
  "fasting-glucose": "fibre-rich-foods",
  hba1c: "fibre-rich-foods",
  "total-cholesterol": "fibre-rich-foods",
  "ldl-cholesterol": "fibre-rich-foods",
  triglycerides: "omega-3-rich-foods",
  urea: "protein-rich-foods",
  creatinine: "protein-rich-foods",
};

describe("OVERNIGHT2 Task 6 — positive", () => {
  it("each parameter shows a cited Dietary factors note linking a real hub", () => {
    for (const [slug, hub] of Object.entries(DIETARY)) {
      const s = parameterFoodSection(slug);
      expect(s, slug).not.toBeNull();
      expect(s!.framing, slug).toBe("dietary");
      expect(s!.heading, slug).toBe("Dietary factors");
      expect(s!.hubSlug, slug).toBe(hub);
      expect(getFoodHub(hub), `${slug} → ${hub}`).not.toBeNull();
      // The note carries at least one bracketed citation.
      expect(/\[[^\]]+\]/.test(s!.mindfulNote ?? ""), slug).toBe(true);
    }
  });
});

describe("OVERNIGHT2 Task 6 — negative", () => {
  it("no dietary parameter also shows a FoodSummaryCard (no double card)", () => {
    for (const slug of Object.keys(DIETARY)) {
      expect(foodSummaryForParameter(slug), slug).toBeNull();
    }
  });

  it("no dietary note contains a treatment or 'eat X to fix' claim", () => {
    const BANNED = /\beat\b[^.]*\bto\s+(?:fix|lower|raise|cut|reduce|treat|cure)|\bcures?\b|\btreats?\b|will (?:lower|raise|fix)/i;
    for (const slug of Object.keys(DIETARY)) {
      const note = parameterFoodSection(slug)!.mindfulNote!;
      expect(BANNED.test(note), `${slug}: ${note.match(BANNED)?.[0]}`).toBe(false);
    }
  });
});
