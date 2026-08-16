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
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  type Crumb,
} from "@/lib/seo/jsonld";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
const CITATION_RE = /\[[^\]]+,?\s*\d{0,4}\]/; // [WHO, 2011] or [WHO]

interface SeoPage {
  url: string;
  kind: string;
  h1: string;
  meta: string;
  faqQuestions: string[];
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
  for (const p of PARAMETER_PAGES) {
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
      citations: [p.citation],
      internalLinks: 1 + relatedParams + p.relatedArticleSlugs.length,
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

    if (!p.faqQuestions.some((q) => q.trim().endsWith("?")))
      fail("no question-form heading");
    if (p.faqQuestions.length < 4) fail(`FAQ has ${p.faqQuestions.length} (<4)`);

    if (p.meta.length < 120 || p.meta.length > 155)
      fail(`meta length ${p.meta.length} out of 120–155`);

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

    const types = typesOf(p.jsonld);
    if (!types.has("FAQPage")) fail("missing FAQPage JSON-LD");
    if (!types.has("BreadcrumbList")) fail("missing BreadcrumbList JSON-LD");
    if (p.requireMedicalWebPage && !types.has("MedicalWebPage"))
      fail("missing MedicalWebPage JSON-LD");
  }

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
