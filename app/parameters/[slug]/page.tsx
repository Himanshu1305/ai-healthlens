import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { RelatedContent } from "@/components/RelatedContent";
import { Disclosure } from "@/components/Disclosure";
import { DirectionChip } from "@/components/DirectionChip";
import { RangeContextNote } from "@/components/RangeContextNote";
import { QuestionGroups } from "@/components/QuestionGroups";
import { ValueBands } from "@/components/ValueBands";
import { UnitConverterCard } from "@/components/UnitConverterCard";
import { hasConversion, sampleValues } from "@/lib/units";
import {
  publishedParameterPages,
  getParameterPage,
  getParameterPageByCanonical,
  PANEL_BY_KEY,
} from "@/content/parameters/data";
import { isPublished, shouldShowDraftBanner } from "@/lib/publish";
import { findArticleBySlug } from "@/content/learn/articles";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

// NOTE: no `dynamicParams = false`. On OpenNext/Cloudflare Workers a fully-static
// dynamic segment 404s prerendered params at the edge; leaving dynamicParams at
// its default lets unlisted slugs render on-demand, where the isPublished()/
// notFound() guard below returns 404 for gated (staging-only) params in production.
export function generateStaticParams() {
  return publishedParameterPages().map((p) => ({ slug: p.slug }));
}

function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

