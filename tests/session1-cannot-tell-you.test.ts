/**
 * tests/session1-cannot-tell-you.test.ts — Session 1 Task 5. "What this test
 * alone cannot tell you" is now populated for the top clinical parameters and
 * surfaced on the regular parameter page/card (not just tumour markers).
 */
import { describe, it, expect } from "vitest";
import { CANNOT_TELL_YOU } from "@/content/parameters/cannot-tell-you";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

describe("Task 5 — cannotTellYou content", () => {
  it("at least 20 clinically important parameters carry a cannotTellYou", () => {
    expect(Object.keys(CANNOT_TELL_YOU).length).toBeGreaterThanOrEqual(20);
  });

  it("positive: HbA1c and TSH have cannotTellYou on the generated page", () => {
    for (const canonical of ["HbA1c", "TSH"]) {
      const page = getParameterPageByCanonical(canonical);
      expect(page, canonical).toBeTruthy();
      expect(page!.cannotTellYou, canonical).toBeTruthy();
      expect(page!.cannotTellYou!.toLowerCase()).toContain("cannot");
    }
  });

  it("negative: every cannotTellYou string crosses no T2/T3 line", () => {
    for (const [canonical, text] of Object.entries(CANNOT_TELL_YOU)) {
      expect(diagnosticInferenceViolations(text), canonical).toHaveLength(0);
      expect(predictionViolations(text), canonical).toHaveLength(0);
    }
  });

  it("negative: a non-listed parameter (MCV) has no central cannotTellYou", () => {
    expect(CANNOT_TELL_YOU["MCV"]).toBeUndefined();
    const mcv = getParameterPageByCanonical("MCV");
    // MCV is a regular CBC index with no authored cannotTellYou → section absent.
    expect(mcv?.cannotTellYou).toBeFalsy();
  });

  it("each cannotTellYou is a single, plain sentence (no jargon dump)", () => {
    for (const [canonical, text] of Object.entries(CANNOT_TELL_YOU)) {
      expect(text.trim().length, canonical).toBeGreaterThan(20);
      // One leading sentence — no more than two sentence-ending periods.
      const enders = (text.match(/[.!?](\s|$)/g) ?? []).length;
      expect(enders, canonical).toBeLessThanOrEqual(2);
    }
  });
});
