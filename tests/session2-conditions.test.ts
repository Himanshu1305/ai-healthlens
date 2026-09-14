/**
 * tests/session2-conditions.test.ts — Session 2 Task 3. The 8 condition pages:
 * "evaluating" framing (never "diagnose"), resolvable test/pattern/understand
 * links, SEO-safe titles/metas, ≥5 FAQs, and no T2/diagnosis language.
 */
import { describe, it, expect } from "vitest";
import {
  CONDITION_PAGES,
  conditionH1,
  conditionTitle,
  conditionMeta,
  conditionAnswer,
} from "@/content/conditions/data";
import { getParameterPage } from "@/content/parameters/data";
import { getPatternPage } from "@/content/patterns/data";
import { getUnderstandPage } from "@/content/understand/data";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

describe("Task 3 — condition pages", () => {
  it("there are 8 conditions", () => {
    expect(CONDITION_PAGES.length).toBe(20); // NIGHT5 Task 19 +12
  });

  it("H1 contains 'evaluating' and never 'diagnos'", () => {
    for (const p of CONDITION_PAGES) {
      const h1 = conditionH1(p).toLowerCase();
      expect(h1, p.slug).toContain("evaluating");
      expect(h1, p.slug).not.toContain("diagnos");
    }
  });

  it("every test link resolves to a published parameter page", () => {
    for (const p of CONDITION_PAGES) {
      for (const t of p.tests) {
        expect(getParameterPage(t.paramSlug), `${p.slug} → ${t.paramSlug}`).toBeTruthy();
      }
    }
  });

  it("every related pattern and the understand counterpart resolve", () => {
    for (const p of CONDITION_PAGES) {
      for (const s of p.relatedPatternSlugs) {
        expect(getPatternPage(s), `${p.slug} → pattern ${s}`).toBeTruthy();
      }
      expect(getUnderstandPage(p.understandSlug), `${p.slug} → understand ${p.understandSlug}`).toBeTruthy();
    }
  });

  it("title ≤60; meta 120–155; ≥5 FAQs all question-form", () => {
    for (const p of CONDITION_PAGES) {
      expect(conditionTitle(p).length, `${p.slug} title`).toBeLessThanOrEqual(60);
      const m = conditionMeta(p);
      expect(m.length, `${p.slug} meta ${m.length}`).toBeGreaterThanOrEqual(120);
      expect(m.length, `${p.slug} meta ${m.length}`).toBeLessThanOrEqual(155);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(5);
      for (const f of p.faqs) expect(f.q.trim().endsWith("?"), `${p.slug}: ${f.q}`).toBe(true);
    }
  });

  it("negative: no diagnosis language, no T2/T3 violation", () => {
    for (const p of CONDITION_PAGES) {
      const blob = [
        conditionH1(p),
        conditionAnswer(p),
        conditionMeta(p),
        p.cannotDetermine,
        ...p.faqs.flatMap((f) => [f.q, f.a]),
      ].join(" ");
      expect(diagnosticInferenceViolations(blob), p.slug).toHaveLength(0);
      expect(predictionViolations(blob), p.slug).toHaveLength(0);
      const lower = blob.toLowerCase();
      expect(lower, p.slug).not.toContain("tests that diagnose");
      expect(lower, p.slug).not.toContain("you have");
    }
  });

  it("edge: PCOS page never says 'you have PCOS' and states no blood test diagnoses it", () => {
    const pcos = CONDITION_PAGES.find((p) => p.slug === "pcos")!;
    const blob = [conditionAnswer(pcos), pcos.cannotDetermine, ...pcos.faqs.flatMap((f) => [f.q, f.a])]
      .join(" ")
      .toLowerCase();
    expect(blob).not.toContain("you have pcos");
    expect(blob).toContain("no blood test diagnoses pcos");
  });

  it("zero duplicate titles and H1s", () => {
    const titles = CONDITION_PAGES.map(conditionTitle);
    const h1s = CONDITION_PAGES.map(conditionH1);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(h1s).size).toBe(h1s.length);
  });
});
