/**
 * tests/night1-task9-taxonomy.test.ts — NIGHT1B Task 9 (body-system taxonomy data
 * layer). The completeness assertion here is the BUILD GUARD: CI fails if any
 * parameter is unmapped or any invariant is violated.
 */
import { describe, it, expect } from "vitest";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { SYSTEM_SLUGS, BODY_SYSTEMS, systemsFor, PATTERN_SYSTEMS, CONDITION_SYSTEMS } from "@/content/systems/taxonomy";
import { publishedPatternPages } from "@/content/patterns/data";
import { publishedConditionPages } from "@/content/conditions/data";

const SLUGSET = new Set<string>(SYSTEM_SLUGS);

describe("Task 9 — body-system taxonomy data layer", () => {
  it("POSITIVE: there are exactly 13 systems, each with a name + description", () => {
    expect(SYSTEM_SLUGS.length).toBe(13);
    for (const slug of SYSTEM_SLUGS) {
      expect(BODY_SYSTEMS[slug].name.length).toBeGreaterThan(0);
      expect(BODY_SYSTEMS[slug].description.length).toBeGreaterThan(0);
    }
  });

  it("BUILD GUARD: every parameter has exactly one valid primarySystem (fails build if unmapped)", () => {
    const unmapped = PARAMETER_PAGES.filter((p) => !p.primarySystem || !SLUGSET.has(p.primarySystem));
    expect(unmapped.map((p) => p.canonical)).toEqual([]); // must be empty — no parameter unmapped
  });

  it("POSITIVE: every system has at least one PRIMARY parameter (no orphan system)", () => {
    const primaries = new Set(PARAMETER_PAGES.map((p) => p.primarySystem));
    for (const slug of SYSTEM_SLUGS) expect(primaries.has(slug), `orphan system: ${slug}`).toBe(true);
  });

  it("NEGATIVE: no parameter has zero systems; secondary never equals/contains primary; all slugs valid", () => {
    for (const p of PARAMETER_PAGES) {
      expect(p.primarySystem, p.canonical).toBeTruthy();
      expect(p.secondarySystems, p.canonical).not.toContain(p.primarySystem);
      for (const s of p.secondarySystems) expect(SLUGSET.has(s), `${p.canonical}:${s}`).toBe(true);
      // no duplicate secondaries
      expect(new Set(p.secondarySystems).size).toBe(p.secondarySystems.length);
    }
  });

  it("POSITIVE: the worked examples map exactly as specified", () => {
    const want: Record<string, { p: string; s: string[] }> = {
      Calcium: { p: "bone-calcium", s: ["kidney"] },
      Albumin: { p: "liver", s: ["kidney"] },
      "hs-CRP": { p: "inflammation-immunity", s: ["heart-cholesterol"] },
      PSA: { p: "cancer-markers", s: ["hormones"] },
      "Vitamin D (25-OH)": { p: "vitamins-minerals", s: ["bone-calcium"] },
      "Uric Acid": { p: "kidney", s: ["inflammation-immunity"] },
    };
    for (const [canonical, exp] of Object.entries(want)) {
      const page = PARAMETER_PAGES.find((p) => p.canonical === canonical)!;
      expect(page.primarySystem, canonical).toBe(exp.p);
      expect(page.secondarySystems, canonical).toEqual(exp.s);
    }
  });

  it("NEGATIVE: systemsFor never returns a non-existent slug", () => {
    const r = systemsFor("Totally Unknown Param", "cbc");
    expect(SLUGSET.has(r.primarySystem)).toBe(true); // falls back to panel default
    expect(r.secondarySystems).toEqual([]);
  });

  it("EDGE: all 20 patterns + 8 conditions are tagged with valid systems", () => {
    for (const p of publishedPatternPages()) {
      const t = PATTERN_SYSTEMS[p.slug];
      expect(t, `pattern ${p.slug}`).toBeTruthy();
      expect(SLUGSET.has(t.primarySystem)).toBe(true);
      expect(t.secondarySystems).not.toContain(t.primarySystem);
    }
    for (const c of publishedConditionPages()) {
      const t = CONDITION_SYSTEMS[c.slug];
      expect(t, `condition ${c.slug}`).toBeTruthy();
      expect(SLUGSET.has(t.primarySystem)).toBe(true);
    }
  });
});
