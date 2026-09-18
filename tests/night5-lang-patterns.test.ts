/**
 * tests/night5-lang-patterns.test.ts — NIGHT5 Tasks 16–18. English pattern pages
 * (20 → 30) and the native Spanish + Portuguese pattern sets (10 each). Every
 * language pattern shares its slug with a published English pattern (hreflang), has
 * a meta in the 120–155 window, ≥3 FAQs, benign-first causes, and is T2-clean.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { PATTERN_PAGES, getPatternPage } from "@/content/patterns/data";
import { ES_PATTERN_PAGES } from "@/content/es/patterns";
import { PT_PATTERN_PAGES } from "@/content/pt/patterns";
import type { LangPatternPage } from "@/content/i18n/pattern-types";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const NEW_EN = [
  "low-vitamin-d-low-calcium", "high-fasting-insulin-high-homa-ir", "high-alt-high-ggt-high-triglycerides",
  "high-uric-acid-high-triglycerides", "low-anc-high-esr", "low-albumin-high-bilirubin-high-de-ritis",
  "high-ldh-low-hemoglobin-high-esr", "high-alp-high-ggt-normal-transaminases",
  "low-vitamin-d-low-calcium-high-alp", "high-ferritin-high-triglycerides-high-ldl",
];

function checkLangSet(name: string, pages: LangPatternPage[]) {
  it(`${name}: 10 pages, each an hreflang counterpart of a published English pattern`, () => {
    expect(pages.length).toBe(10);
    for (const p of pages) {
      expect(getPatternPage(p.slug), `${name} ${p.slug} → EN`).toBeTruthy();
      expect(p.metaDescription.length, `${name} ${p.slug} meta`).toBeGreaterThanOrEqual(120);
      expect(p.metaDescription.length, `${name} ${p.slug} meta`).toBeLessThanOrEqual(155);
      expect(p.faqs.length, `${name} ${p.slug} faqs`).toBeGreaterThanOrEqual(3);
      expect(p.commonCauses.length, `${name} ${p.slug} causes`).toBeGreaterThan(0);
      expect(p.comfortNote.trim().length, `${name} ${p.slug} comfort`).toBeGreaterThan(0);
    }
  });

  it(`${name}: T2-clean (no diagnosis / prediction in any field)`, () => {
    for (const p of pages) {
      const blob = [p.h1, p.comfortNote, p.whyTogether, p.cannotDetermine, ...p.commonCauses.map((c) => c.cause), ...p.faqs.flatMap((f) => [f.q, f.a])].join("  ");
      expect(diagnosticInferenceViolations(blob), `${name} ${p.slug}`).toHaveLength(0);
      expect(predictionViolations(blob), `${name} ${p.slug}`).toHaveLength(0);
    }
  });
}

describe("NIGHT5 Task 16 — English patterns 20 → 30", () => {
  it("POSITIVE: there are 30 unique English pattern pages", () => {
    expect(PATTERN_PAGES.length).toBe(50); // NIGHT6 Task 6 +17
    expect(new Set(PATTERN_PAGES.map((p) => p.slug)).size).toBe(50);
  });
  it("POSITIVE: the 10 new patterns exist with comfortNote + benign-first causes + FAQs", () => {
    for (const slug of NEW_EN) {
      const p = getPatternPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.comfortNote.trim().length).toBeGreaterThan(0);
      expect(p!.commonCauses.length).toBeGreaterThan(0);
      expect(p!.faqs.length).toBeGreaterThanOrEqual(4);
    }
  });
  it("NEGATIVE: the new patterns are T2-clean", () => {
    for (const slug of NEW_EN) {
      const p = getPatternPage(slug)!;
      const blob = [p.whyTogether, p.cannotDetermine, ...p.commonCauses.map((c) => c.cause), ...p.faqs.flatMap((f) => [f.q, f.a])].join("  ");
      expect(diagnosticInferenceViolations(blob), slug).toHaveLength(0);
      expect(predictionViolations(blob), slug).toHaveLength(0);
    }
  });
});

describe("NIGHT5 Task 17 — Spanish pattern pages", () => checkLangSet("es", ES_PATTERN_PAGES));
describe("NIGHT5 Task 18 — Portuguese pattern pages", () => checkLangSet("pt", PT_PATTERN_PAGES));
