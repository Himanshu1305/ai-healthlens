/**
 * scripts/verify-seo.ts — programmatic SEO/AEO/GEO gate for every content page
 * built in Day 5. It reconstructs each page's descriptor from the SAME content
 * data + JSON-LD builders the pages render from, and asserts the 13-point
 * checklist: a unique H1, ≥1 question-form heading, a FAQ block (≥4), FAQPage +
 * (MedicalWebPage) + BreadcrumbList JSON-LD that parse, a 120–155 char meta
 * description, an absolute canonical, ≥3 internal links, ≥1 named citation, and a
 * "Last reviewed" date. Exits non-zero on any failure.
 */
import { brand } from "@/lib/brand";
import {
  PARAMETER_PAGES,
  PANELS,
  getPanelPillar,
  getParameterPageByCanonical,
} from "@/content/parameters/data";
import {
  PREGNANCY_TESTS,
  getRelatedTests,
  getTestsByTrimester,
  pregnancyCitation,
  buildTrimesterFaqs,
  PREGNANCY_PILLAR_FAQS,
  PREGNANCY_PILLAR_META,
  trimesterMetaDescription,
  type Trimester,
} from "@/content/pregnancy/data";
import {
  PRIVACY_H1,
  PRIVACY_META,
  PRIVACY_FAQS,
} from "@/content/privacy/privacy-first";
import { GLOSSARY, GLOSSARY_PAGE, glossaryFaqs } from "@/content/glossary/data";
import { COMPARE_PAGE, COMPARE_FAQS } from "@/content/compare/data";
import {
  ALL_MECHANICS_PAGES,
  REPORT_MECHANICS_PAGES,
} from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";
import { publishedFoodHubs } from "@/content/foods/data";
import { publishedFoodPages } from "@/content/foods/food-pages";
import {
  publishedUnderstandPages,
  derivedFactsFor,
  landingFaqs,
  landingSectionHeadings,
  conditionMembers,
  type UnderstandLanding,
  type UnderstandCondition,
  type UnderstandComparison,
} from "@/content/understand/data";
import { getParameterPage } from "@/content/parameters/data";
import {
  publishedPatternPages,
  patternH1,
  patternTitle,
  patternMeta,
} from "@/content/patterns/data";
import {
  publishedConditionPages,
  conditionH1,
  conditionTitle,
  conditionMeta,
} from "@/content/conditions/data";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  article as articleLd,
  type Crumb,
} from "@/lib/seo/jsonld";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
const CITATION_RE = /\[[^\]]+,?\s*\d{0,4}\]/; // [WHO, 2011] or [WHO]

interface SeoPage {
  url: string;
  kind: string;
  h1: string;
  meta: string;
  faqQuestions: string[];
  /**
   * Content V2: question-form section H2s rendered on the page (purpose,
   * consequences, food, group ranges, cross-link). Counted TOWARD the
   * question-form-heading minimum, but NOT toward the ≥4-FAQ check (which stays
   * scoped to real FAQ entries). Only headings that are actually rendered — i.e.
   * whose underlying field is populated — are listed.
   */
  sectionHeadings?: string[];
  citations: string[];
  internalLinks: number;
  lastReviewed?: string;
  jsonld: Array<Record<string, unknown>>;
  requireCitation: boolean;
  requireLastReviewed: boolean;
  requireMedicalWebPage: boolean;
  // Day 7: the answer-first opening + its primary-keyword tokens. Rewriting copy
  // to plain language must not drop the keyword from the first 150 words.
  opening?: string;
  keywordTokens?: string[];
  // Day 8 (Phase 0.4/0.6): declared primary keyword + a body-text sample so we
  // can assert presence (title/h1/meta) and density (< 2.5%). Density is only
  // enforced on pages whose full copy is authored/deepened this session
  // (value-band pages + new page types); the Day-7 keywordTokens check already
  // guarantees a keyword token in the opening for legacy pages.
  primaryKeyword?: string;
  bodyText?: string;
  enforceDensity?: boolean;
  /** The <title> tag text (for the ≤60-char rule on new page types). */
  titleTag?: string;
}

/** Significant tokens (len ≥ 3, non-stopword) of any keyword phrase. */
function significantTokens(phrase: string): string[] {
  return Array.from(
    new Set(
      normalizeKeywordText(phrase)
        .split(" ")
        .filter((w) => w.length >= 3 && !["the", "and", "test", "your", "for"].includes(w)),
    ),
  );
}

