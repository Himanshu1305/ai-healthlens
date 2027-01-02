import { ReportCheckCta } from "@/components/ReportCheckCta";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import { HINDI_PATTERN_PAGES, getHindiPatternPage } from "@/content/hi/patterns";
import { getPatternPage } from "@/content/patterns/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { langFontClass, langFontStyle } from "@/content/i18n/fonts";
import { medicalWebPage, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return HINDI_PATTERN_PAGES.map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

/** Resolve an English parameter slug to its Hindi page when one exists. */
function paramHref(enSlug: string): string {
  const hp = HINDI_PARAMETERS.find((p) => p.slug === enSlug || p.enSlug === enSlug);
  return hp ? `/hi/parameters/${hp.slug}` : `/parameters/${enSlug}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getHindiPatternPage(slug);
  if (!p) return {};
  const base = baseUrl();
  const url = `${base}/hi/patterns/${p.slug}`;
  return {
    title: `${p.h1} | ${brand.name}`,
    description: p.metaDescription,
    alternates: {
      canonical: url,
      languages: { hi: url, en: `${base}/patterns/${p.slug}`, "x-default": `${base}/patterns/${p.slug}` },
    },
    openGraph: { title: p.h1, description: p.metaDescription, url, images: [`${base}/og-default.png`], locale: "hi" },
  };
}

export default async function HindiPatternRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getHindiPatternPage(slug);
  const en = getPatternPage(slug);
  if (!p || !en) notFound();

  const base = baseUrl();
  const url = `${base}/hi/patterns/${p.slug}`;
  const jsonLd = jsonLdString(
    {
      ...medicalWebPage({ name: p.h1, description: p.metaDescription, url, aboutName: p.h1, lastReviewed: p.lastReviewed }),
      inLanguage: "hi",
    },
    faqPage(p.faqs),
    breadcrumbList([
      { name: "होम", url: `${base}/` },
      { name: "पैटर्न", url: `${base}/hi/patterns` },
      { name: p.h1, url },
    ]),
  );

  return (
    <div lang="hi" style={langFontStyle("hi")} className={`${langFontClass("hi")} mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/hi/patterns" className="hover:text-ink">पैटर्न</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl" data-testid="hi-pattern-h1">
        {p.h1}
      </h1>

      {/* Comfort note first. */}
      <p data-testid="hi-pattern-comfort" className="mt-4 rounded-xl border border-brand/20 bg-brand/5 p-4 text-lg leading-relaxed text-ink sm:p-5">
        {p.comfortNote}
      </p>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">डॉक्टर इन्हें एक साथ क्यों देखते हैं</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whyTogether} [{en.source.body}]।</p>
      </section>

      <ReportCheckCta lang="hi" source="hi-pattern" />

      <section className="mt-8" data-testid="hi-pattern-common-causes">
        <h2 className="font-serif text-xl font-semibold text-ink">डॉक्टर इस पैटर्न के आम कारण</h2>
        <ul className="mt-3 space-y-2 text-muted">
          {p.commonCauses.map((c, i) => (
            <li key={i}>{c.cause} [{c.sourceBody}]</li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">डॉक्टर क्या देखते हैं</h2>
        <ul className="mt-3 space-y-2">
          {en.params.map((x) => (
            <li key={x.paramSlug}>
              <Link href={paramHref(x.paramSlug)} data-testid="hi-pattern-param-link" className="font-medium text-brand underline underline-offset-4">
                {x.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8" data-testid="hi-pattern-cannot-determine">
        <h2 className="font-serif text-xl font-semibold text-ink">यह पैटर्न क्या नहीं बता सकता</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.cannotDetermine}</p>
      </section>

      <div className="mt-8">
        <Disclosure title="अक्सर पूछे जाने वाले सवाल" testId="hi-pattern-faq">
          <dl className="space-y-4 pt-2">
            {p.faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
              </div>
            ))}
          </dl>
        </Disclosure>
      </div>

      <p className="mt-8 text-sm">
        <Link href={`/patterns/${p.slug}`} data-testid="hi-pattern-english-link" className="text-brand hover:underline">
          Read this in English →
        </Link>
      </p>

      <div className="mt-10">
        <MedicalDisclaimer />
      </div>
    </div>
  );
}
