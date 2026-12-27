import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MechanicsArticle } from "@/components/MechanicsArticle";
import { REPORT_FORMATS, getFormatGuide } from "@/content/learn/report-formats";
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

const FORMATS_PATH = "/learn/reading-your-report/formats";

// No `dynamicParams = false` (OpenNext edge 404s prerendered dynamic segments).
// Unknown slugs render on-demand and hit notFound() below.
export function generateStaticParams() {
  return REPORT_FORMATS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const f = getFormatGuide(slug);
  if (!f) return {};
  const url = `${baseUrl()}${FORMATS_PATH}/${f.slug}`;
  return {
    title: `${f.title} | ${brand.name}`,
    description: f.metaDescription,
    keywords: [f.primaryKeyword, ...f.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: f.title,
      description: f.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default async function FormatGuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const f = getFormatGuide(slug);
  if (!f) notFound();

  const t = await getTranslations("mechanics");
  const base = baseUrl();
  const url = `${base}${FORMATS_PATH}/${f.slug}`;

  const jsonLd = jsonLdString(
    articleLd({ headline: f.h1, description: f.metaDescription, url, dateModified: f.lastReviewed }),
    faqPage(f.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbLearn"), url: `${base}/learn` },
      { name: t("pillarShort"), url: `${base}/learn/reading-your-report` },
      { name: t("formatsTitle"), url: `${base}${FORMATS_PATH}` },
      { name: f.h1, url },
    ]),
  );

  return (
    <ReadingLayout className="py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="mb-4 text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/learn/reading-your-report" className="hover:text-ink">{t("pillarShort")}</Link>
        <span className="px-1.5">/</span>
        <Link href={FORMATS_PATH} className="hover:text-ink">{t("formatsTitle")}</Link>
      </nav>

      {/* Non-affiliation disclaimer — visible, never behind an accordion. */}
      <p
        className="mb-6 rounded-lg border border-status-warn/30 bg-status-warn/5 p-4 text-sm text-ink"
        data-testid="format-disclaimer"
      >
        {t("formatDisclaimer")}
      </p>

      <MechanicsArticle page={f} />

      <p className="mt-8 text-sm">
        <Link href={FORMATS_PATH} className="text-brand hover:underline">
          ← {t("backToFormats")}
        </Link>
      </p>
    </ReadingLayout>
  );
}
