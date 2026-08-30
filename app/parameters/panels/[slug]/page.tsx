import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { shouldShowDraftBanner } from "@/lib/publish";
import { QuestionGroups } from "@/components/QuestionGroups";
import { PANELS, getPanelPillar } from "@/content/parameters/data";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return PANELS.map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pillar = getPanelPillar(slug);
  if (!pillar) return {};
  const url = `${baseUrl()}/parameters/panels/${pillar.def.slug}`;
  return {
    title: `${pillar.def.name} — ${pillar.def.layTitle} | ${brand.name}`,
    description: pillar.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title: pillar.def.name,
      description: pillar.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default async function PanelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pillar = getPanelPillar(slug);
  if (!pillar) notFound();

  const t = await getTranslations("panels");
  const base = baseUrl();
  const { def } = pillar;
  const url = `${base}/parameters/panels/${def.slug}`;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: def.name,
      description: pillar.metaDescription,
      url,
      aboutName: def.name,
      aboutType: "MedicalTestPanel",
      lastReviewed: pillar.lastReviewed,
    }),
    faqPage(pillar.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbParameters"), url: `${base}/parameters` },
      { name: def.name, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/parameters" className="hover:text-ink">{t("breadcrumbParameters")}</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {def.layTitle}
      </h1>

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {def.blurb}
      </p>

      {shouldShowDraftBanner(pillar.reviewed) && <DraftBanner label={t("draftBanner")} />}
      <p className="mt-2 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: pillar.lastReviewed })}
      </p>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("whatMeasures", { name: def.name })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{def.whatItMeasures}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("whyOrdered", { name: def.name })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{def.whyOrdered}</p>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("testsTitle")}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("sourcesNote")}</p>
        {pillar.sourceBodies.length > 0 && (
          <p className="mt-1 text-xs text-muted" data-testid="panel-citations">
            Sources: {pillar.sourceBodies.map((b) => `[${b}]`).join(" ")}
          </p>
        )}
        <ul className="mt-3 grid gap-2 sm:grid-cols-2" data-testid="panel-members">
          {pillar.members.map((m) => (
            <li key={m.slug}>
              <Link
                href={`/parameters/${m.slug}`}
                className="flex flex-col rounded-lg border border-hairline bg-surface p-3 hover:border-brand/50"
              >
                <span className="font-medium text-ink">{m.canonical}</span>
                <span className="text-xs text-muted">{m.whatItIs}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8">
        <QuestionGroups
          groups={pillar.questionGroups}
          title={t("questionsTitle")}
          testId="doctor-questions"
        />
      </div>

      <section className="mt-8" data-testid="faq-block">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-3 space-y-4">
          {pillar.faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
              <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Day 8: report-analyzer intent for the panel (natural phrasing + CTA). */}
      <section
        data-testid="panel-analyze"
        className="mt-8 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">
          {t("analyzeTitle", { name: def.name })}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("analyzeBody", { name: def.name })}</p>
        <Link
          href="/upload"
          data-testid="panel-analyze-cta"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("analyzeCta")}
        </Link>
      </section>

      <section
        data-testid="parameter-cta"
        className="mt-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">
          {t("ctaTitle", { name: def.name })}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("ctaBody", { name: def.name })}</p>
        <Link
          href="/upload"
          className="mt-4 inline-flex rounded-md bg-brand px-5 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("ctaButton")}
        </Link>
      </section>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
