import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { withGuideYear } from "@/lib/seo/year";
import { MechanicsArticle } from "@/components/MechanicsArticle";
import { REPORT_FORMATS, REPORT_FORMATS_PILLAR } from "@/content/learn/report-formats";
import {
  article as articleLd,
  faqPage,
  breadcrumbList,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { ReadingLayout } from "@/components/ReadingLayout";

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

const PATH = "/learn/reading-your-report/formats";

export async function generateMetadata(): Promise<Metadata> {
  const p = REPORT_FORMATS_PILLAR;
  const url = `${baseUrl()}${PATH}`;
  return {
    title: `${withGuideYear(p.title)} | ${brand.name}`,
    description: p.metaDescription,
    keywords: [p.primaryKeyword, ...p.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: withGuideYear(p.title),
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default async function FormatsIndex() {
  const t = await getTranslations("mechanics");
  const base = baseUrl();
  const url = `${base}${PATH}`;
  const p = REPORT_FORMATS_PILLAR;

  const jsonLd = jsonLdString(
    articleLd({ headline: p.h1, description: p.metaDescription, url, dateModified: p.lastReviewed }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbLearn"), url: `${base}/learn` },
      { name: t("pillarShort"), url: `${base}/learn/reading-your-report` },
      { name: t("formatsTitle"), url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/learn" className="hover:text-ink">{t("breadcrumbLearn")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/learn/reading-your-report" className="hover:text-ink">{t("pillarShort")}</Link>
      </nav>

      <MechanicsArticle page={p}>
        {/* Non-affiliation disclaimer — visible, never behind an accordion. */}
        <p
          className="mb-8 rounded-lg border border-status-warn/30 bg-status-warn/5 p-4 text-sm text-ink"
          data-testid="format-disclaimer"
        >
          {t("formatDisclaimer")}
        </p>

        {/* The cluster: a brief description of each of the four format guides,
            with a link to each (the pillar's navigation function). */}
        <h2 className="mb-3 font-serif text-xl font-semibold text-ink">{t("formatsListTitle")}</h2>
        <ul className="mb-8 space-y-2" data-testid="formats-list">
          {REPORT_FORMATS.map((f) => (
            <li key={f.slug}>
              <Link
                href={`${PATH}/${f.slug}`}
                className="block rounded-lg border border-hairline bg-surface p-4 hover:border-brand/50"
              >
                <span className="font-medium text-ink">{f.h1}</span>
                <span className="mt-1 block text-sm text-muted">{f.metaDescription}</span>
              </Link>
            </li>
          ))}
        </ul>
      </MechanicsArticle>

      <p className="mt-8 text-sm">
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">
          ← {t("backToPillar")}
        </Link>
      </p>
    </ReadingLayout>
  );
}
