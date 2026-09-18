/**
 * tests/night6-patterns.test.ts — NIGHT6 Task 6. English pattern pages 33 → 50.
 * The 17 new pages follow the established structure, link only to published
 * parameter pages, are wired into the 13-system taxonomy, get FAQPage + speakable
 * schema from the route, and pass the T2 gate on EVERY string (pattern pages sit
 * closest to the T2 line). Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PATTERN_PAGES, patternH1, patternAnswer, patternTitle, patternMeta } from "@/content/patterns/data";
import { NIGHT6_PATTERNS } from "@/content/patterns/night6";
import { PATTERN_SYSTEMS, SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { getParameterPage } from "@/content/parameters/data";
import { isApprovedBody } from "@/lib/content/citations";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/patterns/[slug]/page.tsx"), "utf8");

const EXPECTED = [
  "high-calcium-low-pth",
  "low-sodium-low-osmolality",
  "high-potassium-low-egfr",
  "high-alp-low-vitamin-d-low-calcium-high-pth",
  "high-prolactin-low-lh",
  "low-shbg-high-fasting-insulin",
  "high-cortisol-high-fasting-glucose",
  "low-rbc-normal-mcv-low-reticulocyte",
  "high-eosinophils-high-absolute-eosinophil-count",
  "high-homocysteine-low-b12-low-folate",
  "high-ldh-high-uric-acid-high-phosphorus",
  "low-albumin-high-crp-low-total-protein",
  "high-ggt-normal-alt-ast",
  "high-triglycerides-normal-ldl-low-hdl",
  "high-tsh-high-prolactin",
  "low-testosterone-high-lh",
  "high-ana-high-esr",
];

/** Every user-facing string on a pattern page. */
function strings(p: (typeof NIGHT6_PATTERNS)[number]): string[] {
  return [
    patternH1(p), patternAnswer(p), patternTitle(p), patternMeta(p),
    p.patternName, p.whyTogether, p.nextTests, p.cannotDetermine, p.comfortNote,
    ...p.commonCauses.map((c) => c.cause),
    ...(p.lifestyleNote ? [p.lifestyleNote] : []),
    ...p.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

describe("NIGHT6 Task 6 — POSITIVE", () => {
  it("50 English pattern pages; the 17 new slugs are present, unique and in order", () => {
    expect(PATTERN_PAGES.length).toBe(50);
    expect(NIGHT6_PATTERNS.map((p) => p.slug)).toEqual(EXPECTED);
    expect(new Set(PATTERN_PAGES.map((p) => p.slug)).size).toBe(50);
  });

  it("each new page has the established structure (comfort → causes → cannotDetermine → ≥4 FAQs)", () => {
    for (const p of NIGHT6_PATTERNS) {
      expect(p.comfortNote.length, p.slug).toBeGreaterThan(40);
      expect(p.commonCauses.length, p.slug).toBeGreaterThanOrEqual(3);
      expect(p.cannotDetermine, p.slug).toMatch(/cannot on its own/);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      expect(p.faqs[0].q, p.slug).toBe("Should I be worried about these results?");
    }
  });

  it("every param links to a published parameter page; every source is an approved body", () => {
    for (const p of NIGHT6_PATTERNS) {
      for (const x of p.params) expect(getParameterPage(x.paramSlug), `${p.slug} → ${x.paramSlug}`).toBeTruthy();
      for (const s of [p.source, p.nextTestsSource, ...p.commonCauses.map((c) => c.source), ...(p.lifestyleSource ? [p.lifestyleSource] : [])]) {
        expect(isApprovedBody(s.body), `${p.slug}: ${s.body}`).toBe(true);
      }
    }
  });

  it("every new page is wired into the 13-system taxonomy", () => {
    const valid = new Set(SYSTEM_SLUGS);
    for (const p of NIGHT6_PATTERNS) {
      const t = PATTERN_SYSTEMS[p.slug];
      expect(t, p.slug).toBeTruthy();
      expect(valid.has(t.primarySystem), p.slug).toBe(true);
      for (const s of t.secondarySystems) expect(valid.has(s), `${p.slug}:${s}`).toBe(true);
      expect(t.secondarySystems).not.toContain(t.primarySystem);
    }
  });

  it("the route emits FAQPage + MedicalWebPage with speakable selectors that exist on the page", () => {
    expect(route).toContain("faqPage(p.faqs)");
    expect(route).toContain("speakableSelectors: [\"[data-testid='pattern-comfort-note']\", \"[data-testid='pattern-answer']\"]");
    expect(route).toContain('data-testid="pattern-comfort-note"');
    expect(route).toContain('data-testid="pattern-answer"');
  });
});

describe("NIGHT6 Task 6 — T2 GATE (mandatory) + NEGATIVE", () => {
  it("every string on the 17 pages passes both checkers", () => {
    let checked = 0;
    for (const p of NIGHT6_PATTERNS) {
      for (const s of strings(p)) {
        expect(diagnosticInferenceViolations(s), `${p.slug}: "${s}"`).toHaveLength(0);
        expect(predictionViolations(s), `${p.slug}: "${s}"`).toHaveLength(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(17 * 15);
  });

  it("no page states a diagnosis: no 'you have', 'this means you', 'diagnosed with', 'is caused by your'", () => {
    for (const p of NIGHT6_PATTERNS) {
      const blob = strings(p).join(" ").toLowerCase();
      for (const bad of ["you have", "this means you", "diagnosed with", "is caused by your", "you are suffering"]) {
        expect(blob.includes(bad), `${p.slug}: "${bad}"`).toBe(false);
      }
    }
  });

  it("the autoimmune cluster (ANA + ESR) is a context note only — names no condition as present", () => {
    const p = NIGHT6_PATTERNS.find((x) => x.slug === "high-ana-high-esr")!;
    const blob = strings(p).join(" ").toLowerCase();
    for (const bad of ["lupus", "sle", "rheumatoid arthritis", "you may have"]) expect(blob.includes(bad), bad).toBe(false);
    expect(p.cannotDetermine).toMatch(/cannot on its own tell you whether any autoimmune condition is present/);
    expect(p.faqs[1].a.startsWith("No.")).toBe(true);
  });

  it("markers without a parameter page (urine sodium, IgE, anti-dsDNA, complement) are named only as next tests, never linked", () => {
    const linked = NIGHT6_PATTERNS.flatMap((p) => p.params.map((x) => x.label.toLowerCase()));
    for (const m of ["urine sodium", "ige", "anti-dsdna", "complement"]) expect(linked.some((l) => l.includes(m)), m).toBe(false);
    expect(NIGHT6_PATTERNS.find((p) => p.slug === "low-sodium-low-osmolality")!.nextTests).toMatch(/urine sodium/);
    expect(NIGHT6_PATTERNS.find((p) => p.slug === "high-eosinophils-high-absolute-eosinophil-count")!.nextTests).toMatch(/IgE/);
    expect(NIGHT6_PATTERNS.find((p) => p.slug === "high-ana-high-esr")!.nextTests).toMatch(/anti-dsDNA.*complement C3 and C4/);
  });
});

describe("NIGHT6 Task 6 — EDGE", () => {
  it("no new page duplicates an existing pattern's parameter set", () => {
    const key = (p: (typeof PATTERN_PAGES)[number]) => p.params.map((x) => `${x.paramSlug}:${x.direction}`).sort().join("|");
    for (const p of NIGHT6_PATTERNS) {
      const others = PATTERN_PAGES.filter((x) => x.slug !== p.slug).map(key);
      expect(others.includes(key(p)), p.slug).toBe(false);
    }
  });

  it("no lifestyle note on CBC / thyroid patterns; every lifestyle note is cited", () => {
    for (const p of NIGHT6_PATTERNS) {
      if (p.relatedPanelSlug === "cbc" || p.relatedPanelSlug === "thyroid") expect(p.lifestyleNote, p.slug).toBeUndefined();
      if (p.lifestyleNote) expect(p.lifestyleNote, p.slug).toMatch(/\[[^\]]+\]/);
    }
  });
});
