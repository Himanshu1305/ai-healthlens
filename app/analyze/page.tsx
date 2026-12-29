import type { Metadata } from "next";
import Link from "next/link";
import { Upload, ScanLine, ClipboardList } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/analyze";

export async function generateMetadata(): Promise<Metadata> {
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `Analyse Your Lab Report Online, Free | ${brand.name}`,
    description:
      "Analyse your blood or urine test report online, free. Upload a report and get a clear, plain-language explanation of every value, plus questions for your doctor.",
    alternates: { canonical: url },
    openGraph: {
      title: `Analyse Your Lab Report Online, Free | ${brand.name}`,
      description:
        "Analyse your blood or urine test report online, free. Upload a report and get a clear, plain-language explanation of every value, plus questions for your doctor.",
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
    twitter: {
      title: `Analyse Your Lab Report Online, Free | ${brand.name}`,
      description:
        "Analyse your blood or urine test report online, free. Upload a report and get a clear, plain-language explanation of every value, plus questions for your doctor.",
    },
  };
}

export default async function AnalyzePage() {
  const t = await getTranslations("analyze");
  const base = baseUrl();
  const url = `${base}${PATH}`;

  const steps = [
    { icon: Upload, title: t("step1Title"), body: t("step1Body") },
    { icon: ScanLine, title: t("step2Title"), body: t("step2Body") },
    { icon: ClipboardList, title: t("step3Title"), body: t("step3Body") },
  ];
  const faqs = [
    { q: t("faq1Q"), a: t("faq1A") },
    { q: t("faq2Q"), a: t("faq2A") },
    { q: t("faq3Q"), a: t("faq3A") },
    { q: t("faq4Q"), a: t("faq4A") },
  ];

  const jsonLd = jsonLdString(
    faqPage(faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: "Analyse a report", url },
    ]),
  );

  return (
    <ReadingLayout className="py-12 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
        {t("h1")}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="analyze-lede">
        {t("lede")}
      </p>

      <div className="mt-6">
        <Link
          href="/upload"
          data-testid="analyze-cta"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </div>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("whatTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{t("whatBody")}</p>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("stepsTitle")}</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="rounded-lg border border-hairline bg-surface p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-12 rounded-xl border border-hairline bg-surface p-5 sm:p-6">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("privacyTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{t("privacyBody")}</p>
        <p className="mt-3 text-sm">
          <Link href="/privacy-first" className="text-brand hover:underline" data-testid="analyze-privacy-link">
            {t("privacyLink")}
          </Link>
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-6 space-y-6">
          {faqs.map(({ q, a }) => (
            <div key={q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{q}</dt>
              <dd className="mt-2 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="mt-10">
        <Link
          href="/upload"
          className="inline-flex items-center justify-center rounded-md bg-brand px-6 py-3 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </div>

      <MedicalDisclaimer className="mt-10 max-w-2xl" />
    </ReadingLayout>
  );
}