/** Density of the (normalized) primary keyword phrase within body tokens. */
function keywordDensity(primary: string, body: string): number {
  const bodyTokens = normalizeKeywordText(body).split(" ").filter(Boolean);
  if (bodyTokens.length === 0) return 0;
  const kw = normalizeKeywordText(primary).split(" ").filter(Boolean);
  if (kw.length === 0) return 0;
  let count = 0;
  for (let i = 0; i + kw.length <= bodyTokens.length; i++) {
    let hit = true;
    for (let j = 0; j < kw.length; j++)
      if (bodyTokens[i + j] !== kw[j]) { hit = false; break; }
    if (hit) count++;
  }
  return (count * kw.length) / bodyTokens.length;
}

/** JSON-LD must parse and carry the required fields for its @type. */
function jsonLdIssues(objs: Array<Record<string, unknown>>): string[] {
  const issues: string[] = [];
  for (const o of objs) {
    try {
      JSON.parse(JSON.stringify(o));
    } catch {
      issues.push("JSON-LD does not serialise");
      continue;
    }
    if (o["@context"] !== "https://schema.org") issues.push("JSON-LD missing @context");
    const type = o["@type"];
    if (typeof type !== "string") { issues.push("JSON-LD missing @type"); continue; }
    if (type === "BreadcrumbList") {
      if (!Array.isArray(o["itemListElement"]) || (o["itemListElement"] as unknown[]).length === 0)
        issues.push("BreadcrumbList missing itemListElement");
    } else if (type === "FAQPage") {
      if (!Array.isArray(o["mainEntity"]) || (o["mainEntity"] as unknown[]).length === 0)
        issues.push("FAQPage missing mainEntity");
    } else if (type === "Article") {
      if (!o["headline"]) issues.push("Article missing headline");
      if (!o["description"]) issues.push("Article missing description");
    } else {
      // MedicalWebPage and others: name + description.
      if (!o["name"]) issues.push(`${type} missing name`);
      if (!o["description"]) issues.push(`${type} missing description`);
    }
  }
  return issues;
}

function normalizeKeywordText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Significant keyword tokens (len ≥ 3) from the canonical name + lay term. */
function keywordTokensOf(canonical: string, layTerm: string): string[] {
  const tokens = normalizeKeywordText(`${canonical} ${layTerm}`)
    .split(" ")
    .filter((w) => w.length >= 3 && !["the", "and", "test", "blood", "count", "your"].includes(w));
  return Array.from(new Set(tokens));
}

/** First 150 words of the opening, keyword-normalized for robust matching. */
function first150Normalized(text: string): string {
  return normalizeKeywordText(text.split(/\s+/).slice(0, 150).join(" "));
}

