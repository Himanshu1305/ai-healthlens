import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { withGuideYear } from "@/lib/seo/year";
import { MechanicsArticle } from "@/components/MechanicsArticle";
import { DummyReport } from "@/components/DummyReport";
import {
  REPORT_MECHANICS_PILLAR,
  REPORT_MECHANICS_PAGES,
} from "@/content/learn/report-mechanics";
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

const PATH = "/learn/reading-your-report";

export function generateMetadata(): Metadata {
  const p = REPORT_MECHANICS_PILLAR;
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

export default async function ReportMechanicsPillar() {
  const t = await getTranslations("mechanics");
  const base = baseUrl();
  const url = `${base}${PATH}`;
  const p = REPORT_MECHANICS_PILLAR;

  const jsonLd = jsonLdString(
    articleLd({ headline: p.h1, description: p.metaDescription, url, dateModified: p.lastReviewed }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbLearn"), url: `${base}/learn` },
      { name: p.h1, url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/learn" className="hover:text-ink">{t("breadcrumbLearn")}</Link>
      </nav>

      <MechanicsArticle page={p}>
        {/* Annotated synthetic report (Phase 4.2). */}
        <div className="mb-8">
          <DummyReport />
        </div>

        {/* The cluster: links to every sub-page (keeps them reachable in 2 clicks). */}
        <nav className="mb-8 rounded-xl border border-hairline bg-surface p-5" aria-label={t("clusterTitle")}>
          <h2 className="mb-3 font-serif text-lg font-semibold text-ink">{t("clusterTitle")}</h2>
          <ul className="space-y-2 text-sm" data-testid="mechanics-cluster">
            {REPORT_MECHANICS_PAGES.map((sub) => (
              <li key={sub.slug}>
                <Link
                  href={`${PATH}/${sub.slug}`}
                  className="text-brand hover:underline"
                >
                  {sub.h1}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href={`${PATH}/formats`}
                className="font-medium text-brand hover:underline"
                data-testid="pillar-formats-link"
              >
                {t("formatsLinkFromPillar")}
              </Link>
            </li>
          </ul>
        </nav>
      </MechanicsArticle>
    </ReadingLayout>
  );
}
