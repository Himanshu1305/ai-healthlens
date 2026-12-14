import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Ban, Scale, Check, X } from "lucide-react";
import { brand } from "@/lib/brand";
import { jsonLdString } from "@/lib/seo/jsonld";
import { PricingPlans } from "@/components/PricingPlans";
import { HomeHero } from "@/components/home/HomeHero";
import { ExploreLinks } from "@/components/home/ExploreLinks";
import { StatsBar } from "@/components/home/StatsBar";
import { SituationTiles } from "@/components/home/SituationTiles";
import { Reveal } from "@/components/home/Reveal";
import { GuidesAndToolsLinks } from "@/components/GuidesAndToolsLinks";

/**
 * app/(marketing)/page.tsx — the redesigned homepage (HOMEPAGE_REDESIGN). Server
 * component at the top level (SEO metadata + MedicalOrganization JSON-LD) with
 * client islands for the animated sections (HomeHero, StatsBar, SituationTiles,
 * and Reveal wrappers — all vanilla IntersectionObserver, no animation library).
 * Pricing reuses <PricingPlans /> so the existing currencyForCountry() logic shows
 * INR for India / USD elsewhere, with the real plans and prices (no hardcoding).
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

// Session 2 Task 4 — MedicalOrganization schema (a YMYL authority signal). Kept
// from the previous homepage; invisible structured data, unrelated to the visible
// redesign.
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
  });
}

const TRUST = [
  {
    icon: Lock,
    title: "File deleted within seconds of being read",
    body: "Only extracted values are stored — never your original report.",
  },
  {
    icon: Ban,
    title: "Never used to train AI",
    body: "We use Google's paid API, which contractually prohibits Google from training on your data. Not sold to insurers or advertisers.",
  },
  {
    icon: Scale,
    title: "Built around DPDP & GDPR rights",
    body: "Designed to align with India's Digital Personal Data Protection Act 2023. For EU users, we support GDPR data rights on request — contact hello@readmyreport.com. Delete everything, anytime.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "Finally understood my HbA1c before my appointment. My doctor was impressed I came prepared with the right questions.",
    initials: "PR",
    name: "Priya R.",
    role: "Mumbai · Managing diabetes",
  },
  {
    quote:
      "Used it for my father's reports in Hindi. He could read and understand his own results for the first time. Emotional moment.",
    initials: "AK",
    name: "Arjun K.",
    role: "Delhi · Helping a parent",
  },
  {
    quote:
      "As someone living abroad with an Indian doctor, this bridged the gap perfectly. My lab report finally made sense.",
    initials: "SM",
    name: "Sunita M.",
    role: "London · NRI patient",
  },
];

// English first (active), then the 9 translated languages → each language's
// parameter index. Native names only (no flags).
const LANGUAGES: { label: string; href: string; active?: boolean }[] = [
  { label: "English", href: "/parameters", active: true },
  { label: "हिंदी", href: "/hi/parameters" },
  { label: "తెలుగు", href: "/te/parameters" },
  { label: "ಕನ್ನಡ", href: "/kn/parameters" },
  { label: "മലയാളം", href: "/ml/parameters" },
  { label: "தமிழ்", href: "/ta/parameters" },
  { label: "বাংলা", href: "/bn/parameters" },
  { label: "العربية", href: "/ar/parameters" },
  { label: "Español", href: "/es/parameters" },
  { label: "Português", href: "/pt/parameters" },
];

const COMPARE_US = [
  "Works with any lab worldwide — not just a handful",
  "10 languages, written by native speakers",
  "180+ parameters with full plain-language explanations",
  "80+ cross-parameter patterns — sees the full picture",
  "Doctor-ready PDF with appointment guide built in",
  "Tracks trends across multiple reports over time",
  "No ads in the app. No test-selling. Zero conflict of interest.",
];

const COMPARE_THEM = [
  "Global reference ranges — not calibrated for your lab",
  "No guarantee it read your PDF correctly",
  "Your data may train the AI model",
  "No cross-parameter context or patterns",
  "No appointment preparation or doctor questions",
  "No trend tracking across reports",
  "No deletion, no compliance, no control",
];

export default function LandingPage() {
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: medicalOrganizationJsonLd() }} />

      {/* 1 — Hero + data flow */}
      <HomeHero />

      {/* 2 — Trust strip */}
      <section className="w-full bg-paper border-b border-hairline" data-testid="privacy-trust-strip">
      <div className="px-6 py-12 sm:py-8">
        <div className="grid gap-4 sm:grid-cols-3">
          {TRUST.map(({ icon: Icon, title, body }, i) => (
            <Reveal key={title} delayMs={i * 100} testId="trust-item" className="rounded-xl border border-hairline bg-surface p-5">
              <Icon className="size-6 text-brand" aria-hidden />
              <h3 className="mt-3 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-sm" data-testid="privacy-first-link">
          <Link href="/privacy-first" className="text-brand hover:underline">
            Read our privacy commitment →
          </Link>
        </p>
      </div>
      </section>

      {/* 3 — Stats bar (count-up) */}
      <StatsBar />

      {/* 4 — Situation tiles */}
      <section className="w-full bg-surface border-b border-hairline" data-testid="situation-section">
      <div className="px-6 py-16 sm:py-8">
        <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl">What brings you here?</h2>
        <p className="mt-2 max-w-xl text-muted">
          Pick what fits — it just frames how we open your explanation. Never saved, never sent.
        </p>
        <div className="mt-8">
          <SituationTiles />
        </div>
      </div>
      </section>

      {/* 5 — Testimonials */}
      <section className="w-full bg-paper border-b border-hairline">
      <div className="px-6 py-16 sm:py-8">
        <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl">People understand their results</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <Reveal
              key={t.name}
              delayMs={i * 200}
              testId="testimonial"
              className="flex flex-col rounded-xl border border-hairline bg-surface p-6"
            >
              <p className="flex-1 text-ink">&ldquo;{t.quote}&rdquo;</p>
              <div className="mt-5 flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground">
                  {t.initials}
                </span>
                <span className="text-sm">
                  <span className="block font-semibold text-ink">{t.name}</span>
                  <span className="block text-muted">{t.role}</span>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
      </section>

      {/* 6 — Languages strip */}
      <section className="w-full bg-surface border-b border-hairline" data-testid="languages-strip">
      <div className="px-6 py-12 sm:py-8">
        <div className="flex flex-col gap-4 rounded-xl border border-hairline bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-semibold text-ink">Read in your language</p>
          <ul className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  data-testid="language-pill"
                  data-active={l.active ? "true" : undefined}
                  lang={l.href === "/parameters" ? "en" : l.href.slice(1, 3)}
                  className={
                    l.active
                      ? "inline-flex rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-brand-foreground"
                      : "inline-flex rounded-md border border-hairline px-3 py-1.5 text-sm font-medium text-ink hover:border-brand/40"
                  }
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <GuidesAndToolsLinks className="mt-6" />
      </div>
      </section>

      {/* 7 — Comparison table */}
      <section className="w-full bg-paper border-b border-hairline">
      <div className="px-6 py-16 sm:py-8">
        <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl">
          Why not just ask a generic AI chatbot?
        </h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <Reveal testId="comparison-us" className="rounded-xl border border-brand/40 bg-surface p-6">
            <h3 className="font-serif text-xl font-bold text-ink">{brand.name}</h3>
            <ul className="mt-4 space-y-3">
              {COMPARE_US.map((row) => (
                <li key={row} data-testid="cmp-us-row" className="flex gap-3 text-sm text-ink">
                  <Check className="size-5 shrink-0 text-brand" aria-hidden />
                  <span>{row}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal testId="comparison-them" className="rounded-xl border border-hairline bg-paper p-6">
            <h3 className="font-serif text-xl font-bold text-muted">Generic AI tools</h3>
            <ul className="mt-4 space-y-3">
              {COMPARE_THEM.map((row) => (
                <li key={row} data-testid="cmp-them-row" className="flex gap-3 text-sm text-muted">
                  <X className="size-5 shrink-0 text-muted" aria-hidden />
                  <span>{row}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
        <p className="mt-6 text-sm">
          <Link href="/why-readmyreport" data-testid="why-link" className="font-medium text-brand hover:underline">
            Why ReadMyReport is safer than a generic chatbot →
          </Link>
        </p>
      </div>
      </section>

      {/* 8 — Pricing teaser (reuses the real currency-aware PricingPlans) */}
      {/* Crawl hub: links every content hub + the most-searched tests. */}
      <ExploreLinks />

      <section className="w-full bg-surface border-b border-hairline" data-testid="pricing-teaser">
      <div className="px-6 py-16 sm:py-8">
        <h2 className="font-serif text-2xl font-bold text-ink sm:text-3xl">Simple, honest pricing</h2>
        <p className="mt-2 max-w-xl text-muted">Start free. Upgrade only when it helps.</p>
        <div className="mt-8">
          <PricingPlans />
        </div>
      </div>
      </section>

      {/* 9 — Bottom CTA */}
      <section className="bg-brand text-brand-foreground" data-testid="bottom-cta">
        <div className="px-6 py-16 text-center sm:py-8">
          {/* The finalised brand tagline (verbatim, from lib/brand — never hardcoded). */}
          <p data-testid="hero-tagline" className="text-sm font-medium uppercase tracking-wide text-brand-foreground/80">
            {brand.tagline}
          </p>
          <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">Start with one report — free</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-foreground/90">
            No sign-up needed. Upload a PDF or photo and get your first explanation in under a minute.
          </p>
          <Link
            href="/upload"
            data-testid="bottom-cta-button"
            className="mt-8 inline-flex items-center justify-center rounded-md bg-white px-6 py-3 text-base font-medium text-brand hover:opacity-95"
          >
            Analyse a report — free →
          </Link>
          <p className="mt-6 text-sm text-brand-foreground/80">
            Informational only · Not medical advice · Always confirm decisions with your doctor
          </p>
        </div>
      </section>
    </div>
  );
}
