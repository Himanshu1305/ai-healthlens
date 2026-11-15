/**
 * lib/seo/jsonld.ts — schema.org JSON-LD builders shared across content pages.
 * Kept dependency-free and pure so pages stay server-rendered and testable.
 */
import { brand } from "@/lib/brand";

export interface Crumb {
  name: string;
  url: string; // absolute
}

/**
 * The ReadMyReport publisher/author entity node (BUG / Phase 7). AI answer
 * engines (Perplexity's crawler in particular) parse `publisher` and `author`
 * from Article/MedicalWebPage schema and score a page with LESS confidence when
 * they are absent. We emit a full Organization node — name, URL and logo.
 *
 * `author` is HONEST: there is no medical reviewer, so the author is the
 * Organization, never a fabricated person.
 */
export function organizationNode() {
  const base = brand.deployedUrl;
  return {
    "@type": "Organization",
    name: brand.name,
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/og-default.png` },
  };
}

export function breadcrumbList(items: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: c.url,
    })),
  };
}

export function faqPage(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/**
 * Session 2 Task 4 — the named reviewing entity for YMYL health content. HONEST:
 * there is no individual medical reviewer, so the reviewer is the Organization's
 * content team, never a fabricated person. Points at the published methodology.
 */
export function medicalReviewerNode() {
  return {
    "@type": "Organization",
    name: `${brand.name} Medical Content Team`,
    url: `${brand.deployedUrl}/about/methodology`,
  };
}

export function medicalWebPage(args: {
  name: string;
  description: string;
  url: string;
  aboutName: string;
  aboutType?: string;
  lastReviewed?: string;
  datePublished?: string;
  dateModified?: string;
  /** Session 2 Task 4 — the cited sources behind the page (named bodies). */
  citation?: string[];
  /** Session 2 Task 4 — BCP-47 language code; defaults to "en". */
  inLanguage?: string;
  /** NIGHT23 Task 1 — named conditions this test is associated with. Added to the
   *  `about` array as MedicalCondition entities (never "diagnoses" — association). */
  conditions?: string[];
  /** NIGHT23 Task 1 — CSS selectors for the answer-ready content (Speakable). */
  speakableSelectors?: string[];
}) {
  // dateModified defaults to the genuine last-reviewed date (never a build
  // timestamp); datePublished defaults to the same when no distinct original
  // date is supplied.
  const dateModified = args.dateModified ?? args.lastReviewed;
  const datePublished = args.datePublished ?? args.lastReviewed;
  const aboutType = args.aboutType ?? "MedicalTest";
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: args.name,
    description: args.description,
    // Session 2 Task 4 — for a MedicalTest, we NEVER diagnose, so usedToDiagnose
    // is explicitly the empty set. (Only emitted for MedicalTest, where the
    // property is defined.)
    // NIGHT23 Task 1 — `about` is the test entity plus any associated conditions
    // as MedicalCondition entities (association only — usedToDiagnose stays empty).
    about: [
      {
        "@type": aboutType,
        name: args.aboutName,
        ...(aboutType === "MedicalTest" ? { usedToDiagnose: [] } : {}),
      },
      ...(args.conditions ?? []).map((name) => ({ "@type": "MedicalCondition", name })),
    ],
    // NIGHT23 Task 1 — Speakable points voice/AI engines at the answer-first block.
    ...(args.speakableSelectors && args.speakableSelectors.length
      ? {
          speakable: {
            "@type": "SpeakableSpecification",
            cssSelector: args.speakableSelectors,
          },
        }
      : {}),
    // Session 2 Task 4 — the YMYL signals AI engines check: who reviewed it and
    // who it is for. The reviewer is the Organization's content team (honest).
    reviewedBy: medicalReviewerNode(),
    medicalAudience: { "@type": "MedicalAudience", audienceType: "Patient" },
    inLanguage: args.inLanguage ?? "en",
    author: organizationNode(),
    publisher: organizationNode(),
    mainEntityOfPage: args.url,
    ...(args.lastReviewed ? { lastReviewed: args.lastReviewed } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
    ...(args.citation && args.citation.length ? { citation: args.citation } : {}),
  };
}

/**
 * NIGHT23 Group D Rule 7 — MedicalTest schema for a tumour-marker page.
 * normalRange is the standing "see your lab" string, NEVER a bare number.
 */
export function medicalTest(args: {
  name: string;
  alternateName?: string[];
  relevantSpecialty?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalTest",
    name: args.name,
    ...(args.alternateName && args.alternateName.length ? { alternateName: args.alternateName } : {}),
    usedToDiagnose: [],
    normalRange: "See lab report reference range — varies by laboratory and method",
    relevantSpecialty: { "@type": "MedicalSpecialty", name: args.relevantSpecialty ?? "Oncology" },
  };
}

export function article(args: {
  headline: string;
  description: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
}) {
  // If only a publish date is known, the page hasn't been modified since — a
  // per-page real date, never a build timestamp.
  const dateModified = args.dateModified ?? args.datePublished;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: args.headline,
    description: args.description,
    mainEntityOfPage: args.url,
    author: organizationNode(),
    publisher: organizationNode(),
    ...(args.datePublished ? { datePublished: args.datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

/**
 * SEO Sprint 1 (E.1) — plain WebPage node for marketing / feature pages (no
 * medical claim). Everything comes from real page data; `isPartOf` points at the
 * site root from `brand.deployedUrl`.
 */
export function webPage(args: {
  name: string;
  description: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
}) {
  const dateModified = args.dateModified ?? args.datePublished;
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: args.name,
    description: args.description,
    url: args.url,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", name: brand.name, url: brand.deployedUrl },
    publisher: organizationNode(),
    ...(args.datePublished ? { datePublished: args.datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
  };
}

/**
 * SEO Sprint 1 (E.1) — MedicalDevice node for a calculator page. The calculator
 * is an informational tool, so `purpose` is stated as understanding a result —
 * never as diagnosing a condition.
 */
export function medicalDevice(args: {
  name: string;
  description: string;
  url: string;
  purpose?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalDevice",
    name: args.name,
    description: args.description,
    url: args.url,
    ...(args.purpose ? { purpose: args.purpose } : {}),
    manufacturer: organizationNode(),
  };
}

/** Render one or more JSON-LD objects as a single <script> payload string. */
export function jsonLdString(...objs: object[]): string {
  return JSON.stringify(objs.length === 1 ? objs[0] : objs);
}
