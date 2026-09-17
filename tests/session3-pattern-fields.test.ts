/**
 * tests/session3-pattern-fields.test.ts — Session 3 Task 1. Every pattern page
 * now carries a comfortNote and benign commonCauses (listed first), an optional
 * food hub and an optional cited lifestyle note. Every new string stays on the
 * factual side of the T2 line and names no serious condition.
 */
import { describe, it, expect } from "vitest";
import { PATTERN_PAGES } from "@/content/patterns/data";
import { publishedFoodHubs } from "@/content/foods/data";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

// Serious conditions must never appear in a reassurance field.
const SERIOUS = [
  "cancer", "malignancy", "tumour", "tumor", "leukaemia", "leukemia", "failure",
  "cirrhosis", "hepatitis", "disease", "diabetes", "anaemia", "anemia",
];
// Prescriptive language must never appear (word-boundary, so "intake" is fine).
const PRESCRIPTIVE = [
  /\byou should take\b/i,
  /\btake (iron|a supplement|supplements|vitamin|medication)\b/i,
  /\bstop eating\b/i,
  /\bstart taking\b/i,
];

const hubSlugs = new Set(publishedFoodHubs().map((h) => h.slug));

describe("Task 1 — comfort, common causes, food, lifestyle", () => {
  it("all 20 pattern pages have a comfortNote and ≥2 commonCauses", () => {
    expect(PATTERN_PAGES.length).toBe(33); // NIGHT5 Task 16 +10
    for (const p of PATTERN_PAGES) {
      expect(p.comfortNote.trim().length, p.slug).toBeGreaterThan(0);
      expect(p.commonCauses.length, p.slug).toBeGreaterThanOrEqual(2);
      for (const c of p.commonCauses) {
        expect(c.cause.trim().length, p.slug).toBeGreaterThan(0);
        expect(c.source.body.trim().length, `${p.slug} cited`).toBeGreaterThan(0);
      }
    }
  });

  it("every foodHubSlug resolves to a published food hub", () => {
    for (const p of PATTERN_PAGES) {
      if (p.foodHubSlug) expect(hubSlugs.has(p.foodHubSlug), `${p.slug} → ${p.foodHubSlug}`).toBe(true);
    }
  });

  it("lifestyleNote always carries a lifestyleSource, and is absent on CBC/thyroid patterns", () => {
    for (const p of PATTERN_PAGES) {
      if (p.lifestyleNote) expect(p.lifestyleSource, `${p.slug} lifestyleSource`).toBeTruthy();
      // Guardrail from the spec: never add lifestyle notes to CBC or thyroid patterns.
      if (p.relatedPanelSlug === "cbc" || p.relatedPanelSlug === "thyroid") {
        expect(p.lifestyleNote, `${p.slug} must not have lifestyle`).toBeUndefined();
      }
    }
  });

  it("negative: no T2/T3 violation in any comfortNote, commonCause or lifestyleNote", () => {
    for (const p of PATTERN_PAGES) {
      const strings = [p.comfortNote, ...p.commonCauses.map((c) => c.cause), p.lifestyleNote ?? ""];
      for (const s of strings) {
        if (!s) continue;
        expect(diagnosticInferenceViolations(s), `${p.slug}: "${s}"`).toHaveLength(0);
        expect(predictionViolations(s), `${p.slug}: "${s}"`).toHaveLength(0);
      }
    }
  });

  it("negative: commonCauses name no serious condition and no prescription", () => {
    for (const p of PATTERN_PAGES) {
      for (const c of p.commonCauses) {
        const lc = c.cause.toLowerCase();
        for (const w of SERIOUS) expect(lc.includes(w), `${p.slug}: "${c.cause}" (${w})`).toBe(false);
        for (const re of PRESCRIPTIVE) expect(re.test(c.cause), `${p.slug}: "${c.cause}" (${re})`).toBe(false);
      }
      // comfortNote + lifestyleNote also free of prescription.
      for (const s of [p.comfortNote, p.lifestyleNote ?? ""]) {
        for (const re of PRESCRIPTIVE) expect(re.test(s), `${p.slug}: "${s}" (${re})`).toBe(false);
      }
    }
  });

  it("the top-5 patterns carry the spec's comfortNote and food hub", () => {
    const byId = new Map(PATTERN_PAGES.map((p) => [p.slug, p]));
    expect(byId.get("low-hemoglobin-low-mcv")!.foodHubSlug).toBe("iron-rich-foods");
    expect(byId.get("high-tsh-normal-ft4")!.foodHubSlug).toBeUndefined();
    expect(byId.get("high-tsh-normal-ft4")!.lifestyleNote).toBeUndefined();
    expect(byId.get("high-hba1c-high-triglycerides-low-hdl")!.lifestyleNote).toMatch(/aerobic/i);
    expect(byId.get("high-alt-high-ggt")!.foodHubSlug).toBeUndefined();
    expect(byId.get("normal-creatinine-low-egfr")!.lifestyleNote).toMatch(/hydrat/i);
  });
});
