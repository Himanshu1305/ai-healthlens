import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { ES_PATTERN_PAGES, getESPatternPage } from "@/content/es/patterns";
import { getPatternPage } from "@/content/patterns/data";
import { langPagesAll } from "@/content/i18n/data";
import { LangPatternView, type LangPatternLabels } from "@/components/LangPatternView";
import { medicalWebPage, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

const LANG = "es";
const LABELS: LangPatternLabels = {
  breadcrumb: 'Patrones', whyTogether: 'Por qué el médico los lee juntos', commonCauses: 'Causas comunes de este patrón',
  whatDoctorsLookAt: 'Lo que el médico revisa', cannotDetermine: 'Lo que este patrón no puede determinar', faq: 'Preguntas frecuentes',
  englishLink: 'Leer esto en inglés →',
};

export function generateStaticParams() {
  return ES_PATTERN_PAGES.map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

/** Link a parameter to its es page when one exists, else the English page. */
function paramHref(enSlug: string): string {
  const has = langPagesAll(LANG).some((p) => p.slug === enSlug || p.enSlug === enSlug);
  return has ? `/${LANG}/parameters/${enSlug}` : `/parameters/${enSlug}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getESPatternPage(slug);
  if (!p) return {};
  const base = baseUrl();
  const url = `${base}/${LANG}/patterns/${p.slug}`;
  return {
    title: `${p.h1} | ${brand.name}`,
    description: p.metaDescription,
    alternates: { canonical: url, languages: { [LANG]: url, en: `${base}/patterns/${p.slug}`, "x-default": `${base}/patterns/${p.slug}` } },
    openGraph: { title: p.h1, description: p.metaDescription, url, images: [`${base}/og-default.png`], locale: LANG },
  };
}

export default async function ESPatternRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getESPatternPage(slug);
  const en = getPatternPage(slug);
  if (!p || !en) notFound();
  const base = baseUrl();
  const url = `${base}/${LANG}/patterns/${p.slug}`;
  const jsonLd = jsonLdString(
    { ...medicalWebPage({ name: p.h1, description: p.metaDescription, url, aboutName: p.h1, lastReviewed: p.lastReviewed, speakableSelectors: ["[data-testid='es-pattern-comfort']"] }), inLanguage: LANG },
    faqPage(p.faqs),
    breadcrumbList([
      { name: brand.name, url: `${base}/` },
      { name: 'Patrones', url: `${base}/${LANG}/patterns` },
      { name: p.h1, url },
    ]),
  );
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <LangPatternView lang={LANG} pattern={p} en={en} labels={LABELS} indexHref={`/${LANG}/patterns`} paramHref={paramHref} testPrefix={`${LANG}-pattern`} />
    </>
  );
}
