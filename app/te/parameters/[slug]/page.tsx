import { langParamTitle, langParamDescription } from "@/lib/seo/ctr-titles";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { langParamRedirect } from "@/lib/i18n/slug-redirects";
import { brand } from "@/lib/brand";
import { isPublished } from "@/lib/publish";
import { LangParameterView } from "@/components/LangParameterView";
import { hreflangFor } from "@/lib/i18n/hreflang";
import { robotsFor } from "@/lib/parameters/review-pending";
import { getParameterPage } from "@/content/parameters/data";
import { langPagesAll, getLangPage, langLabels, langConfig } from "@/content/i18n/data";

// te parameter pages (CONTENT_NIGHT Task 2 — native, STAGING until reviewer sign-off).
const LANG = "te";

export function generateStaticParams() {
  return langPagesAll(LANG).map((p) => ({ slug: p.slug }));
}
function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getLangPage(LANG, slug);
  if (!p) return {};
  const base = baseUrl();
  const url = `${base}/${LANG}/parameters/${p.slug}`;
  const enUrl = `${base}/parameters/${p.enSlug}`;
  return {
    title: `${langParamTitle("te", p.testName, p.h1)} | ${brand.name}`,
    description: langParamDescription("te", p.testName, p.metaDescription),
    robots: robotsFor(getParameterPage(p.enSlug)),
    alternates: { canonical: url, languages: { ...hreflangFor(p.enSlug, base), [LANG]: url, en: enUrl, "x-default": `${base}/parameters/${p.enSlug}/languages` } },
    openGraph: { title: langParamTitle("te", p.testName, p.h1), description: langParamDescription("te", p.testName, p.metaDescription), url, images: [`${base}/og-default.png`] },
  };
}
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getLangPage(LANG, slug);
  if (!p || !isPublished(p)) {
    const to = langParamRedirect(LANG, slug);
    if (to) permanentRedirect(to);
    notFound();
  }
  return <LangParameterView page={p} labels={langLabels(LANG)!} config={langConfig(LANG)!} baseUrl={baseUrl()} />;
}
