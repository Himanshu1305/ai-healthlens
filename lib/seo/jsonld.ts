/**
 * lib/seo/jsonld.ts — schema.org JSON-LD builders shared across content pages.
 * Kept dependency-free and pure so pages stay server-rendered and testable.
 */
import { brand } from "@/lib/brand";

export interface Crumb {
  name: string;
  url: string; // absolute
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
}) {
  return {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: args.name,
    description: args.description,
    about: { "@type": args.aboutType ?? "MedicalTest", name: args.aboutName },
    publisher: { "@type": "Organization", name: brand.name },
    mainEntityOfPage: args.url,
    ...(args.lastReviewed ? { lastReviewed: args.lastReviewed } : {}),
  };
}

export function article(args: {
  headline: string;
  description: string;
  url: string;
  datePublished?: string;
  dateModified?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: args.headline,
    description: args.description,
    mainEntityOfPage: args.url,
    publisher: { "@type": "Organization", name: brand.name },
    ...(args.datePublished ? { datePublished: args.datePublished } : {}),
    ...(args.dateModified ? { dateModified: args.dateModified } : {}),
  };
}

/** Render one or more JSON-LD objects as a single <script> payload string. */
export function jsonLdString(...objs: object[]): string {
  return JSON.stringify(objs.length === 1 ? objs[0] : objs);
}
