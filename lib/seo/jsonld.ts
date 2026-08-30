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

export function medicalWebPage(args: {
  name: string;
  description: string;
  url: string;
  aboutName: string;
  aboutType?: string;
  lastReviewed?: string;
  datePublished?: string;
  dateModified?: string;
}) {
  // dateModified defaults to the genuine last-reviewed date (never a build
  // timestamp); datePublished defaults to the same when no distinct original
  // date is supplied.
  const dateModified = args.dateModified ?? args.lastReviewed;
  const datePublished = args.datePublished ?? args.lastReviewed;
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: args.name,
    description: args.description,
    about: { "@type": args.aboutType ?? "MedicalTest", name: args.aboutName },
    author: organizationNode(),
    publisher: organizationNode(),
    mainEntityOfPage: args.url,
    ...(args.lastReviewed ? { lastReviewed: args.lastReviewed } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ? { dateModified } : {}),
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

/** Render one or more JSON-LD objects as a single <script> payload string. */
export function jsonLdString(...objs: object[]): string {
  return JSON.stringify(objs.length === 1 ? objs[0] : objs);
}
