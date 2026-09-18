/**
 * tests/night5-bridge-patterns.test.ts — NIGHT5 Task 28. Three bridge pattern pages
 * (PCOS markers, thyroid antibody, anaemia subtypes) that sit between combination
 * rules and condition pages. Patient-first, T2-clean, taxonomy-tagged.
 */
import { describe, it, expect } from "vitest";
import { getPatternPage, PATTERN_PAGES } from "@/content/patterns/data";
import { PATTERN_SYSTEMS } from "@/content/systems/taxonomy";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const SLUGS = ["pcos-markers", "thyroid-antibody", "anaemia-subtypes"];

describe("NIGHT5 Task 28 — bridge pattern pages", () => {
  it("POSITIVE: all three exist, taxonomy-tagged, patterns now 33", () => {
    expect(PATTERN_PAGES.length).toBe(50); // NIGHT6 Task 6 +17
    for (const slug of SLUGS) {
      const p = getPatternPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.comfortNote.trim().length).toBeGreaterThan(0);
      expect(p!.commonCauses.length).toBeGreaterThan(0);
      expect(p!.faqs.length).toBeGreaterThanOrEqual(4);
      expect(PATTERN_SYSTEMS[slug], `${slug} taxonomy`).toBeTruthy();
    }
  });

  it("POSITIVE: PCOS cannotDetermine names the Rotterdam criteria; never 'you have PCOS'", () => {
    const p = getPatternPage("pcos-markers")!;
    expect(/rotterdam/i.test(p.cannotDetermine)).toBe(true);
    expect(/two of three/i.test(p.cannotDetermine)).toBe(true);
    const blob = [p.comfortNote, p.cannotDetermine, ...p.faqs.flatMap((f) => f.a)].join(" ").toLowerCase();
    expect(blob).not.toContain("you have pcos");
    expect(blob).not.toContain("diagnose"); // uses "confirm", not "diagnose"
  });

  it("POSITIVE: thyroid-antibody comfortNote reassures (antibodies ≠ current malfunction)", () => {
    const p = getPatternPage("thyroid-antibody")!;
    expect(/normal thyroid function|does not mean/i.test(p.comfortNote)).toBe(true);
  });

  it("POSITIVE: anaemia-subtypes describes the MCV classification", () => {
    const p = getPatternPage("anaemia-subtypes")!;
    const blob = [p.cannotDetermine, ...p.faqs.flatMap((f) => f.a)].join(" ").toLowerCase();
    expect(blob).toContain("mcv");
  });

  it("NEGATIVE (T2): every bridge page is diagnostic- and prediction-clean", () => {
    // Check each field on its own — T2 is a per-string property (matching
    // verify-content). Concatenating unrelated fields would create spurious
    // cross-field 'inference-phrase … condition-noun' matches that never render.
    for (const slug of SLUGS) {
      const p = getPatternPage(slug)!;
      const fields = [p.whyTogether, p.cannotDetermine, p.comfortNote, ...p.commonCauses.map((c) => c.cause), ...p.faqs.flatMap((f) => [f.q, f.a])];
      for (const f of fields) {
        expect(diagnosticInferenceViolations(f), `${slug}: ${f.slice(0, 40)}`).toHaveLength(0);
        expect(predictionViolations(f), `${slug}: ${f.slice(0, 40)}`).toHaveLength(0);
      }
    }
  });
});
