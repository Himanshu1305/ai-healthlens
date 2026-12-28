import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import {
  PARAMETER_PAGES,
  PANELS,
  getPanelPillar,
  getParameterPage,
} from "@/content/parameters/data";
import { PREGNANCY_TESTS, trimesterMetaDescription } from "@/content/pregnancy/data";
import { getAllArticles } from "@/content/learn/articles";
import { CATEGORIES } from "@/content/learn/categories";
import { ALL_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { publishedUnderstandPages } from "@/content/understand/data";
import { publishedPatternPages } from "@/content/patterns/data";
import { publishedConditionPages } from "@/content/conditions/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { HINDI_PATTERN_PAGES } from "@/content/hi/patterns";
import { ES_PATTERN_PAGES } from "@/content/es/patterns";
import { PT_PATTERN_PAGES } from "@/content/pt/patterns";
import { SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { allPublishedLangPages } from "@/content/i18n/data";
import { PRIVACY_META } from "@/content/privacy/privacy-first";
import { BLOG_ARTICLES } from "@/content/blog";

const root = process.cwd();

describe("phase 7 — sitemap", () => {
  const entries = sitemap();
  it("has no duplicate URLs", () => {
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("entry count equals the number of public pages", () => {
    const expected =
      1 + // home
      2 + // how-it-works, privacy-first
      1 + // glossary (Synthesis session)
      1 + // compare (Synthesis session)
      1 + // languages (Language Hub session)
      1 + // meera (OVERNIGHT Phase 2)
      1 + // why-readmyreport (OVERNIGHT Phase 8)
      2 + // pricing, security
      1 + // analyze (Day 8)
      1 + // upload
      // login, signup are noindex and no longer listed (Dec 2026)
      1 + // /parameters
      PANELS.length +
      PARAMETER_PAGES.filter((p) => !p.reviewPending).length + // NIGHT23: noindex tumour markers are out of the sitemap
      1 + // /pregnancy
      3 + // trimesters
      PREGNANCY_TESTS.length +
      1 + // /learn
      Object.keys(CATEGORIES).length +
      getAllArticles().length +
      ALL_MECHANICS_PAGES.length + // Day 8: report-mechanics pillar + 7 sub-pages
      REPORT_FORMATS.length + // Day 8: format guides
      1 + // Day 8: /learn/reading-your-report/formats index
      1 + // FOODS: /foods index
      publishedFoodHubs().length + // FOODS: each published nutrient hub
      publishedFoodPages().length + // BIGBATCH: each individual food page
      1 + // GROWTH Task 8-16: /understand index
      publishedUnderstandPages().length + // GROWTH: each /understand landing + condition
      1 + // Session 2 Task 2: /patterns index
      publishedPatternPages().length + // Session 2 Task 2: each pattern page
      1 + // Session 2 Task 3: /conditions index
      publishedConditionPages().length + // Session 2 Task 3: each condition page
      5 + // /about hub + Session 2 Task 6 + NIGHT23 Task 31: /about/{methodology,medical-safety,editorial-policy,grievance-redressal}
      1 + // Session 4 Task 7: /hi/patterns index
      HINDI_PATTERN_PAGES.length + // Session 4 Task 7: each Hindi pattern page
      1 + ES_PATTERN_PAGES.length + // NIGHT5 Task 17: /es/patterns index + pages
      1 + PT_PATTERN_PAGES.length + // NIGHT5 Task 18: /pt/patterns index + pages
      HINDI_PARAMETERS.filter((p) => !getParameterPage(p.enSlug)?.reviewPending).length + // /hi/parameters/* (review-pending ones are noindex)
      allPublishedLangPages().filter(({ page }) => !getParameterPage(page.enSlug)?.reviewPending).length + // other languages
      9 + // LANG_INDEX: /[lang]/parameters index (hi + 8 LANG_CODES)
      1 + // NIGHT1B Task 10: /systems index
      SYSTEM_SLUGS.length + // NIGHT1B Task 10: each /systems/[slug] hub (13)
      5 + // legal
      1 + // SEO overnight: /blog index
      BLOG_ARTICLES.length + // every /blog/* article (content/blog/index.ts)
      1 + // SEO overnight: /calculators index
      1 + // SEO overnight: /calculators/a1c
      2 + // SEO Sprint 1: /calculators/egfr, /calculators/cholesterol-ratio
      4 + // SEO sprint 2: /calculators/{bmi,homa-ir,anion-gap,corrected-calcium}
      1 + // SEO Sprint 1: /annual-blood-test-review
      1 + // SEO overnight: /enter-results
      1 + // Dec 2026: /best-ai-medical-report-readers
      1 + // Dec 2026: /calculators/biological-age
      1 + // Dec 2026: /parents-health
      2 + // SEO overnight: /te/glossary, /ml/glossary (staging only)
      9; // Dec 2026: native homepages /hi /bn /te /ta /kn /ml /es /pt /ar
    expect(entries.length).toBe(expected);
  });

  it("uses sensible priorities (home 1.0, pillars 0.9, params 0.8, legal 0.3)", () => {
    const byUrl = (suffix: string) => entries.find((e) => e.url.endsWith(suffix));
    expect(byUrl("/")?.priority).toBe(1.0);
    expect(byUrl("/privacy-first")?.priority).toBe(0.9);
    expect(byUrl("/pregnancy")?.priority).toBe(0.9);
    expect(byUrl("/parameters/panels/lipid")?.priority).toBe(0.9);
    expect(byUrl("/parameters/hemoglobin")?.priority).toBe(0.8);
    expect(byUrl("/legal/privacy")?.priority).toBe(0.3);
  });
});

describe("phase 7 — llms.txt", () => {
  const llms = readFileSync(join(root, "public", "llms.txt"), "utf8");

  it("has the honest privacy summary (states the internet + no absolutes)", () => {
    expect(llms).toContain("read on our own server"); // PDFs are parsed in-house (unpdf), not Document AI
    expect(llms).not.toContain("Document AI");
    expect(llms).toContain("Gemini");
    expect(llms.toLowerCase()).toContain("no absolute security claims");
    // must NOT contain any banned absolute
    for (const phrase of [
      "never leaves your device",
      "fully offline",
      "zero-knowledge",
      "end-to-end encrypted",
      "100% secure",
      "completely safe",
    ]) {
      expect(llms.toLowerCase()).not.toContain(phrase);
    }
  });

  it("lists every section: panels, parameters, pregnancy, learn, key pages", () => {
    for (const panel of PANELS) expect(llms).toContain(`/parameters/panels/${panel.slug}`);
    for (const p of PARAMETER_PAGES) expect(llms).toContain(`/parameters/${p.slug}`);
    for (const t of PREGNANCY_TESTS) expect(llms).toContain(`/pregnancy/${t.slug}`);
    for (const a of getAllArticles()) expect(llms).toContain(`/learn/${a.category}/${a.slug}`);
    expect(llms).toContain("/privacy-first");
  });
});

describe("phase 7 — meta descriptions are all in the 120–155 window", () => {
  it("panels", () => {
    for (const panel of PANELS) {
      const len = getPanelPillar(panel.slug)!.metaDescription.length;
      expect(len, panel.slug).toBeGreaterThanOrEqual(120);
      expect(len, panel.slug).toBeLessThanOrEqual(155);
    }
  });
  it("pregnancy tests + trimesters + privacy", () => {
    for (const t of PREGNANCY_TESTS) {
      expect(t.metaDescription.length, t.slug).toBeGreaterThanOrEqual(120);
      expect(t.metaDescription.length, t.slug).toBeLessThanOrEqual(155);
    }
    for (const n of [1, 2, 3] as const) {
      const len = trimesterMetaDescription(n).length;
      expect(len).toBeGreaterThanOrEqual(120);
      expect(len).toBeLessThanOrEqual(155);
    }
    expect(PRIVACY_META.length).toBeGreaterThanOrEqual(120);
    expect(PRIVACY_META.length).toBeLessThanOrEqual(155);
  });
});

describe("phase 7 — content pages are server-rendered (no client-only body)", () => {
  const contentPages = [
    "app/parameters/[slug]/page.tsx",
    "app/parameters/panels/[slug]/page.tsx",
    "app/pregnancy/page.tsx",
    "app/pregnancy/[slug]/page.tsx",
    "app/pregnancy/trimester/[n]/page.tsx",
    "app/privacy-first/page.tsx",
  ];
  it("none begin with 'use client'", () => {
    for (const rel of contentPages) {
      const src = readFileSync(join(root, rel), "utf8");
      expect(src.trimStart().startsWith('"use client"'), rel).toBe(false);
    }
  });
});
