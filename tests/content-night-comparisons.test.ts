/**
 * tests/content-night-comparisons.test.ts — CONTENT_NIGHT Task 5. Comparison pages
 * (/understand/[a]-vs-[b]) explain two tests, link both parameter pages, claim no
 * test is "better", and carry no diagnosis language.
 */
import { describe, it, expect } from "vitest";
import { UNDERSTAND_COMPARISONS } from "@/content/understand/comparisons";
import { getParameterPage } from "@/content/parameters/data";
import { publishedUnderstandPages } from "@/content/understand/data";

const EXPECTED = ["ldl-vs-hdl", "tsh-vs-t4", "hba1c-vs-fasting-glucose", "esr-vs-crp", "urea-vs-creatinine", "alt-vs-ast"]; // + alt-vs-ast (SEO Sprint 1)
const SUPERIORITY = ["better than", "superior", "more accurate than", "best test", "worse than", "less useful"];
const DIAGNOSIS = ["you have", "diagnose", "diagnosis of"];

function blob(c: (typeof UNDERSTAND_COMPARISONS)[number]): string {
  return [c.intro, c.whyBoth, ...c.rows.flatMap((r) => [r.aspect, r.a, r.b]), ...c.faqs.flatMap((f) => [f.q, f.a])].join(" ").toLowerCase();
}

describe("Task 5 — comparison pages (positive)", () => {
  it("all five comparisons exist and link two REAL parameter pages", () => {
    expect(UNDERSTAND_COMPARISONS.map((c) => c.slug).sort()).toEqual([...EXPECTED].sort());
    for (const c of UNDERSTAND_COMPARISONS) {
      expect(getParameterPage(c.paramA.paramSlug), `${c.slug} A`).not.toBeNull();
      expect(getParameterPage(c.paramB.paramSlug), `${c.slug} B`).not.toBeNull();
      expect(c.rows.length, `${c.slug} rows`).toBeGreaterThanOrEqual(3);
      expect(c.faqs.length, `${c.slug} faqs`).toBeGreaterThanOrEqual(4);
      expect(c.metaDescription.length, `${c.slug} meta`).toBeLessThanOrEqual(155);
    }
  });
});

describe("Task 5 — negative", () => {
  it('no comparison claims one test is "better"', () => {
    for (const c of UNDERSTAND_COMPARISONS) {
      const b = blob(c);
      for (const s of SUPERIORITY) expect(b.includes(s), `${c.slug}: "${s}"`).toBe(false);
    }
  });
  it("no diagnosis language on any comparison", () => {
    for (const c of UNDERSTAND_COMPARISONS) {
      const b = blob(c);
      for (const d of DIAGNOSIS) expect(b.includes(d), `${c.slug}: "${d}"`).toBe(false);
    }
  });
  it("no comparison H1 duplicates another understand page H1", () => {
    const h1s = publishedUnderstandPages().map((p) => p.h1);
    expect(h1s.filter((h, i) => h1s.indexOf(h) !== i)).toEqual([]);
  });
});

describe("Task 5 — edge", () => {
  it("each comparison carries a rows table with an aspect + both columns filled", () => {
    for (const c of UNDERSTAND_COMPARISONS) {
      for (const r of c.rows) {
        expect(r.aspect.trim().length, c.slug).toBeGreaterThan(0);
        expect(r.a.trim().length, c.slug).toBeGreaterThan(0);
        expect(r.b.trim().length, c.slug).toBeGreaterThan(0);
      }
    }
  });
});
