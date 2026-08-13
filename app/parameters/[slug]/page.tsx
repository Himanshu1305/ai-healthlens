import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { PARAMETER_PAGES, getParameterPage } from "@/content/parameters/data";
import { findArticleBySlug } from "@/content/learn/articles";

export function generateStaticParams() {
  return PARAMETER_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getParameterPage(slug);
  if (!p) return {};
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
  const url = `${base}/parameters/${p.slug}`;
  return {
    title: `${p.title} | ${brand.name}`,
    description: p.metaDescription,
    keywords: p.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: p.title,
      description: p.metaDescription,
      url,
      images: [`${base}/og-default.svg`],
    },
  };
}

export default async function ParameterPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = getParameterPage(slug);
  if (!p) notFound();

  const t = await getTranslations("parameters");
  const base = process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;

  const related = p.relatedArticleSlugs
    .map((s) => findArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MedicalWebPage",
    name: p.title,
    description: p.metaDescription,
    about: { "@type": "MedicalTest", name: p.canonical },
    publisher: { "@type": "Organization", name: brand.name },
    mainEntityOfPage: `${base}/parameters/${p.slug}`,
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">
          {t("breadcrumbHome")}
        </Link>
        <span className="px-1.5">/</span>
        <Link href="/parameters" className="hover:text-ink">
          {t("breadcrumbParameters")}
        </Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {p.title}
      </h1>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("whatItIs")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whatItIs}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("whyItMatters")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whyItMatters}</p>
        <p className="mt-3 text-sm">
          <Link
            href="/upload"
            data-testid="parameter-context-link"
            className="text-brand hover:underline"
          >
            {t("contextLink", { name: p.canonical })}
          </Link>
        </p>
      </section>

      {/* Reference ranges box */}
      <section className="mt-8 rounded-xl border border-hairline bg-surface p-5">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("rangeTitle")}</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              {t("rangeIndia")}
            </dt>
            <dd className="mt-1 text-ink tabular-nums">{p.normalRange.india}</dd>
          </div>
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              {t("rangeGlobal")}
            </dt>
            <dd className="mt-1 text-ink tabular-nums">{p.normalRange.global}</dd>
          </div>
        </dl>
        <p className="mt-3 flex items-start gap-2 text-sm text-status-warn">
          {p.normalRange.note}
        </p>
        <p className="mt-2 text-xs text-muted">
          {t("citation")}: {p.citation}
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("highTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.highMeans}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("lowTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{p.lowMeans}</p>
      </section>

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("questionsTitle")}</h2>
        <ul className="mt-3 space-y-2">
          {p.questionsForDoctor.map((q) => (
            <li
              key={q}
              className="rounded-lg border border-hairline bg-surface p-3 text-sm text-ink"
            >
              {q}
            </li>
          ))}
        </ul>
      </section>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("relatedArticles")}
          </h2>
          <ul className="mt-3 space-y-2">
            {related.map((a) => (
              <li key={a.slug}>
                <Link
                  href={`/learn/${a.category}/${a.slug}`}
                  className="text-brand hover:underline"
                >
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        data-testid="parameter-cta"
        className="mt-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">
          {t("ctaTitle", { name: p.canonical })}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("ctaBody", { name: p.canonical })}</p>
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
