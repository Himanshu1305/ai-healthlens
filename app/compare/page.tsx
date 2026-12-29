import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import {
  buildCompareRows,
  COMPARE_FAQS,
  COMPARE_PAGE,
} from "@/content/compare/data";
import {
  faqPage,
  breadcrumbList,
  article as articleLd,
  jsonLdString,
} from "@/lib/seo/jsonld";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata(): Promise<Metadata> {
  const base = baseUrl();
  return {
    title: `${COMPARE_PAGE.title}`,
    description: COMPARE_PAGE.metaDescription,
    alternates: { canonical: `${base}/compare` },
    openGraph: {
      title: COMPARE_PAGE.title,
      description: COMPARE_PAGE.metaDescription,
      url: `${base}/compare`,
      images: [`${base}/og-default.png`],
    },
    twitter: {
      title: COMPARE_PAGE.title,
      description: COMPARE_PAGE.metaDescription,
    },
  };
}

/**
 * The comparison page. The gated rows are DERIVED from lib/entitlements.ts, so the
 * table can never claim a feature the model does not grant. NAV N5: this page owns
 * FEATURES only — it carries no price cards; a single "See pricing →" link sends a
 * ready buyer to /pricing (which owns price + FAQ).
 */
export default function ComparePage() {
  const base = baseUrl();
  const url = `${base}/compare`;
  const rows = buildCompareRows();

  const jsonLd = jsonLdString(
    articleLd({
      headline: COMPARE_PAGE.h1,
      description: COMPARE_PAGE.metaDescription,
      url,
      datePublished: COMPARE_PAGE.lastReviewed,
    }),
    faqPage(COMPARE_FAQS),
    breadcrumbList([
      { name: "Home", url: `${base}/` },
      { name: "Compare plans", url },
    ]),
  );

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">Compare plans</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {COMPARE_PAGE.h1}
      </h1>

      <p className="mt-4 max-w-[72ch] text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {COMPARE_PAGE.intro}
      </p>

      <p className="mt-2 text-sm text-muted" data-testid="last-reviewed">
        Last reviewed: {COMPARE_PAGE.lastReviewed}
      </p>

      {/* N5 — /compare owns FEATURES, never prices: no pricing cards here. A single
          clear link sends anyone ready to pay to /pricing (the price + FAQ page). */}
      <p className="mt-8">
        <Link
          href="/pricing"
          data-testid="see-pricing-link"
          className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          See pricing →
        </Link>
      </p>

      <div className="grid items-start gap-x-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      {/* The real comparison table (AI engines extract <table>; a grid fake is
          invisible to them). Header cells + a row header per feature. This section
          is self-contained static HTML with NO JavaScript dependency, so it renders
          correctly when an email deep-links to /compare#compare-plans (Phase 3.4). */}
      <section id="compare-plans" className="mt-14 scroll-mt-20" data-testid="compare-section">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          What is in each plan?
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="compare-table">
            <thead>
              <tr className="border-b border-hairline text-left">
                <th className="py-3 pr-4 font-medium text-ink">Feature</th>
                <th className="px-4 py-3 font-medium text-ink">Free</th>
                <th className="px-4 py-3 font-medium text-ink">Pro</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-hairline align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-ink">
                    {r.label}
                  </th>
                  <td className="px-4 py-3 text-muted" data-testid={`free-${r.label}`}>
                    {r.free}
                  </td>
                  <td className="px-4 py-3 text-ink" data-testid={`pro-${r.label}`}>
                    {r.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div>
      {/* The principle, plainly. */}
      <section className="mt-14 rounded-xl border border-brand/30 bg-brand/5 p-6" data-testid="compare-principle">
        <h2 className="flex items-start gap-2 font-serif text-2xl font-semibold text-ink">
          <Check className="mt-1 size-6 shrink-0 text-brand" aria-hidden />
          Your data is always yours
        </h2>
        <p className="mt-3 text-ink">
          Every value, unit, range and flag is free on every plan, and safety
          information is never behind a paywall. The interpretation and the tools
          are the product — that is what a paid plan adds.
        </p>
      </section>

      {/* FAQ */}
      <section className="mt-14" data-testid="faq-block">
        <h2 className="font-serif text-2xl font-semibold text-ink">Common questions</h2>
        <dl className="mt-6 space-y-6">
          {COMPARE_FAQS.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      </div>
      </div>

      <nav
        className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm"
        data-testid="compare-links"
        aria-label="Related"
      >
        <Link href="/privacy-first" className="text-brand hover:underline">Privacy</Link>
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        <Link href="/how-it-works" className="text-brand hover:underline">How it works</Link>
        <Link href="/best-ai-medical-report-readers" className="text-brand hover:underline">Best AI report readers</Link>
      </nav>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
