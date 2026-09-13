/**
 * tests/night1-task11-system-results.test.ts — NIGHT1B Task 11 (results grouped by
 * body system). Asserts the buckets + counts, Task-2 exclusion, no duplication into
 * secondary systems, and the no-commercial "not tested" block.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { groupResultsBySystem } from "@/lib/results/system-groups";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";

const row = (raw: string, value: number, flag: string, lo: number | null = 0, hi: number | null = 10): DbReportParameter => ({
  parameter_id: null, raw_name: raw, value, canonical_value: value, unit: "u",
  ref_low: lo, ref_high: hi, ref_source: lo === null && hi === null ? "none" : "printed_range",
  ref_text: null, flag, quality_flags: [], parameters: null,
});

// A small cross-system report: flagged HbA1c (blood-sugar), normal Creatinine
// (kidney), flagged LDL (heart-cholesterol), a no-range eGFR (kidney, uncomparable).
const view = buildResultsView(
  [
    row("HbA1c", 6.9, "high", 4, 5.6),
    row("Creatinine", 0.9, "normal", 0.6, 1.2),
    row("LDL Cholesterol", 160, "high", 0, 100),
    row("eGFR", 92, "unparsed", null, null),
  ],
  null,
);

describe("Task 11 — results grouped by system", () => {
  const g = groupResultsBySystem(view.params);

  it("POSITIVE: grouping is correct and counts match the underlying data", () => {
    const bySlug = Object.fromEntries(g.systems.map((s) => [s.slug, s]));
    expect(bySlug["blood-sugar"].outOfRange.map((p) => p.canonical)).toContain("HbA1c");
    expect(bySlug["heart-cholesterol"].outOfRange.map((p) => p.canonical)).toContain("LDL Cholesterol");
    expect(bySlug["kidney"].withinRange.map((p) => p.canonical)).toContain("Creatinine");
    // header triplet: tested = 4, out = 2 (HbA1c, LDL), within = 1 (Creatinine)
    expect(g.totalTested).toBe(4);
    expect(g.totalOutOfRange).toBe(2);
    expect(g.totalWithinRange).toBe(1);
  });

  it("NEGATIVE: a no-reference-range param (eGFR) is NOT counted out-of-range or within (Task 2)", () => {
    const kidney = g.systems.find((s) => s.slug === "kidney")!;
    expect(kidney.outOfRange.map((p) => p.canonical)).not.toContain("eGFR");
    expect(kidney.withinRange.map((p) => p.canonical)).not.toContain("eGFR");
    expect(kidney.uncomparable.map((p) => p.canonical)).toContain("eGFR"); // shown, not counted
  });

  it("NEGATIVE: a parameter appears once (primary system only), not duplicated into secondaries", () => {
    // Count how many systems each tested canonical appears in across all buckets.
    const appearances: Record<string, number> = {};
    for (const s of g.systems) {
      for (const p of [...s.outOfRange, ...s.withinRange, ...s.uncomparable]) {
        appearances[p.canonical] = (appearances[p.canonical] ?? 0) + 1;
      }
    }
    for (const [canonical, n] of Object.entries(appearances)) {
      expect(n, canonical).toBe(1); // exactly one system
    }
  });

  it("NEGATIVE: the 'not tested' block carries NO commercial / order language (literal strings)", () => {
    const root = join(fileURLToPath(new URL(".", import.meta.url)), "..");
    const comp = readFileSync(join(root, "components/SystemResults.tsx"), "utf8");
    // NIGHT4 — the block's copy now lives in locales/en.json (i18n-wired), so scan
    // BOTH the component and the results message strings for commercial language.
    const en = JSON.parse(readFileSync(join(root, "locales/en.json"), "utf8"));
    const systemStrings = Object.entries(en.results)
      .filter(([k]) => k.startsWith("system"))
      .map(([, v]) => v)
      .join(" ");
    const hay = `${comp} ${systemStrings}`;
    for (const banned of [/\border (a|this|the)?\s?test/i, /add test/i, /book/i, /buy/i, /get tested/i, /recommend/i]) {
      expect(banned.test(hay), `commercial language: ${banned}`).toBe(false);
    }
    // the not-tested block still exists and is framed as completeness only —
    // now sourced from en.json and rendered via labels.groupNotTested/notTestedNote.
    expect(comp).toContain("labels.groupNotTested");
    expect(comp).toContain("labels.notTestedNote");
    expect(en.results.systemGroupNotTested).toMatch(/Not tested in this report/);
    expect(en.results.systemNotTestedNote).toMatch(/completeness/i);
  });

  it("EDGE: zero out-of-range, everything out-of-range, and one-parameter reports", () => {
    const allNormal = groupResultsBySystem(
      buildResultsView([row("Creatinine", 0.9, "normal", 0.6, 1.2)], null).params,
    );
    expect(allNormal.totalOutOfRange).toBe(0);
    expect(allNormal.totalWithinRange).toBe(1);

    const allOut = groupResultsBySystem(
      buildResultsView([row("HbA1c", 9, "high", 4, 5.6), row("LDL Cholesterol", 200, "high", 0, 100)], null).params,
    );
    expect(allOut.totalOutOfRange).toBe(2);
    expect(allOut.totalWithinRange).toBe(0);

    const one = groupResultsBySystem(buildResultsView([row("HbA1c", 9, "high", 4, 5.6)], null).params);
    expect(one.systems).toHaveLength(1);
    expect(one.systems[0].slug).toBe("blood-sugar");
  });

  it("EDGE: systems are ordered out-of-range first", () => {
    // heart-cholesterol (1 out) and blood-sugar (1 out) precede kidney (0 out).
    const idx = (slug: string) => g.systems.findIndex((s) => s.slug === slug);
    expect(idx("kidney")).toBeGreaterThan(idx("blood-sugar"));
    expect(idx("kidney")).toBeGreaterThan(idx("heart-cholesterol"));
  });
});
