import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";
import { HOME_LANGS } from "@/lib/i18n/home-lang";
import { publishedParameterPages, PANELS, getParameterPage } from "@/content/parameters/data";
import { isReviewPending } from "@/lib/parameters/review-pending";
import { SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { getAllArticles } from "@/content/learn/articles";
import { CATEGORIES } from "@/content/learn/categories";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { ALL_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { HINDI_PATTERN_PAGES } from "@/content/hi/patterns";
import { ES_PATTERN_PAGES } from "@/content/es/patterns";
import { PT_PATTERN_PAGES } from "@/content/pt/patterns";
import { allPublishedLangPages, LANG_CODES } from "@/content/i18n/data";
import { publishedUnderstandPages } from "@/content/understand/data";
import { BLOG_ARTICLES } from "@/content/blog";
import { publishedPatternPages } from "@/content/patterns/data";
import { publishedConditionPages } from "@/content/conditions/data";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = baseUrl();
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  entries.push({
    url: `${base}/`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 1.0,
  });
  // The nine native-language homepages.
  for (const lang of HOME_LANGS) {
    entries.push({ url: `${base}/${lang}`, lastModified: new Date("2026-12-28"), changeFrequency: "weekly", priority: 0.9 });
  }

  for (const path of ["/how-it-works", "/privacy-first"]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "weekly", priority: 0.9 });
  }
  entries.push({ url: `${base}/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  entries.push({ url: `${base}/compare`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  entries.push({ url: `${base}/best-ai-medical-report-readers`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  entries.push({ url: `${base}/parents-health`, lastModified: new Date("2026-12-25"), changeFrequency: "monthly", priority: 0.8 });
  // Language Hub — the global /languages index of every supported language.
  entries.push({ url: `${base}/languages`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  // OVERNIGHT Phase 2 — the indexed, SEO-optimised Meera page (N6).
  entries.push({ url: `${base}/meera`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  // OVERNIGHT Phase 8 — the ChatGPT/Gemini comparison page (indexed, N6).
  entries.push({ url: `${base}/why-readmyreport`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  // SEO overnight fixes — blog index + articles, calculators index + A1C, /enter-results, Telugu/Malayalam glossaries.
  entries.push({ url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const a of BLOG_ARTICLES) {
    entries.push({ url: `${base}/blog/${a.slug}`, lastModified: new Date(a.lastReviewed), changeFrequency: "monthly", priority: 0.8 });
  }
  entries.push({ url: `${base}/calculators`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  entries.push({ url: `${base}/calculators/a1c`, lastModified: now, changeFrequency: "monthly", priority: 0.8 });
  // SEO Sprint 1 — public annual-review explainer (the signed-in feature at /annual-review is noindex).
  entries.push({ url: `${base}/annual-blood-test-review`, lastModified: new Date("2026-11-15"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/egfr`, lastModified: new Date("2026-11-15"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/cholesterol-ratio`, lastModified: new Date("2026-11-15"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/bmi`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/homa-ir`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/anion-gap`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/corrected-calcium`, lastModified: new Date("2026-12-01"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/calculators/biological-age`, lastModified: new Date("2026-12-25"), changeFrequency: "monthly", priority: 0.8 });
  entries.push({ url: `${base}/enter-results`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  // Telugu and Malayalam glossaries — staging only; excluded from production by publishEnv check in those pages.
  if (process.env.NEXT_PUBLIC_PUBLISH_ENV !== "production") {
    entries.push({ url: `${base}/te/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
    entries.push({ url: `${base}/ml/glossary`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  }
  // FOODS — the nutrient hub index + each published hub.
  entries.push({ url: `${base}/foods`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const h of publishedFoodHubs()) {
    entries.push({
      url: `${base}/foods/${h.slug}`,
      lastModified: h.lastReviewed ? new Date(h.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }
  for (const p of publishedFoodPages()) {
    entries.push({
      url: `${base}/foods/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }
  for (const path of ["/pricing", "/security"]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  }

  entries.push({ url: `${base}/analyze`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  entries.push({ url: `${base}/upload`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  // /login and /signup are noindex, so they stay out of the sitemap (a sitemap
  // should list only pages we want indexed).

  // Parameters index + panel pillar pages + every parameter (cluster).
  entries.push({ url: `${base}/parameters`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  for (const panel of PANELS) {
    entries.push({
      url: `${base}/parameters/panels/${panel.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }
  // NIGHT1B Task 10 — body-system hub pages (index + 13 systems). These are NEW
  // URLs; no existing /parameters/[slug] URL changes.
  entries.push({ url: `${base}/systems`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  for (const slug of SYSTEM_SLUGS) {
    entries.push({ url: `${base}/systems/${slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.7 });
  }

  // NIGHT1 Task 5 — reviewPending pages are excluded from the sitemap (still in
  // llms.txt, still followed). Ships with zero flagged, so this is a no-op today.
  for (const p of publishedParameterPages().filter((p) => !isReviewPending(p))) {
    entries.push({
      url: `${base}/parameters/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Pregnancy cluster (pillar + trimester views + per-test).
  entries.push({ url: `${base}/pregnancy`, lastModified: now, changeFrequency: "weekly", priority: 0.9 });
  for (const n of [1, 2, 3]) {
    entries.push({ url: `${base}/pregnancy/trimester/${n}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const test of PREGNANCY_TESTS) {
    entries.push({
      url: `${base}/pregnancy/${test.slug}`,
      lastModified: test.lastReviewed ? new Date(test.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Learn
  entries.push({ url: `${base}/learn`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  // Report-mechanics cluster (pillar + sub-pages).
  for (const m of ALL_MECHANICS_PAGES) {
    entries.push({
      url:
        `${base}/learn/reading-your-report` + (m.isPillar ? "" : `/${m.slug}`),
      lastModified: m.lastReviewed ? new Date(m.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: m.isPillar ? 0.9 : 0.8,
    });
  }
  // Lab-format guides (index + guides).
  entries.push({
    url: `${base}/learn/reading-your-report/formats`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  });
  for (const f of REPORT_FORMATS) {
    entries.push({
      url: `${base}/learn/reading-your-report/formats/${f.slug}`,
      lastModified: f.lastReviewed ? new Date(f.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }
  for (const slug of Object.keys(CATEGORIES)) {
    entries.push({ url: `${base}/learn/${slug}`, lastModified: now, changeFrequency: "weekly", priority: 0.8 });
  }
  for (const a of getAllArticles()) {
    entries.push({
      url: `${base}/learn/${a.category}/${a.slug}`,
      lastModified: a.publishedAt ? new Date(a.publishedAt) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Understand-your-results cluster (GROWTH Tasks 8-16).
  entries.push({ url: `${base}/understand`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const p of publishedUnderstandPages()) {
    entries.push({
      url: `${base}/understand/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: p.kind === "condition" ? 0.8 : 0.7,
    });
  }

  // Pattern pages (Session 2 Task 2) — multi-parameter combinations.
  entries.push({ url: `${base}/patterns`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const p of publishedPatternPages()) {
    entries.push({
      url: `${base}/patterns/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Condition pages (Session 2 Task 3) — pre-test "which tests" intent.
  entries.push({ url: `${base}/conditions`, lastModified: now, changeFrequency: "weekly", priority: 0.7 });
  for (const p of publishedConditionPages()) {
    entries.push({
      url: `${base}/conditions/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  // Hindi pattern pages (Session 4 Task 7) — top 10.
  entries.push({ url: `${base}/hi/patterns`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
  for (const p of HINDI_PATTERN_PAGES) {
    entries.push({
      url: `${base}/hi/patterns/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }
  // NIGHT5 Tasks 17-18 — Spanish + Portuguese pattern pages.
  for (const [lang, pages] of [["es", ES_PATTERN_PAGES], ["pt", PT_PATTERN_PAGES]] as const) {
    entries.push({ url: `${base}/${lang}/patterns`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
    for (const p of pages) {
      entries.push({
        url: `${base}/${lang}/patterns/${p.slug}`,
        lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
        changeFrequency: "monthly",
        priority: 0.6,
      });
    }
  }

  // Hindi parameter pages (GROWTH Tasks 6-7). NIGHT1 Task 5 — excluded when the
  // English source page is reviewPending (no-op today; nothing flagged).
  for (const p of HINDI_PARAMETERS.filter((p) => !isReviewPending(getParameterPage(p.enSlug)))) {
    entries.push({
      url: `${base}/hi/parameters/${p.slug}`,
      lastModified: p.lastReviewed ? new Date(p.lastReviewed) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }
  // Native staging languages (CONTENT_NIGHT Task 2) — only present in the sitemap
  // in the staging env (publishedLangPages filters them out in production).
  for (const { lang, page } of allPublishedLangPages().filter(
    ({ page }) => !isReviewPending(getParameterPage(page.enSlug)),
  )) {
    entries.push({
      url: `${base}/${lang}/parameters/${page.slug}`,
      lastModified: page.lastReviewed ? new Date(page.lastReviewed) : now,
      changeFrequency: "monthly",
      priority: 0.6,
    });
  }
  // Per-language parameter INDEX pages (LANG_INDEX Task 1) — one per language
  // (Hindi + the 8 LANG_CODES). Each lists all parameters for that language.
  for (const lang of ["hi", ...LANG_CODES]) {
    entries.push({
      url: `${base}/${lang}/parameters`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  // Editorial / safety (Session 2 Task 6).
  for (const path of ["/about", "/about/methodology", "/about/medical-safety", "/about/editorial-policy", "/about/grievance-redressal"]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "monthly", priority: 0.6 });
  }

  // Legal
  for (const path of [
    "/legal/privacy",
    "/legal/terms",
    "/legal/disclaimer",
    "/legal/cookies",
    "/legal/refunds",
  ]) {
    entries.push({ url: `${base}${path}`, lastModified: now, changeFrequency: "monthly", priority: 0.3 });
  }

  return entries;
}
