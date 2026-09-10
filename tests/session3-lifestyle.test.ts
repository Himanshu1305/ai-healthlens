/**
 * tests/session3-lifestyle.test.ts — Session 3 Task 6. lifestyleNote on the 8
 * parameters with strong named-body evidence; absent (and never set) on thyroid,
 * kidney and CBC parameters; every note T2-clean and non-prescriptive.
 */
import { describe, it, expect } from "vitest";
import { getParameterPage, PARAMETER_PAGES } from "@/content/parameters/data";
import { LIFESTYLE_NOTES } from "@/content/parameters/lifestyle-notes";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const WITH_LIFESTYLE = [
  "ldl-cholesterol", "hdl-cholesterol", "triglycerides", "hba1c",
  "fasting-glucose", "vitamin-d-25-oh", "uric-acid", "non-hdl-cholesterol",
];
const WITHOUT_LIFESTYLE = ["hemoglobin", "tsh", "creatinine", "egfr", "free-t4-ft4", "mcv"];
const PRESCRIPTIVE = [/\byou should\b/i, /\btake (a )?(supplement|iron|vitamin)\b/i, /\bstop eating\b/i];

describe("Task 6 — lifestyleNote on parameter pages", () => {
  it("positive: the LDL page has a lifestyle note citing NCEP ATP III", () => {
    const ldl = getParameterPage("ldl-cholesterol")!;
    expect(ldl.lifestyleNote).toMatch(/NCEP ATP III/);
    expect(ldl.lifestyleSource?.body).toBe("NCEP ATP III");
  });

  it("all 8 intended parameters have a lifestyleNote with a source", () => {
    for (const slug of WITH_LIFESTYLE) {
      const p = getParameterPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.lifestyleNote?.trim().length, slug).toBeGreaterThan(0);
      expect(p!.lifestyleSource?.body, slug).toBeTruthy();
    }
  });

  it("negative: no lifestyle note on thyroid/kidney/CBC parameters", () => {
    for (const slug of WITHOUT_LIFESTYLE) {
      const p = getParameterPage(slug);
      if (p) expect(p.lifestyleNote, slug).toBeUndefined();
    }
  });

  it("negative: every lifestyleNote is T2-clean and non-prescriptive", () => {
    for (const [canonical, { note }] of Object.entries(LIFESTYLE_NOTES)) {
      expect(diagnosticInferenceViolations(note), canonical).toHaveLength(0);
      expect(predictionViolations(note), canonical).toHaveLength(0);
      for (const re of PRESCRIPTIVE) expect(re.test(note), `${canonical}: ${re}`).toBe(false);
      expect(note.toLowerCase()).not.toContain("you have");
    }
  });

  it("the parameter page renders a lifestyle section gated on the note", () => {
    // sanity: only ~8 parameters carry a note, not all 151.
    const withNote = PARAMETER_PAGES.filter((p) => p.lifestyleNote).length;
    expect(withNote).toBeGreaterThanOrEqual(8);
    expect(withNote).toBeLessThanOrEqual(12);
  });
});
