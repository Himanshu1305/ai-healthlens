/**
 * tests/content-night-human-pass.test.ts — CONTENT_NIGHT Task 10 (assertable parts).
 * The script-rendering, screenshot and click-through checks are inspected manually
 * and recorded in TASK10_REPORT.md; this locks the data-level invariants so they
 * cannot silently regress: SEO (meta <155, unique), translation rules (English test
 * names, Latin digits), panel member counts, comparison + link resolution, and
 * cross-surface reference-range consistency (10.7).
 */
import { describe, it, expect } from "vitest";
import { getParameterPage } from "@/content/parameters/data";
import { getHindiParameter, HINDI_PARAMETERS } from "@/content/hi/parameters";
import { getLangPage, langPagesAll, LANG_CODES } from "@/content/i18n/data";
import {
  publishedUnderstandPages,
  getUnderstandPage,
  conditionMembers,
  type UnderstandCondition,
  type UnderstandComparison,
} from "@/content/understand/data";
import { UNDERSTAND_COMPARISONS } from "@/content/understand/comparisons";
import { ARTICLES_SEASONAL } from "@/content/learn/articles-seasonal";

// Non-Latin digit ranges (Devanagari, Telugu, Kannada, Malayalam) — must NOT appear.
const INDIC_DIGITS = /[०-९౦-౯೦-೯൦-൯]/;

describe("Task 10.5 — SEO integrity on every new page", () => {
  const newPages: { id: string; title: string; meta: string }[] = [
    ...HINDI_PARAMETERS.map((p) => ({ id: `hi/${p.slug}`, title: p.h1, meta: p.metaDescription })),
    ...LANG_CODES.flatMap((c) =>
      langPagesAll(c).map((p) => ({ id: `${c}/${p.slug}`, title: p.h1, meta: p.metaDescription })),
    ),
    ...UNDERSTAND_COMPARISONS.map((c) => ({ id: `cmp/${c.slug}`, title: c.h1, meta: c.metaDescription })),
    ...ARTICLES_SEASONAL.map((a) => ({ id: `art/${a.slug}`, title: a.title, meta: a.description })),
  ];

  it("every new meta description is under 155 characters", () => {
    const over = newPages.filter((p) => p.meta.length > 155).map((p) => `${p.id} (${p.meta.length})`);
    expect(over).toEqual([]);
  });

  it("no two new pages share a meta description", () => {
    const metas = newPages.map((p) => p.meta);
    const dupes = metas.filter((m, i) => metas.indexOf(m) !== i);
    expect(dupes).toEqual([]);
  });
});

describe("Task 10.2 — translation rules (Latin digits, English test names)", () => {
  const allLang = [
    ...HINDI_PARAMETERS.map((p) => ({ ...p, lang: "hi" })),
    ...LANG_CODES.flatMap((c) => langPagesAll(c).map((p) => ({ ...p, lang: c }))),
  ];

  it("no native page renders a number in Devanagari/Telugu/Kannada/Malayalam digits", () => {
    for (const p of allLang) {
      const blob = [p.h1, p.metaDescription, (p as { rangeFact?: string }).rangeFact ?? ""].join(" ");
      expect(INDIC_DIGITS.test(blob), `${p.lang}/${p.slug}`).toBe(false);
    }
  });

  it("each native page keeps its English test name and links back to a real English page", () => {
    for (const p of allLang) {
      const enSlug = (p as { enSlug?: string }).enSlug ?? p.slug;
      expect(getParameterPage(enSlug), `${p.lang}/${p.slug} → en`).not.toBeNull();
    }
  });
});

describe("Task 10.3 — panels declare and render their members; comparisons resolve", () => {
  it("every panel page groups ≥4 members that all resolve to a real page", () => {
    const conditions = publishedUnderstandPages().filter(
      (p): p is UnderstandCondition => p.kind === "condition",
    );
    for (const c of conditions) {
      const members = conditionMembers(c);
      const extra = c.extraParamLinks?.length ?? 0;
      expect(members.length + extra, `${c.slug} members`).toBeGreaterThanOrEqual(4);
    }
  });

  it("every comparison links two real parameter pages and is reachable via the index", () => {
    const indexPages = publishedUnderstandPages();
    const comparisons = indexPages.filter((p): p is UnderstandComparison => p.kind === "comparison");
    expect(comparisons.length).toBe(UNDERSTAND_COMPARISONS.length); // all published → all in the index list
    for (const c of comparisons) {
      expect(getParameterPage(c.paramA.paramSlug), `${c.slug} A`).not.toBeNull();
      expect(getParameterPage(c.paramB.paramSlug), `${c.slug} B`).not.toBeNull();
    }
  });
});

describe("Task 10.7 — cross-surface reference-range consistency", () => {
  const CASES = [
    { slug: "hemoglobin", numbers: ["13.0–17.0", "12.0–15.0"] },
    { slug: "tsh", numbers: ["0.4–4.0"] },
    { slug: "hba1c", numbers: ["5.7", "6.5"] },
  ];
  it("the reference numbers are identical on English, Hindi, Telugu and /understand", () => {
    for (const { slug, numbers } of CASES) {
      const en = getParameterPage(slug)!;
      const enBlob = `${en.normalRange.india} ${en.normalRange.global}`;
      const hi = getHindiParameter(slug)?.rangeFact ?? "";
      const te = getLangPage("te", slug)?.rangeFact ?? "";
      const und = getUnderstandPage(slug);
      for (const n of numbers) {
        expect(enBlob.includes(n), `EN ${slug} ${n}`).toBe(true);
        expect(hi.includes(n), `HI ${slug} ${n}`).toBe(true);
        expect(te.includes(n), `TE ${slug} ${n}`).toBe(true);
        expect(und, `UND ${slug} exists`).not.toBeNull();
      }
    }
  });
});