/** A representative searched value for the bands heading (prefers a mid band). */
function valueBandExample(
  sets: NonNullable<
    import("@/content/parameters/types").ParameterPageContent["valueBandSets"]
  >,
): string {
  const bands = sets[0]?.bands ?? [];
  const pick = bands[1] ?? bands[0];
  return pick?.commonValues[0] ?? "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = getParameterPage(slug);
  if (!p) return {};
  const url = `${baseUrl()}/parameters/${p.slug}`;
  return {
    title: `${p.title} | ${brand.name}`,
    description: p.metaDescription,
    keywords: p.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: p.title,
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.svg`],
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
  if (!p || !isPublished(p)) notFound();

  const t = await getTranslations("parameters");
  const base = baseUrl();
  const url = `${base}/parameters/${p.slug}`;
  const panel = PANEL_BY_KEY[p.panel];

  // Day 8: unit converter samples — prefer the exact band values where present.
  const bandValues = Array.from(
    new Set(
      (p.valueBandSets ?? [])
        .flatMap((s) => s.bands.flatMap((b) => b.commonValues.map(Number)))
        .filter((n) => Number.isFinite(n)),
    ),
  ).sort((a, b) => a - b);
  const converterSamples = hasConversion(p.canonical)
    ? (bandValues.length > 0 ? bandValues.slice(0, 6) : sampleValues(p.canonical))
    : [];

  const relatedParams = p.relatedParameterCanonicals
    .map((c) => getParameterPageByCanonical(c))
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .map((x) => ({ label: x.canonical, href: `/parameters/${x.slug}` }));

  const relatedArticles = p.relatedArticleSlugs
    .map((s) => findArticleBySlug(s))
    .filter((a): a is NonNullable<typeof a> => a !== null)
    .map((a) => ({ label: a.title, href: `/learn/${a.category}/${a.slug}` }));

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: p.title,
      description: p.metaDescription,
      url,
      aboutName: p.canonical,
      lastReviewed: p.lastReviewed,
    }),
    faqPage(p.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbParameters"), url: `${base}/parameters` },
      { name: panel.name, url: `${base}/parameters/panels/${panel.slug}` },
      { name: p.canonical, url },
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
        <span className="px-1.5">/</span>
        <Link href={`/parameters/panels/${panel.slug}`} className="hover:text-ink">
          {panel.name}
        </Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {p.title}
      </h1>

      {/* New to reading lab reports? Link to the report-mechanics pillar. */}
      <p className="mt-3 text-sm" data-testid="reading-report-link">
        <span className="text-muted">{t("newToReports")} </span>
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">
          {t("newToReportsLink")}
        </Link>
      </p>

      {/* In plain words (S2) — the single-sentence, jargon-free opener, always
          above the fold. */}
      {p.inPlainWords && (
        <p
          className="mt-4 text-lg font-medium leading-relaxed text-ink"
          data-testid="in-plain-words"
        >
          {p.inPlainWords}
        </p>
      )}

      {/* Answer-first opening (AI engines quote this). DISTINCT from the
          "What is X?" / "Why is X tested?" sections below — see
          content/parameters/answer-ledes.ts. */}
      <p className="mt-3 leading-relaxed text-muted" data-testid="answer-lede">
        {p.answerLede}
      </p>

      {p.alsoKnownAs.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          <span className="font-medium text-ink">{t("alsoKnownAs")}:</span>{" "}
          {p.alsoKnownAs.join(", ")}
        </p>
      )}

      {/* Direction chip — always visible (never in an accordion), never red,
          never a substitute for the flag chip a result gets. */}
      <div className="mt-4" data-testid="direction">
        <DirectionChip
          direction={p.direction}
          labels={{
            higher_is_better: t("directionHigher"),
            lower_is_better: t("directionLower"),
            balance: t("directionBalance"),
          }}
        />
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {p.directionExplanation}
        </p>
      </div>

      {shouldShowDraftBanner(p.reviewed) && <DraftBanner label={t("draftBanner")} />}
      <p className="mt-2 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: p.lastReviewed })}
      </p>

      {/* Phase 2 — warm acknowledgment before the first H2 (why you are here). */}
      {p.openingNote && (
        <p
          className="mt-6 leading-relaxed text-ink"
          data-testid="opening-note"
        >
          {p.openingNote}
        </p>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qWhatIs", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whatItIs}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qWhyTested", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.whyTested}</p>
      </section>

      {/* Reference ranges (region-aware, India + international both visible) */}
      <section className="mt-8 rounded-xl border border-hairline bg-surface p-5">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qRange", { name: p.canonical })}
        </h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              {t("rangeIndia")}
            </dt>
            <dd className="mt-1 text-ink tabular-nums" data-testid="range-india">
              {p.normalRange.india}
            </dd>
          </div>
          <div className="rounded-lg border border-hairline p-3">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              {t("rangeGlobal")}
            </dt>
            <dd className="mt-1 text-ink tabular-nums">{p.normalRange.global}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-status-warn">{p.normalRange.note}</p>
        <p className="mt-2 text-xs text-muted">
          {t("citation")}: {p.citation}
        </p>
        {/* Range-context note: for parameters whose printed range means different
            things for different people (e.g. HbA1c). Calm, cited, never red. */}
        {p.rangeContext && (
          <RangeContextNote note={p.rangeContext.note} className="mt-3" />
        )}
      </section>

      {/* Exact-value bands (Day 8) — or the honest fallback where no
          authoritative banding exists. */}
      {p.valueBandSets && p.valueBandSets.length > 0 ? (
        <div className="mt-10">
          <ValueBands
            sets={p.valueBandSets}
            canonical={p.canonical}
            primaryExample={valueBandExample(p.valueBandSets)}
          />
        </div>
      ) : (
        <section className="mt-10" data-testid="no-bands-fallback">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("noBandsTitle", { name: p.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">
            {t("noBandsBody", { name: p.canonical })}
          </p>
        </section>
      )}

      {/* Unit conversion (Day 8) — only for parameters with an SI conversion. */}
      {converterSamples.length > 0 && (
        <div className="mt-8">
          <UnitConverterCard canonical={p.canonical} samples={converterSamples} />
        </div>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qHigh", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.highMeans}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qLow", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.lowMeans}</p>
      </section>

      {p.factorsAffecting.length > 0 && (
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qFactors", { name: p.canonical })}
          </h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-muted">
            {p.factorsAffecting.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </section>
      )}

      {p.indiaContext && (
        <section className="mt-6">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("indiaContextTitle")}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.indiaContext}</p>
        </section>
      )}

      <div className="mt-8">
        <QuestionGroups
          groups={p.questionGroups}
          title={t("questionsTitle")}
          testId="doctor-questions"
        />
      </div>

      {/* FAQ block (FAQPage schema above). D3: collapsed on mobile, expanded on
          desktop; content is always in the HTML for crawlers/AI engines. */}
      <div className="mt-8">
        <Disclosure title={t("faqTitle")} testId="faq-block">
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

      {/* Sources */}
      <div className="mt-8">
        <Disclosure title={t("sourcesTitle")} testId="sources">
          <ul className="space-y-1.5 pt-2 text-sm text-muted">
            {p.sources.map((s) => (
              <li key={s.body + s.detail}>
                <span className="font-medium text-ink">
                  {s.body}
                  {s.year ? ` (${s.year})` : ""}
                </span>
                {s.detail ? ` — ${s.detail}` : ""}
              </li>
            ))}
          </ul>
        </Disclosure>
      </div>

      {/* Cluster links: panel pillar + related parameters + related reading */}
      <RelatedContent
        groups={[
          {
            title: t("panelPillarTitle", { panel: panel.name }),
            links: [
              {
                label: t("panelPillarLink", { panel: panel.name }),
                href: `/parameters/panels/${panel.slug}`,
              },
            ],
          },
          { title: t("relatedParametersTitle"), links: relatedParams },
          { title: t("relatedReadingTitle"), links: relatedArticles },
        ]}
      />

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
