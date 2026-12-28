import type { Metadata } from "next";
import { brand } from "@/lib/brand";
import { jsonLdString } from "@/lib/seo/jsonld";
import { HomeView } from "@/components/home/HomeView";
import { homeAlternates } from "@/lib/i18n/home-seo";

/**
 * app/(marketing)/page.tsx — the "health in orbit" homepage (Dec 2026).
 *
 * Server component (SEO metadata + MedicalOrganization JSON-LD); the body is
 * components/home/HomeView, shared with the native homepages. It has client
 * islands only where needed: the hero (topics, markers, search, sample report),
 * the blood-age try-it and the pricing strip. Dense by design — every major
 * offering is visible as a box, a ticker or a link within ~1.5 screens:
 *   ticker → hero → numbers + privacy → more you can do → calculators →
 *   common questions → pricing → test library (all 180 guides).
 * Every value shown is a labelled sample. Copy stays educational (T2): no
 * diagnosis, no risk scores, no reviews or user counts we cannot back up.
 */
export const metadata: Metadata = {
  alternates: { canonical: "https://readmyreport.com/", languages: homeAlternates() },
  title: "ReadMyReport — Understand the report. Not just the numbers.",
  description:
    "Upload a lab report and get plain-language explanations of every value — what it measures, how it connects to other results, and the right questions to bring to your doctor. In 10 languages, any lab worldwide.",
  openGraph: {
    title: "ReadMyReport — Understand the report. Not just the numbers.",
    description: "Plain-language lab report explanations in 10 languages. Any lab, anywhere.",
  },
};

// Session 2 Task 4 — MedicalOrganization schema (a YMYL authority signal).
function medicalOrganizationJsonLd(): string {
  const base = brand.deployedUrl;
  return jsonLdString({
    "@context": "https://schema.org",
    "@type": "MedicalOrganization",
    name: brand.name,
    url: base,
    logo: { "@type": "ImageObject", url: `${base}/og-default.png` },
    description: "Patient education platform for blood test results",
    medicalSpecialty: "Laboratory Medicine",
    // Dec 2026 — brand signals: the spellings people type, and our own profiles,
    // so Google can tie "readmyreport" to this site rather than to generic
    // "my report" tools.
    alternateName: BRAND_ALTERNATE_NAMES,
    sameAs: BRAND_SAME_AS,
    email: "hello@readmyreport.com",
  });
}

/** Spellings of the brand people search for. */
const BRAND_ALTERNATE_NAMES = ["Read My Report", "readmyreport", "readmyreport.com", "ReadMyReport.com"];
/** Our own public profiles (owned accounts only). */
const BRAND_SAME_AS = [
  "https://www.youtube.com/@ReadMyReport",
  "https://www.instagram.com/contactreadmyreport/",
];

// Dec 2026 — WebSite schema: Google's preferred source for the site name shown
// in results, plus the search box target (our /search page).
function webSiteJsonLd(): string {
  const base = brand.deployedUrl;
  return jsonLdString({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: brand.name,
    alternateName: BRAND_ALTERNATE_NAMES,
    url: `${base}/`,
    inLanguage: ["en", "hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"],
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${base}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  });
}

export default function LandingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: medicalOrganizationJsonLd() }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: webSiteJsonLd() }} />
      <HomeView lang="en" />
    </>
  );
}
