/**
 * tests/session2-patterns.test.ts — Session 2 Task 2. The 20 pattern pages:
 * resolvable parameter links, SEO-safe titles/metas, a ≤60-word cited answer,
 * ≥4 FAQs, no T2/T3 violation, and unique titles.
 */
import { describe, it, expect } from "vitest";
import {
  PATTERN_PAGES,
  patternH1,
  patternTitle,
  patternMeta,
  patternAnswer,
} from "@/content/patterns/data";
import { getParameterPage } from "@/content/parameters/data";
import { PANELS } from "@/content/parameters/types";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

describe("Task 2 — pattern pages", () => {
  it("there are 20 patterns", () => {
    expect(PATTERN_PAGES.length).toBe(30); // NIGHT5 Task 16 +10
  });

  it("every parameter link resolves to a published parameter page", () => {
    for (const p of PATTERN_PAGES) {
      for (const x of p.params) {
        expect(getParameterPage(x.paramSlug), `${p.slug} → ${x.paramSlug}`).toBeTruthy();
      }
    }
  });

  it("every relatedPanelSlug is a real panel", () => {
    const slugs = new Set(PANELS.map((x) => x.slug));
    for (const p of PATTERN_PAGES) {
      expect(slugs.has(p.relatedPanelSlug), `${p.slug} panel ${p.relatedPanelSlug}`).toBe(true);
    }
  });

  it("title ≤60 chars; meta 120–155; H1 describes the combination", () => {
    for (const p of PATTERN_PAGES) {
      expect(patternTitle(p).length, `${p.slug} title`).toBeLessThanOrEqual(60);
      const m = patternMeta(p);
      expect(m.length, `${p.slug} meta ${m.length}`).toBeGreaterThanOrEqual(120);
      expect(m.length, `${p.slug} meta ${m.length}`).toBeLessThanOrEqual(155);
      expect(patternH1(p).toLowerCase(), p.slug).toContain("what it means when");
    }
  });

  it("answer block is ≤60 words and carries a [citation] marker", () => {
    for (const p of PATTERN_PAGES) {
      const a = patternAnswer(p);
      expect(words(a), `${p.slug} (${words(a)} words)`).toBeLessThanOrEqual(60);
      expect(/\[[^\]]+\]/.test(a), `${p.slug} citation`).toBe(true);
    }
  });

  it("every pattern has ≥4 FAQs, all question-form", () => {
    for (const p of PATTERN_PAGES) {
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      for (const f of p.faqs) expect(f.q.trim().endsWith("?"), `${p.slug}: ${f.q}`).toBe(true);
    }
  });

  it("negative: no T2/T3 violation anywhere on a pattern page", () => {
    for (const p of PATTERN_PAGES) {
      const blob = [
        patternH1(p),
        patternAnswer(p),
        patternMeta(p),
        p.cannotDetermine,
        p.whyTogether,
        p.nextTests,
        ...p.faqs.flatMap((f) => [f.q, f.a]),
      ].join(" ");
      expect(diagnosticInferenceViolations(blob), p.slug).toHaveLength(0);
      expect(predictionViolations(blob), p.slug).toHaveLength(0);
      // No overt diagnosis phrasing.
      expect(blob.toLowerCase(), p.slug).not.toContain("you have");
    }
  });

  it("zero duplicate titles and zero duplicate H1s across patterns", () => {
    const titles = PATTERN_PAGES.map(patternTitle);
    const h1s = PATTERN_PAGES.map(patternH1);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(h1s).size).toBe(h1s.length);
  });
});
