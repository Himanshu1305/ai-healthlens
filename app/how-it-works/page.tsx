import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { ReadingLayout } from "@/components/ReadingLayout";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("howItWorks");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  return {
    title: `${t("metaTitle")} | ${brand.name}`,
    description: t("metaDescription", { brand: brand.name }),
    alternates: { canonical: `${base}/how-it-works` },
    openGraph: {
      title: `${t("metaTitle")} | ${brand.name}`,
      description: t("metaDescription", { brand: brand.name }),
      url: `${base}/how-it-works`,
      images: [`${base}/og-default.png`],
    },
  };
}

export default async function HowItWorksPage() {
  const t = await getTranslations("howItWorks");

  const steps = [
    t("step1"), t("step2"), t("step3"), t("step4"),
    t("step5"), t("step6"), t("step7"), t("step8"),
  ];
  const faqs = [
    { q: t("faq1Q"), a: t("faq1A", { brand: brand.name }) },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
    { q: t("faq5Q"), a: t("faq5A") },
    { q: t("faq6Q"), a: t("faq6A") },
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
    <ReadingLayout className="py-12">
      <BreadcrumbJsonLd trail={[["How it works", "/how-it-works"]]} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("title", { brand: brand.name })}
      </h1>
      <p className="mt-3 text-lg text-muted">{t("intro")}</p>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          {t("doesTitle", { brand: brand.name })}
        </h2>
        <p className="mt-3 text-muted">{t("doesP1")}</p>
        <p className="mt-2 text-muted">{t("doesP2")}</p>
        <p className="mt-2 text-muted">{t("doesP3")}</p>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("dontTitle")}</h2>
        <ul className="mt-3 space-y-1 text-muted">
          <li>{t("dont1")}</li>
          <li>{t("dont2")}</li>
          <li>{t("dont3")}</li>
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("dataTitle")}</h2>
        <ul className="mt-3 space-y-2">
          {[t("data1"), t("data2"), t("data3")].map((d) => (
            <li key={d} className="flex items-start gap-2 text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
              <span>{d}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          <Link href="/security" className="text-brand hover:underline">
            {t("dataLink")}
          </Link>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("processTitle")}</h2>
        <ol className="mt-4 space-y-3">
          {steps.map((s, i) => (
            <li key={s} className="flex items-start gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-medium text-brand tabular-nums">
                {i + 1}
              </span>
              <span className="text-ink">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("forTitle")}</h2>
        <ul className="mt-3 space-y-1 text-muted">
          {[t("for1"), t("for2"), t("for3")].map((f) => (
            <li key={f} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-status-good" aria-hidden />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("notForTitle")}</h2>
        <p className="mt-3 rounded-lg border border-status-warn/30 bg-status-warn/5 p-4 text-ink">
          {t("notForBody")}
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-4 space-y-6">
          {faqs.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10 rounded-xl border border-hairline bg-surface p-6 text-center">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("ctaTitle")}</h2>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </ReadingLayout>
  );
}
