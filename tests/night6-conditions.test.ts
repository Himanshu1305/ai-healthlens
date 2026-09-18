/**
 * tests/night6-conditions.test.ts — NIGHT6 Task 7. Condition pages 20 → 30.
 * Every new page follows the existing structure, describes the condition with
 * "This condition is characterised by …" (never "you have"), links to published
 * parameter + pattern pages, is wired into the taxonomy, and gets MedicalWebPage +
 * FAQPage + speakable schema. T2 gate on every string — condition pages are the
 * highest-risk content for diagnostic inference. POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { CONDITION_PAGES, conditionH1, conditionAnswer, conditionMeta, conditionTitle, getConditionPage } from "@/content/conditions/data";
import { NIGHT6_CONDITIONS, NIGHT6_CHARACTERISED_BY } from "@/content/conditions/night6";
import { CONDITION_SYSTEMS, SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { getParameterPage } from "@/content/parameters/data";
import { getPatternPage } from "@/content/patterns/data";
import { NIGHT6_PATTERNS } from "@/content/patterns/night6";
import { isApprovedBody } from "@/lib/content/citations";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/conditions/[slug]/page.tsx"), "utf8");

/** The 10 conditions the spec named; 5 already existed, 5 are new. */
const SPEC_EXISTING = ["vitamin-b12-deficiency", "nafld-masld", "hypothyroidism", "hyperthyroidism", "gout"];
const SPEC_NEW = ["anaemia-of-chronic-disease", "thalassaemia-trait", "folate-deficiency", "hyperprolactinaemia", "osteoporosis-osteopenia"];
const SUBSTITUTES = ["hypercalcaemia", "hyponatraemia", "hyperkalaemia", "eosinophilia", "low-testosterone"];

function strings(p: (typeof CONDITION_PAGES)[number]): string[] {
  return [
    conditionH1(p), conditionAnswer(p), conditionMeta(p), conditionTitle(p), p.label, p.helps,
    ...(p.characterisedBy ? [`This condition is characterised by ${p.characterisedBy}.`] : []),
    p.cannotDetermine, ...p.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

describe("NIGHT6 Task 7 — POSITIVE", () => {
  it("30 condition pages; the 10 new slugs are present and unique", () => {
    expect(CONDITION_PAGES.length).toBe(30);
    expect(NIGHT6_CONDITIONS.map((c) => c.slug)).toEqual([...SPEC_NEW, ...SUBSTITUTES]);
    expect(new Set(CONDITION_PAGES.map((c) => c.slug)).size).toBe(30);
  });

  it("all 10 spec conditions have a page that says 'This condition is characterised by'", () => {
    for (const slug of [...SPEC_EXISTING, ...SPEC_NEW]) {
      const p = getConditionPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.characterisedBy, slug).toBeTruthy();
    }
    expect(Object.keys(NIGHT6_CHARACTERISED_BY).sort()).toEqual([...SPEC_EXISTING].sort());
    expect(route).toContain("This condition is characterised by {p.characterisedBy}.");
  });

  it("the new pages follow the existing structure and link only to real pages", () => {
    for (const p of NIGHT6_CONDITIONS) {
      expect(p.tests.length, p.slug).toBeGreaterThanOrEqual(4);
      for (const t of p.tests) expect(getParameterPage(t.paramSlug), `${p.slug} → ${t.paramSlug}`).toBeTruthy();
      expect(p.relatedPatternSlugs.length, p.slug).toBeGreaterThan(0);
      for (const s of p.relatedPatternSlugs) expect(getPatternPage(s), `${p.slug} → ${s}`).toBeTruthy();
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(5);
      expect(isApprovedBody(p.citationBody), `${p.slug}: ${p.citationBody}`).toBe(true);
      expect(p.cannotDetermine, p.slug).toMatch(/measurements, not a diagnosis|cannot measure/);
    }
  });

  it("MedicalWebPage (MedicalCondition) + FAQPage + speakable are emitted by the route", () => {
    expect(route).toContain('aboutType: "MedicalCondition"');
    expect(route).toContain("faqPage(p.faqs)");
    expect(route).toContain("speakableSelectors: [\"[data-testid='condition-answer']\", \"[data-testid='condition-characterised']\"]");
  });

  it("wired into the taxonomy; Night-6 patterns link back to the new conditions", () => {
    const valid = new Set(SYSTEM_SLUGS);
    for (const p of NIGHT6_CONDITIONS) {
      const t = CONDITION_SYSTEMS[p.slug];
      expect(t, p.slug).toBeTruthy();
      expect(valid.has(t.primarySystem), p.slug).toBe(true);
      for (const s of t.secondarySystems) expect(valid.has(s), `${p.slug}:${s}`).toBe(true);
    }
    const linked = new Set(NIGHT6_PATTERNS.map((p) => p.relatedConditionSlug).filter(Boolean));
    for (const s of ["hypercalcaemia", "hyponatraemia", "hyperkalaemia", "hyperprolactinaemia", "eosinophilia", "low-testosterone"]) {
      expect(linked.has(s), s).toBe(true);
    }
  });
});

describe("NIGHT6 Task 7 — T2 GATE + NEGATIVE", () => {
  it("every string on the 10 new pages + the 5 updated pages passes both checkers", () => {
    let checked = 0;
    for (const slug of [...SPEC_NEW, ...SUBSTITUTES, ...SPEC_EXISTING]) {
      for (const s of strings(getConditionPage(slug)!)) {
        expect(diagnosticInferenceViolations(s), `${slug}: "${s}"`).toHaveLength(0);
        expect(predictionViolations(s), `${slug}: "${s}"`).toHaveLength(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(15 * 15);
  });

  it("no page uses 'you have X' language (or any second-person diagnosis)", () => {
    for (const p of CONDITION_PAGES) {
      const blob = strings(p).join(" ").toLowerCase();
      for (const bad of ["you have", "you are diagnosed", "you suffer", "your condition is", "this means you"]) {
        expect(blob.includes(bad), `${p.slug}: "${bad}"`).toBe(false);
      }
    }
  });

  it("characterisedBy describes the condition in general — never the reader", () => {
    for (const slug of [...SPEC_EXISTING, ...SPEC_NEW, ...SUBSTITUTES]) {
      const c = getConditionPage(slug)!.characterisedBy!;
      expect(/\byou\b|\byour\b/i.test(c), `${slug}: "${c}"`).toBe(false);
    }
  });
});

describe("NIGHT6 Task 7 — EDGE", () => {
  it("osteoporosis page is explicit that blood tests cannot measure bone density", () => {
    const p = getConditionPage("osteoporosis-osteopenia")!;
    expect(p.cannotDetermine).toMatch(/cannot measure bone density/);
    expect(p.characterisedBy).toMatch(/DEXA/);
  });

  it("thalassaemia trait page names iron as the first thing checked (both cause small red cells)", () => {
    const p = getConditionPage("thalassaemia-trait")!;
    expect(p.cannotDetermine).toMatch(/low iron/);
  });

  it("titles ≤60, metas 120–155, no duplicate titles/H1s across all 30", () => {
    for (const p of CONDITION_PAGES) {
      expect(conditionTitle(p).length, p.slug).toBeLessThanOrEqual(60);
      expect(conditionMeta(p).length, p.slug).toBeGreaterThanOrEqual(120);
      expect(conditionMeta(p).length, p.slug).toBeLessThanOrEqual(155);
    }
    expect(new Set(CONDITION_PAGES.map(conditionTitle)).size).toBe(30);
    expect(new Set(CONDITION_PAGES.map(conditionH1)).size).toBe(30);
  });
});