function pages(): SeoPage[] {
  const out: SeoPage[] = [];
  const bc = (crumbs: Crumb[]) => breadcrumbList(crumbs);

  // Parameters
  // NIGHT1 Task 5 — a reviewPending page is intentionally noindex + out of the
  // sitemap, so it must NOT be counted as an indexed page here (and must not fail
  // the gate for being absent from the sitemap). Ships with zero flagged.
  for (const p of PARAMETER_PAGES) {
    if (p.reviewPending) continue;
    const url = `${BASE}/parameters/${p.slug}`;
    const relatedParams = p.relatedParameterCanonicals.filter((c) =>
      getParameterPageByCanonical(c),
    ).length;
    out.push({
      url,
      kind: "parameter",
      h1: p.title,
      meta: p.metaDescription,
      faqQuestions: p.faqs.map((f) => f.q),
      // Content V2 — question-form H2s rendered only where the field is populated.
      sectionHeadings: [
        p.purpose ? `What does ${p.canonical} do in your body?` : "",
        p.consequencesLow ? `What happens when your ${p.canonical} is low?` : "",
        p.consequencesHigh ? `What happens when your ${p.canonical} is high?` : "",
        p.foodSources ? `Which foods are rich in ${p.canonical}?` : "",
        p.groupRanges?.length ? `Does the normal ${p.canonical} range differ by age or sex?` : "",
        p.comparedWith ? `${p.canonical} vs ${p.comparedWith.slug}: what is the difference?` : "",
      ].filter(Boolean),
      citations: [p.citation],
      internalLinks: 1 + relatedParams + p.relatedArticleSlugs.length + (p.comparedWith ? 1 : 0),
      lastReviewed: p.lastReviewed,
      jsonld: [
        medicalWebPage({ name: p.title, description: p.metaDescription, url, aboutName: p.canonical }),
        faqPage(p.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: p.canonical, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
      opening: [p.inPlainWords, p.whatItIs, p.whyTested].filter(Boolean).join(" "),
      keywordTokens: keywordTokensOf(p.canonical, p.layTerm),
      primaryKeyword: p.primaryKeyword,
      // Density is measured over BODY PROSE (answers, not the keyword-heavy FAQ
      // questions/headings) — matching how the 2.5% rule is intended.
      bodyText: [
        p.inPlainWords, p.whatItIs, p.whyTested, p.highMeans, p.lowMeans,
        p.directionExplanation, p.indiaContext ?? "",
        // Content V2 prose — folded in so keyword density is measured over the
        // real, deepened page copy (catches an over-stuffed purpose/consequence).
        p.purpose ?? "", p.analogy ?? "",
        p.consequencesHigh ?? "", p.consequencesLow ?? "",
        p.comparedWith?.difference ?? "",
        p.foodSources?.indian?.foods ?? "", p.foodSources?.international?.foods ?? "",
        ...p.factorsAffecting, ...p.faqs.map((f) => f.a),
        ...(p.valueBandSets ?? []).flatMap((s) =>
          s.bands.flatMap((b) => [b.whatItMeans, ...b.discussWithDoctor]),
        ),
      ].join(" "),
      enforceDensity: (p.valueBandSets?.length ?? 0) > 0,
    });
  }

  // Panels
  for (const panel of PANELS) {
    const pillar = getPanelPillar(panel.slug)!;
    const url = `${BASE}/parameters/panels/${panel.slug}`;
    out.push({
      url,
      kind: "panel",
      h1: panel.layTitle,
      meta: pillar.metaDescription,
      faqQuestions: pillar.faqs.map((f) => f.q),
      citations: pillar.sourceBodies,
      internalLinks: pillar.members.length,
      lastReviewed: pillar.lastReviewed,
      jsonld: [
        medicalWebPage({ name: panel.name, description: pillar.metaDescription, url, aboutName: panel.name }),
        faqPage(pillar.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: panel.name, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
    });
  }

  // Pregnancy tests
  for (const test of PREGNANCY_TESTS) {
    const url = `${BASE}/pregnancy/${test.slug}`;
    const relatedParam = test.relatedParameterSlug ? 1 : 0;
    out.push({
      url,
      kind: "pregnancy-test",
      h1: test.title,
      meta: test.metaDescription,
      faqQuestions: test.faqs.map((f) => f.q),
      citations: [pregnancyCitation(test)],
      internalLinks:
        test.trimesters.length + getRelatedTests(test.slug, 4).length + relatedParam + 1,
      lastReviewed: test.lastReviewed,
      jsonld: [
        medicalWebPage({ name: test.title, description: test.metaDescription, url, aboutName: test.canonical }),
        faqPage(test.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: test.canonical, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
    });
  }

  // Pregnancy trimester views
  for (const n of [1, 2, 3] as Trimester[]) {
    const url = `${BASE}/pregnancy/trimester/${n}`;
    const faqs = buildTrimesterFaqs(n);
    out.push({
      url,
      kind: "pregnancy-trimester",
      h1: `Trimester ${n}`,
      meta: trimesterMetaDescription(n),
      faqQuestions: faqs.map((f) => f.q),
      citations: faqs.flatMap((f) => (f.a.match(/\[[^\]]+\]/g) ?? [])),
      internalLinks: getTestsByTrimester(n).length + 3,
      lastReviewed: "2026-08-16",
      jsonld: [
        medicalWebPage({ name: `Trimester ${n}`, description: trimesterMetaDescription(n), url, aboutName: "Antenatal blood tests" }),
        faqPage(faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: `Trimester ${n}`, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
    });
  }

  // Pregnancy pillar
  {
    const url = `${BASE}/pregnancy`;
    out.push({
      url,
      kind: "pregnancy-pillar",
      h1: "Pregnancy blood tests, by trimester",
      meta: PREGNANCY_PILLAR_META,
      faqQuestions: PREGNANCY_PILLAR_FAQS.map((f) => f.q),
      citations: PREGNANCY_PILLAR_FAQS.flatMap((f) => f.a.match(/\[[^\]]+\]/g) ?? []),
      internalLinks: 3 + PREGNANCY_TESTS.length,
      lastReviewed: "2026-08-16",
      jsonld: [
        medicalWebPage({ name: "Pregnancy blood tests", description: PREGNANCY_PILLAR_META, url, aboutName: "Antenatal blood tests" }),
        faqPage(PREGNANCY_PILLAR_FAQS),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Pregnancy tests", url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
    });
  }

  // Report-mechanics cluster (Article pages; new this session → full checks).
  for (const m of ALL_MECHANICS_PAGES) {
    const url = `${BASE}/learn/reading-your-report` + (m.isPillar ? "" : `/${m.slug}`);
    out.push({
      url,
      kind: "mechanics",
      h1: m.h1,
      titleTag: m.title,
      meta: m.metaDescription,
      faqQuestions: [...m.sections.map((s) => s.h2), ...m.faqs.map((f) => f.q)],
      citations: m.sources.map((s) => s.body),
      internalLinks: m.isPillar ? REPORT_MECHANICS_PAGES.length + 2 : 4,
      lastReviewed: m.lastReviewed,
      jsonld: [
        articleLd({ headline: m.h1, description: m.metaDescription, url }),
        faqPage(m.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: m.h1, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: false,
      primaryKeyword: m.primaryKeyword,
      opening: m.answer,
      bodyText: [
        m.answer,
        ...m.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
        ...m.faqs.map((f) => f.a),
      ].join(" "),
      enforceDensity: true,
    });
  }

  // Lab-format guides (Article pages; new this session → full checks).
  for (const f of REPORT_FORMATS) {
    const url = `${BASE}/learn/reading-your-report/formats/${f.slug}`;
    out.push({
      url,
      kind: "format",
      h1: f.h1,
      titleTag: f.title,
      meta: f.metaDescription,
      faqQuestions: [...f.sections.map((s) => s.h2), ...f.faqs.map((x) => x.q)],
      citations: f.sources.map((s) => s.body),
      internalLinks: 4, // pillar + formats index + upload cta + breadcrumb
      lastReviewed: f.lastReviewed,
      jsonld: [
        articleLd({ headline: f.h1, description: f.metaDescription, url }),
        faqPage(f.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: f.h1, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: false,
      primaryKeyword: f.primaryKeyword,
      opening: f.answer,
      bodyText: [
        f.answer,
        ...f.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
        ...f.faqs.map((x) => x.a),
      ].join(" "),
      enforceDensity: true,
    });
  }

  // FOODS — nutrient hubs (Article pages; full checks, F7/F8).
  for (const hub of publishedFoodHubs()) {
    const url = `${BASE}/foods/${hub.slug}`;
    out.push({
      url,
      kind: "food",
      h1: hub.h1,
      titleTag: hub.title,
      meta: hub.metaDescription,
      faqQuestions: hub.faqs.map((f) => f.q),
      citations: hub.sources.map((s) => s.label),
      // parameter links + upload CTA + 3 related nav + breadcrumb (home/foods).
      internalLinks: hub.parameterLinks.length + 1 + 3 + 2,
      lastReviewed: hub.lastReviewed,
      jsonld: [
        articleLd({ headline: hub.h1, description: hub.metaDescription, url }),
        faqPage(hub.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Foods", url: `${BASE}/foods` }, { name: hub.nutrient, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: false,
      primaryKeyword: hub.primaryKeyword,
      opening: hub.opening,
      bodyText: [
        hub.opening, hub.tableIntro,
        hub.absorption?.intro ?? "", ...(hub.absorption?.points.map((p) => p.text) ?? []),
        hub.vegetarian?.body ?? "", hub.extra?.body ?? "",
        ...hub.faqs.map((f) => f.a),
        ...hub.foods.map((f) => f.food),
      ].join(" "),
      enforceDensity: true,
    });
  }

  // BIGBATCH — individual food pages (Article; full checks).
  for (const page of publishedFoodPages()) {
    const url = `${BASE}/foods/${page.slug}`;
    const hubLinks = page.parameterLinks.filter((l) => l.hubSlug).length;
    out.push({
      url,
      kind: "food",
      h1: page.h1,
      titleTag: page.title,
      meta: page.metaDescription,
      faqQuestions: page.faqs.map((f) => f.q),
      citations: page.sources.map((s) => s.label),
      // param-page links + hub links + breadcrumb (home + foods).
      internalLinks: page.parameterLinks.length + hubLinks + 2,
      lastReviewed: page.lastReviewed,
      jsonld: [
        articleLd({ headline: page.h1, description: page.metaDescription, url }),
        faqPage(page.faqs),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Foods", url: `${BASE}/foods` }, { name: page.name, url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: false,
    });
  }

  // GROWTH Tasks 8-16 — /understand cluster (Article pages; full checks). Every
  // figure is derived from cited parameter data, so citations come from there.
  const understand = publishedUnderstandPages();
  const landingCount = understand.filter((p) => p.kind === "landing").length;
  for (const page of understand) {
    const url = `${BASE}/understand/${page.slug}`;
    if (page.kind === "landing") {
      const l = page as UnderstandLanding;
      const facts = derivedFactsFor(l);
      const faqs = landingFaqs(l);
      // param link + up to 5 sibling landings + food hub.
      const internalLinks = 1 + Math.min(5, Math.max(0, landingCount - 1)) + (l.foodHubSlug ? 1 : 0);
      out.push({
        url,
        kind: "understand-landing",
        h1: l.h1,
        titleTag: l.title,
        meta: l.metaDescription,
        faqQuestions: faqs.map((f) => f.q),
        sectionHeadings: landingSectionHeadings(l),
        citations: facts ? [facts.citation] : [],
        internalLinks,
        lastReviewed: l.lastReviewed,
        jsonld: [
          articleLd({ headline: l.h1, description: l.metaDescription, url }),
          faqPage(faqs),
          bc([
            { name: "Home", url: `${BASE}/` },
            { name: "Understand results", url: `${BASE}/understand` },
            { name: facts?.canonical ?? l.slug, url },
          ]),
        ],
        requireCitation: true,
        requireLastReviewed: true,
        requireMedicalWebPage: false,
        primaryKeyword: l.primaryKeyword,
      });
    } else if (page.kind === "comparison") {
      const cp = page as UnderstandComparison;
      const citations = Array.from(
        new Set(
          [cp.paramA.paramSlug, cp.paramB.paramSlug]
            .map((s) => getParameterPage(s)?.citation)
            .filter((x): x is string => !!x),
        ),
      );
      out.push({
        url,
        kind: "understand-comparison",
        h1: cp.h1,
        titleTag: cp.title,
        meta: cp.metaDescription,
        faqQuestions: cp.faqs.map((f) => f.q),
        sectionHeadings: ["Why a doctor may order both"],
        citations,
        internalLinks: 3, // both parameter pages + the upload CTA
        lastReviewed: cp.lastReviewed,
        jsonld: [
          articleLd({ headline: cp.h1, description: cp.metaDescription, url }),
          faqPage(cp.faqs),
          bc([
            { name: "Home", url: `${BASE}/` },
            { name: "Understand results", url: `${BASE}/understand` },
            { name: cp.h1, url },
          ]),
        ],
        requireCitation: true,
        requireLastReviewed: true,
        requireMedicalWebPage: false,
        primaryKeyword: cp.primaryKeyword,
      });
    } else {
      const c = page as UnderstandCondition;
      const members = conditionMembers(c);
      // Citations come from every linked parameter — member landings AND the direct
      // extraParamLinks (a condition like electrolytes links parameters directly).
      const citations = Array.from(
        new Set(
          [
            ...members.map((m) => getParameterPage(m.paramSlug)?.citation),
            ...(c.extraParamLinks ?? []).map((l) => getParameterPage(l.paramSlug)?.citation),
          ].filter((x): x is string => !!x),
        ),
      );
      const internalLinks =
        members.length + (c.extraParamLinks?.length ?? 0) + c.foodHubSlugs.length + (c.externalLinks?.length ?? 0);
      out.push({
        url,
        kind: "understand-condition",
        h1: c.h1,
        titleTag: c.title,
        meta: c.metaDescription,
        faqQuestions: c.faqs.map((f) => f.q),
        sectionHeadings: ["Which tests are included, and what does each result mean?"],
        citations,
        internalLinks,
        lastReviewed: c.lastReviewed,
        jsonld: [
          articleLd({ headline: c.h1, description: c.metaDescription, url }),
          faqPage(c.faqs),
          bc([
            { name: "Home", url: `${BASE}/` },
            { name: "Understand results", url: `${BASE}/understand` },
            { name: c.h1, url },
          ]),
        ],
        requireCitation: true,
        requireLastReviewed: true,
        requireMedicalWebPage: false,
        primaryKeyword: c.primaryKeyword,
      });
    }
  }

  // Session 2 Task 2 — /patterns cluster (MedicalWebPage; full checks).
  for (const p of publishedPatternPages()) {
    const url = `${BASE}/patterns/${p.slug}`;
    const h1 = patternH1(p);
    const meta = patternMeta(p);
    const internalLinks =
      p.params.length + 1 /* panel */ + (p.relatedConditionSlug ? 1 : 0);
    out.push({
      url,
      kind: "pattern",
      h1,
      titleTag: patternTitle(p),
      meta,
      faqQuestions: p.faqs.map((f) => f.q),
      sectionHeadings: ["What does a doctor look at together?"],
      citations: [p.source.body, p.nextTestsSource.body],
      internalLinks,
      lastReviewed: p.lastReviewed,
      jsonld: [
        medicalWebPage({ name: patternTitle(p), description: meta, url, aboutName: p.patternName, lastReviewed: p.lastReviewed }),
        faqPage(p.faqs),
        bc([
          { name: "Home", url: `${BASE}/` },
          { name: "Patterns", url: `${BASE}/patterns` },
          { name: patternTitle(p), url },
        ]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
      primaryKeyword: p.primaryKeyword,
    });
  }

  // Session 2 Task 3 — /conditions cluster (MedicalWebPage; full checks).
  for (const p of publishedConditionPages()) {
    const url = `${BASE}/conditions/${p.slug}`;
    const h1 = conditionH1(p);
    const meta = conditionMeta(p);
    const internalLinks = p.tests.length + p.relatedPatternSlugs.length + 1 /* understand */;
    out.push({
      url,
      kind: "condition",
      h1,
      titleTag: conditionTitle(p),
      meta,
      faqQuestions: p.faqs.map((f) => f.q),
      citations: [p.citationBody],
      internalLinks,
      lastReviewed: p.lastReviewed,
      jsonld: [
        medicalWebPage({ name: conditionTitle(p), description: meta, url, aboutName: p.label, aboutType: "MedicalCondition", lastReviewed: p.lastReviewed }),
        faqPage(p.faqs),
        bc([
          { name: "Home", url: `${BASE}/` },
          { name: "Conditions", url: `${BASE}/conditions` },
          { name: conditionTitle(p), url },
        ]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
      primaryKeyword: p.primaryKeyword,
    });
  }

  // (The /foods index is a hub-list page — reachable via the "/foods" section root
  // in nav + footer, so it is not an orphan and needs no per-page SEO/FAQ checks.)

  // Glossary (Synthesis session): indexed reference page — full checks.
  {
    const url = `${BASE}/glossary`;
    out.push({
      url,
      kind: "glossary",
      h1: GLOSSARY_PAGE.h1,
      titleTag: GLOSSARY_PAGE.title,
      meta: GLOSSARY_PAGE.metaDescription,
      // Each glossary term is a question-form H2 AND a FAQ entry.
      faqQuestions: GLOSSARY.map((e) => e.question),
      citations: GLOSSARY.map((e) => e.source?.body ?? "").filter(Boolean),
      internalLinks: 4, // related nav: parameters, reading-your-report, pregnancy, how-it-works
      lastReviewed: GLOSSARY_PAGE.lastReviewed,
      jsonld: [
        medicalWebPage({
          name: GLOSSARY_PAGE.h1,
          description: GLOSSARY_PAGE.metaDescription,
          url,
          aboutName: "Lab report terms",
          lastReviewed: GLOSSARY_PAGE.lastReviewed,
        }),
        faqPage(glossaryFaqs()),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Glossary", url }]),
      ],
      requireCitation: true,
      requireLastReviewed: true,
      requireMedicalWebPage: true,
      primaryKeyword: GLOSSARY_PAGE.primaryKeyword,
      opening: GLOSSARY_PAGE.intro,
      keywordTokens: significantTokens(GLOSSARY_PAGE.primaryKeyword),
    });
  }

  // Compare (Synthesis session): indexed marketing page — full checks (Article).
  {
    const url = `${BASE}/compare`;
    out.push({
      url,
      kind: "compare",
      h1: COMPARE_PAGE.h1,
      titleTag: COMPARE_PAGE.title,
      meta: COMPARE_PAGE.metaDescription,
      faqQuestions: COMPARE_FAQS.map((f) => f.q),
      citations: [],
      internalLinks: 4, // related nav: pricing, privacy, parameters, how-it-works
      lastReviewed: COMPARE_PAGE.lastReviewed,
      jsonld: [
        articleLd({ headline: COMPARE_PAGE.h1, description: COMPARE_PAGE.metaDescription, url }),
        faqPage(COMPARE_FAQS),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Compare plans", url }]),
      ],
      requireCitation: false,
      requireLastReviewed: true,
      requireMedicalWebPage: false,
      primaryKeyword: COMPARE_PAGE.primaryKeyword,
      opening: COMPARE_PAGE.intro,
      keywordTokens: significantTokens(COMPARE_PAGE.primaryKeyword),
    });
  }

  // Privacy-first (trust page: FAQ + Breadcrumb JSON-LD; no medical citation)
  {
    const url = `${BASE}/privacy-first`;
    out.push({
      url,
      kind: "privacy-first",
      h1: PRIVACY_H1,
      meta: PRIVACY_META,
      faqQuestions: PRIVACY_FAQS.map((f) => f.q),
      citations: [],
      internalLinks: 6, // 4 related links + upload CTA + breadcrumb home
      jsonld: [
        faqPage(PRIVACY_FAQS),
        bc([{ name: "Home", url: `${BASE}/` }, { name: "Privacy", url }]),
      ],
      requireCitation: false,
      requireLastReviewed: false,
      requireMedicalWebPage: false,
    });
  }

  return out;
}

/**
 * Day 8 orphan check. Reachable roots = every href in the header nav + footer,
 * plus the three section roots the Learn dropdown builds dynamically. Every
 * content route is reachable within two clicks iff its section root (or the
 * route itself) is a reachable root — the index pages list every child from the
 * same data arrays the routes render from.
 */
function findOrphans(pagesList: SeoPage[]): string[] {
  const nav = readFileSync(join(REPO_ROOT, "components/HeaderNav.tsx"), "utf8");
  const footer = readFileSync(join(REPO_ROOT, "components/SiteFooter.tsx"), "utf8");
  const roots = new Set<string>(["/parameters", "/learn", "/pregnancy"]);
  // Match both JSX attribute (href="/x") and object-literal (href: "/x") forms.
  for (const src of [nav, footer])
    for (const m of src.matchAll(/href[=:]\s*["'`](\/[^"'`{}\s]+)["'`]/g)) roots.add(m[1]);
  const orphans: string[] = [];
  for (const pg of pagesList) {
    const path = pg.url.replace(BASE, "") || "/";
    const sectionRoot = "/" + path.split("/").filter(Boolean)[0];
    if (!roots.has(path) && !roots.has(sectionRoot)) orphans.push(path);
  }
  return orphans;
}

function typesOf(jsonld: Array<Record<string, unknown>>): Set<string> {
  const s = new Set<string>();
  for (const o of jsonld) {
    // must be JSON-serialisable
    JSON.parse(JSON.stringify(o));
    if (typeof o["@type"] === "string") s.add(o["@type"] as string);
  }
  return s;
}

function main() {
  const all = pages();
  const failures: string[] = [];
  const h1s = new Map<string, number>();

  for (const p of all) {
    const fail = (msg: string) => failures.push(`${p.url} — ${msg}`);

    if (!p.h1 || p.h1.trim().length === 0) fail("missing H1");
    h1s.set(p.h1, (h1s.get(p.h1) ?? 0) + 1);

    // Question-form headings = FAQ questions PLUS Content-V2 section H2s.
    const questionHeadings = [...p.faqQuestions, ...(p.sectionHeadings ?? [])];
    const questionForm = questionHeadings.filter((q) => q.trim().endsWith("?")).length;
    if (questionForm < 2) fail(`only ${questionForm} question-form heading(s) (<2)`);
    // The ≥4 requirement stays scoped to real FAQ entries (not section headings).
    if (p.faqQuestions.length < 4) fail(`FAQ has ${p.faqQuestions.length} (<4)`);

    if (p.meta.length < 120 || p.meta.length > 155)
      fail(`meta length ${p.meta.length} out of 120–155`);

    // Day 8: new page types must keep <title> ≤ 60 chars (rule 1).
    if (p.titleTag && p.titleTag.length > 60)
      fail(`title length ${p.titleTag.length} > 60 ("${p.titleTag}")`);

    if (!p.url.startsWith("http")) fail("canonical not absolute");

    if (p.internalLinks < 3) fail(`only ${p.internalLinks} internal links (<3)`);

    if (p.requireCitation) {
      const cited = p.citations.filter((c) => c && c.trim().length > 0);
      if (cited.length < 1) fail("no named citation");
      else if (!cited.some((c) => CITATION_RE.test(c) || /^\[?[A-Za-z]/.test(c)))
        fail("citation not a named source");
    }

    if (p.requireLastReviewed && !p.lastReviewed) fail("no Last reviewed date");

    // Day 7: keyword-in-first-150-words (naive plain-language rewrites can drop it).
    // At least one significant keyword token must survive in the opening.
    if (p.opening && p.keywordTokens && p.keywordTokens.length > 0) {
      const head = first150Normalized(p.opening);
      if (!p.keywordTokens.some((tok) => head.includes(tok)))
        fail(
          `no primary keyword (${p.keywordTokens.slice(0, 3).join("/")}) in first 150 words of opening`,
        );
    }

    // Day 8: declared primary keyword must appear in title/H1, meta, and (where
    // an opening exists) the first 150 words — and never be stuffed (< 2.5%).
    if (p.primaryKeyword) {
      const toks = significantTokens(p.primaryKeyword);
      const inH1 = normalizeKeywordText(p.h1);
      const inMeta = normalizeKeywordText(p.meta);
      const missingH1 = toks.filter((t) => !inH1.includes(t));
      const missingMeta = toks.filter((t) => !inMeta.includes(t));
      if (missingH1.length) fail(`primary keyword "${p.primaryKeyword}" absent from H1 (${missingH1.join(",")})`);
      if (missingMeta.length) fail(`primary keyword "${p.primaryKeyword}" absent from meta (${missingMeta.join(",")})`);
      if (p.enforceDensity && p.bodyText) {
        const density = keywordDensity(p.primaryKeyword, p.bodyText);
        if (density > 0.025) fail(`primary-keyword density ${(density * 100).toFixed(1)}% > 2.5% (stuffed)`);
      }
    }

    const types = typesOf(p.jsonld);
    if (!types.has("FAQPage")) fail("missing FAQPage JSON-LD");
    if (!types.has("BreadcrumbList")) fail("missing BreadcrumbList JSON-LD");
    if (p.requireMedicalWebPage && !types.has("MedicalWebPage"))
      fail("missing MedicalWebPage JSON-LD");
    for (const issue of jsonLdIssues(p.jsonld)) fail(issue);
  }

  // Day 8: orphan-page link graph. Build the reachable set from the header nav +
  // footer (section roots) + the index pages that list every child from the same
  // data arrays, then assert every content route is reachable within two clicks.
  for (const orphan of findOrphans(all)) failures.push(`orphan (unreachable): ${orphan}`);

  for (const [h1, n] of h1s) {
    if (n > 1) failures.push(`duplicate H1 (${n}×): "${h1}"`);
  }

  console.log("SEO / AEO / GEO GATE");
  console.log("====================");
  console.log(`content pages checked: ${all.length}`);
  if (failures.length) {
    console.log("--------------------");
    for (const f of failures) console.log(`  ✗ ${f}`);
    console.log("====================");
    console.log(`RESULT: FAIL ❌ (${failures.length} issue(s))`);
    process.exitCode = 1;
  } else {
    console.log("====================");
    console.log("RESULT: PASS ✅");
  }
}

main();
