import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Ban, Scale } from "lucide-react";
import { brand } from "@/lib/brand";
import { jsonLdString } from "@/lib/seo/jsonld";
import { HomeHero } from "@/components/home/HomeHero";
import { BloodAgeMini } from "@/components/home/BloodAgeMini";
import { PricingStrip } from "@/components/home/PricingStrip";
import { ExploreLinks } from "@/components/home/ExploreLinks";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import { parametersForSystem } from "@/content/systems/data";
import { ORBIT_TOPICS } from "@/content/home/orbit";
import { CALCULATORS } from "@/lib/calculators/registry";

/**
 * app/(marketing)/page.tsx — the "health in orbit" homepage (Dec 2026).
 *
 * Server component (SEO metadata + MedicalOrganization JSON-LD) with client
 * islands only where needed: the hero (topics, markers, search, sample report),
 * the blood-age try-it and the pricing strip. Dense by design — every major
 * offering is visible as a box, a ticker or a link within ~1.5 screens:
 *   ticker → hero → numbers + privacy → more you can do → calculators →
 *   common questions → pricing → test library (all 180 guides).
 * Every value shown is a labelled sample. Copy stays educational (T2): no
 * diagnosis, no risk scores, no reviews or user counts we cannot back up.
 */
export const metadata: Metadata = {
  alternates: { canonical: "https://readmyreport.com/" },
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

/** Thin ticker under the header — real guide pages only. */
const TICKER_SLUGS = [
  "hemoglobin", "hba1c", "tsh", "ldl-cholesterol", "vitamin-d-25-oh", "vitamin-b12", "ferritin", "egfr", "crp",
  "esr", "uric-acid", "free-t4-ft4", "creatinine", "platelet-count", "homa-ir", "psa", "calcium", "serum-iron",
  "alt-sgpt", "ast-sgot", "hdl-cholesterol", "triglycerides", "albumin", "total-bilirubin", "rdw", "mcv",
  "sodium", "potassium", "fasting-glucose", "ggt",
];

const STATS = [
  { n: "180+", l: "Parameters explained" },
  { n: "10", l: "Languages, written natively" },
  { n: "80+", l: "Cross-parameter patterns" },
  { n: "Any", l: "Lab, worldwide" },
];

const TRUST = [
  { icon: Lock, title: "File deleted within seconds", body: "Only the extracted values are kept" },
  { icon: Ban, title: "Never used to train AI", body: "Not sold to insurers or advertisers" },
  { icon: Scale, title: "Built around DPDP & GDPR rights", body: "Delete everything, anytime" },
];

const MORE = [
  { k: "PDF", t: "Read my report", b: "Every value against your own lab’s range", href: "/upload", tag: "" },
  { k: "123", t: "Type your results", b: "No PDF? Enter the values by hand", href: "/enter-results", tag: "New" },
  { k: "Age", t: "Biological age", b: "Blood age from 9 routine values", href: "/calculators/biological-age", tag: "New" },
  { k: "Δ", t: "Compare reports", b: "See what changed since last time", href: "/dashboard/compare", tag: "" },
  { k: "Fam", t: "Family", b: "Your parents’ reports, from any country", href: "/parents-health", tag: "Pro" },
  { k: "?", t: "Doctor questions", b: "Save them, tick them off at the visit", href: "/dashboard/questions", tag: "New" },
  { k: "M", t: "Ask Meera", b: "Follow-up questions, in your language", href: "/meera", tag: "Pro" },
  { k: "Fe", t: "Foods by nutrient", b: "Iron, B12, vitamin D, calcium", href: "/foods", tag: "" },
  { k: "A–Z", t: "180+ test guides", b: "CBC to vitamin D, in 10 languages", href: "/parameters", tag: "" },
];

/** Calculators, most-searched first (BMI, A1C, eGFR … ). */
const CALC_ORDER = ["bmi", "a1c", "egfr", "cholesterol-ratio", "biological-age", "homa-ir", "corrected-calcium", "anion-gap"];
const CALC_BADGE: Record<string, [string, string]> = {
  bmi: ["BMI", "With Asian cut-offs"],
  a1c: ["A1C", "A1C ↔ average sugar"],
  egfr: ["eGFR", "From creatinine, age, sex"],
  "cholesterol-ratio": ["TC/HDL", "Total ÷ HDL"],
  "biological-age": ["41.8", "PhenoAge, 9 values"],
  "homa-ir": ["IR", "Insulin resistance"],
  "corrected-calcium": ["Ca", "Adjusted for albumin"],
  "anion-gap": ["AG", "From electrolytes"],
};

const QUESTIONS = [
  { tag: "CBC", q: "Is haemoglobin of 11 low for a woman?", b: "What the range means, what labs check next", href: "/parameters/hemoglobin" },
  { tag: "Thyroid", q: "My TSH is 5.2 — what does that mean?", b: "How TSH, T3 and T4 read together", href: "/parameters/tsh" },
  { tag: "Diabetes", q: "HbA1c 6.1: should I worry?", b: "What the bands mean and what to ask", href: "/parameters/hba1c" },
  { tag: "Vitamins", q: "Why is my B12 low if I eat well?", b: "Common reasons, explained simply", href: "/parameters/vitamin-b12" },
  { tag: "Kidney", q: "What does eGFR tell me?", b: "Calculate it free from creatinine", href: "/parameters/egfr" },
  { tag: "Lipids", q: "Is my LDL good or bad?", b: "Your number against your lab’s range", href: "/parameters/ldl-cholesterol" },
];

export default function LandingPage() {
  const bySlug = new Map(PARAMETER_PAGES.map((p) => [p.slug, p]));
  const ticker = TICKER_SLUGS.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const searchItems = PARAMETER_PAGES.map((p) => ({
    n: p.canonical,
    slug: p.slug,
    g: BODY_SYSTEMS[p.primarySystem as SystemSlug]?.name ?? "",
  }));
  const counts = Object.fromEntries(
    ORBIT_TOPICS.map((t) => [t.system, parametersForSystem(t.system as SystemSlug).length]),
  );
  const calcs = CALC_ORDER.map((s) => CALCULATORS.find((c) => c.slug === s)).filter(
    (c): c is NonNullable<typeof c> => Boolean(c),
  );

  return (
    <div className="bg-paper">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: medicalOrganizationJsonLd() }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: webSiteJsonLd() }} />

      {/* Ticker — real guide links, paused on hover, static under reduced motion */}
      <div className="overflow-hidden border-b border-ink/20 bg-brand" data-testid="home-ticker">
        <div className="home-ticker flex w-max gap-6 py-1.5 text-[13px] font-semibold text-brand-wash">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex gap-6" aria-hidden={copy === 1 ? true : undefined}>
              {ticker.map((p) => (
                <Link key={`${copy}-${p.slug}`} href={`/parameters/${p.slug}`} tabIndex={copy === 1 ? -1 : undefined} className="whitespace-nowrap hover:underline">
                  {p.canonical} <span className="opacity-60">·</span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>

      <HomeHero searchItems={searchItems} counts={counts} />

      <div className="mx-auto flex max-w-[1560px] flex-col gap-4 px-5 pb-5 pt-3">
        {/* Numbers + privacy */}
        <section className="grid gap-2.5 lg:grid-cols-[4fr_3fr]" data-testid="privacy-trust-strip" aria-label="What ReadMyReport covers and how it handles your data">
          <div className="grid grid-cols-2 items-center gap-3 rounded-2xl bg-brand px-4 py-2.5 text-brand-foreground sm:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.l}>
                <strong className="font-serif text-[28px] leading-none">{s.n}</strong>
                <p className="text-[13px] text-brand-foreground/85">{s.l}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {TRUST.map(({ icon: Icon, title, body }) => (
              <Link
                key={title}
                href="/privacy-first"
                data-testid="trust-item"
                className="flex items-center gap-2.5 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink hover:border-brand"
              >
                <Icon className="size-[22px] shrink-0 text-brand" aria-hidden />
                <span className="text-[13px] leading-tight">
                  <strong className="block text-sm">{title}</strong>
                  <span className="text-muted">{body}</span>
                </span>
              </Link>
            ))}
          </div>
          <p className="text-[13px] lg:col-span-2" data-testid="privacy-first-link">
            <Link href="/privacy-first" className="text-brand hover:underline">
              Read our privacy commitment →
            </Link>
            <span className="px-2 text-muted">·</span>
            <Link href="/why-readmyreport" data-testid="why-link" className="text-brand hover:underline">
              Why not just ask a generic AI chatbot? →
            </Link>
            <span className="px-2 text-muted">·</span>
            <span className="text-muted">Works with any lab worldwide. No ads in the app. No test-selling. Zero conflict of interest.</span>
          </p>
        </section>

        {/* More you can do */}
        <section aria-labelledby="home-more" data-testid="home-more">
          <div className="flex items-baseline justify-between gap-2 pb-2.5">
            <h2 id="home-more" className="font-serif text-[28px] font-bold text-ink">More you can do</h2>
            <Link href="/calculators" className="text-[15px] font-bold text-brand hover:underline">All tools →</Link>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {MORE.map((m) => (
              <li key={m.t}>
                <Link href={m.href} className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                  <span className="grid size-[38px] shrink-0 place-items-center rounded-xl bg-brand-wash text-xs font-extrabold text-brand">{m.k}</span>
                  <span className="flex min-w-0 flex-col">
                    <strong className="flex items-center gap-1.5 text-base">
                      {m.t}
                      {m.tag && (
                        <span className={`rounded-full px-1.5 text-[10px] font-bold ${m.tag === "New" ? "bg-brand text-brand-foreground" : "bg-brand-wash text-brand"}`}>{m.tag}</span>
                      )}
                    </strong>
                    <span className="text-[13px] text-muted">{m.b}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Calculators + blood-age try-it */}
        <section aria-labelledby="home-calc" data-testid="home-calculators">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5">
            <h2 id="home-calc" className="font-serif text-[28px] font-bold text-ink">
              Free health calculators <span className="font-sans text-[15px] font-semibold text-muted">· formula shown, no sign-up</span>
            </h2>
            <Link href="/calculators" className="text-[15px] font-bold text-brand hover:underline">All calculators →</Link>
          </div>
          <div className="grid gap-2.5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,2fr)]">
            <BloodAgeMini />
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {calcs.map((c) => (
                <li key={c.slug}>
                  <Link href={`/calculators/${c.slug}`} className="flex h-full flex-col gap-0.5 rounded-2xl border border-hairline bg-surface px-3 py-2.5 text-ink transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md">
                    <span className="font-serif text-[22px] font-bold leading-tight text-brand">{CALC_BADGE[c.slug]?.[0]}</span>
                    <strong className="text-sm leading-snug">{c.short}</strong>
                    <span className="text-xs text-muted">{CALC_BADGE[c.slug]?.[1]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Common questions */}
        <section aria-labelledby="home-questions" data-testid="home-questions">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5">
            <div>
              <h2 id="home-questions" className="font-serif text-[28px] font-bold text-ink">Questions people ask about their reports</h2>
              <p className="text-sm text-muted">{brand.tagline}</p>
            </div>
            <Link href="/parameters" className="text-[15px] font-bold text-brand hover:underline">Browse 180+ test guides →</Link>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {QUESTIONS.map((q) => (
              <li key={q.q}>
                <Link href={q.href} className="flex flex-col gap-0.5 rounded-2xl border border-hairline bg-surface px-3.5 py-2.5 text-ink transition hover:border-brand hover:shadow-md">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-brand">{q.tag}</span>
                  <strong className="text-base leading-snug">{q.q}</strong>
                  <span className="text-[13px] text-muted">{q.b}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <PricingStrip cta="Upload my report — free" />
      </div>

      <ExploreLinks />
    </div>
  );
}
