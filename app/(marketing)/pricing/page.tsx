import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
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

  // Free-vs-Pro comparison rows following the Phase 3 gating line. `always`
  // marks data/safety that is free on every plan and never gated.
  const rows: { label: string; free: string; pro: string }[] = [
    { label: t("rowLimit"), free: t("valueFree2"), pro: t("valueUnlimited") },
    { label: t("rowReports"), free: t("always"), pro: t("always") },
    { label: t("rowComparison"), free: t("always"), pro: t("always") },
    { label: t("rowCritical"), free: t("always"), pro: t("always") },
    { label: t("rowTrend"), free: t("no"), pro: t("yes") },
    { label: t("rowQuestions"), free: t("no"), pro: t("yes") },
    { label: t("rowPdf"), free: t("no"), pro: t("yes") },
    { label: t("rowAssistant"), free: t("no"), pro: t("yes") },
    { label: t("rowFamily"), free: t("no"), pro: t("yes") },
    { label: t("rowReminders"), free: t("no"), pro: t("yes") },
  ];

  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("safetyTitle"), a: t("safetyBody") },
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

      {/* Free-vs-Pro comparison — a real table for SEO + clarity. */}
      <section className="mt-16">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          {t("compareTitle")}
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-hairline text-left">
                <th className="py-3 pr-4 font-medium text-ink">{t("compareFeature")}</th>
                <th className="px-4 py-3 font-medium text-ink">{t("compareFree")}</th>
                <th className="px-4 py-3 font-medium text-ink">{t("comparePro")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-hairline align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-ink">
                    {r.label}
                  </th>
                  <td className="px-4 py-3 text-muted">{r.free}</td>
                  <td className="px-4 py-3 text-ink">{r.pro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm">
          <Link href="/compare" className="text-brand hover:underline" data-testid="compare-page-link">
            {t("fullComparisonLink")} →
          </Link>
        </p>
      </section>

      {/* Safety differentiator — plainly stated, and true. */}
      <section className="mt-14 rounded-xl border border-brand/30 bg-brand/5 p-6">
        <h2 className="flex items-start gap-2 font-serif text-2xl font-semibold text-ink">
          <Check className="mt-1 size-6 shrink-0 text-brand" aria-hidden />
          {t("safetyTitle")}
        </h2>
        <p className="mt-3 text-ink">{t("safetyBody")}</p>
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
