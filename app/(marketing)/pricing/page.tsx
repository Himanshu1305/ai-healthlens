import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { PricingPlans } from "@/components/PricingPlans";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const title = `${t("metaTitle")} | ${brand.name}`;
  const description = t("metaDescription", { brand: brand.name });
  return {
    title,
    description,
    alternates: { canonical: `${base}/pricing` },
    openGraph: {
      title,
      description,
      url: `${base}/pricing`,
      images: [`${base}/og-default.png`],
    },
  };
}

/**
 * The pricing page is STATIC and country-independent (both currencies live in
 * the DOM via PricingPlans). The visitor's currency + the live seat count are
 * resolved client-side from /api/pricing-context (Phase 6.0 caching decision),
 * so one visitor's country never sets the currency for everyone.
 */
export default async function PricingPage() {
  const t = await getTranslations("pricing");

  // RANGES C11 — the feature comparison table now lives ONLY on /compare (the
  // single source of truth for what each tier includes). This page owns price +
  // FAQ, and links to /compare. RANGES C12 — the "is safety free?" FAQ is removed:
  // safety is never a tier decision, and raising the question implies it could be.
  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
  ];
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-xl text-lg text-muted">{t("subtitle")}</p>

      <div className="mt-10">
        <PricingPlans />
      </div>

      {/* RANGES C11/C13 — no feature table here; /compare owns the full,
          always-current feature comparison, and we keep adding to both plans. */}
      <section className="mt-14 rounded-xl border border-brand/30 bg-brand/5 p-6" data-testid="compare-pointer">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("compareTitle")}</h2>
        <p className="mt-3 text-ink">{t("growthNote")}</p>
        <p className="mt-4 text-sm">
          <Link href="/compare" className="font-medium text-brand hover:underline" data-testid="compare-page-link">
            {t("fullComparisonLink")} →
          </Link>
        </p>
      </section>

      <section className="mt-14">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-10 text-sm text-muted">{t("safetyNote")}</p>
      <MedicalDisclaimer className="mt-6 max-w-2xl" />
    </div>
  );
}
