import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MechanicsArticle } from "@/components/MechanicsArticle";
import {
  REPORT_MECHANICS_PAGES,
  getMechanicsPage,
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

// No `dynamicParams = false` (OpenNext edge 404s prerendered dynamic segments).
// Unknown slugs render on-demand and hit notFound() below.
export function generateStaticParams() {
  return REPORT_MECHANICS_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getMechanicsPage(slug);
  if (!p || p.isPillar) return {};
  const url = `${baseUrl()}/learn/reading-your-report/${p.slug}`;
  return {
    title: `${p.title} | ${brand.name}`,
    description: p.metaDescription,
    keywords: [p.primaryKeyword, ...p.secondaryKeywords],
    alternates: { canonical: url },
    openGraph: {
      title: p.title,
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default async function MechanicsSubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getMechanicsPage(slug);
  if (!p || p.isPillar) notFound();

  const t = await getTranslations("mechanics");
  const base = baseUrl();
  const pillarUrl = `${base}/learn/reading-your-report`;
  const url = `${pillarUrl}/${p.slug}`;

  const jsonLd = jsonLdString(
    articleLd({ headline: p.h1, description: p.metaDescription, url, dateModified: p.lastReviewed }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbLearn"), url: `${base}/learn` },
      { name: t("pillarShort"), url: pillarUrl },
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
        <span className="px-1.5">/</span>
        <Link href="/learn/reading-your-report" className="hover:text-ink">{t("pillarShort")}</Link>
      </nav>

      <MechanicsArticle page={p} />

      <p className="mt-8 text-sm">
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">
          ← {t("backToPillar")}
        </Link>
      </p>
    </ReadingLayout>
  );
}
