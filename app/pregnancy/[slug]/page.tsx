import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { gluedSlugTarget } from "@/lib/i18n/slug-redirects";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { shouldShowDraftBanner } from "@/lib/publish";
import { ObstetricianNotice } from "@/components/ObstetricianNotice";
import { RelatedContent } from "@/components/RelatedContent";
import { QuestionGroups } from "@/components/QuestionGroups";
import {
  PREGNANCY_TESTS,
  getPregnancyTest,
  getRelatedTests,
  OBSTETRICIAN_LINE,
  TRIMESTER_LABELS,
} from "@/content/pregnancy/data";
import { getParameterPage } from "@/content/parameters/data";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  jsonLdString,
} from "@/lib/seo/jsonld";

export function generateStaticParams() {
  return PREGNANCY_TESTS.map((t) => ({ slug: t.slug }));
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
  const test = getPregnancyTest(slug);
  if (!test) return {};
  const url = `${baseUrl()}/pregnancy/${test.slug}`;
  return {
    title: `${test.title} | ${brand.name}`,
    description: test.metaDescription,
    keywords: test.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: test.title,
      description: test.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
  };
}

export default async function PregnancyTestPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const test = getPregnancyTest(slug);
  if (!test) {
    const to = gluedSlugTarget(slug, PREGNANCY_TESTS.map((t) => t.slug));
    if (to) permanentRedirect(`/pregnancy/${to}`);
    notFound();
  }

  const t = await getTranslations("pregnancy");
  const base = baseUrl();
  const url = `${base}/pregnancy/${test.slug}`;

  const relatedParam = test.relatedParameterSlug
    ? getParameterPage(test.relatedParameterSlug)
    : null;

  const jsonLd = jsonLdString(
    medicalWebPage({
      name: test.title,
      description: test.metaDescription,
      url,
      aboutName: test.canonical,
      lastReviewed: test.lastReviewed,
    }),
    faqPage(test.faqs),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbPregnancy"), url: `${base}/pregnancy` },
      { name: test.canonical, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        <Link href="/pregnancy" className="hover:text-ink">{t("breadcrumbPregnancy")}</Link>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {test.title}
      </h1>

      <ObstetricianNotice text={OBSTETRICIAN_LINE} />

      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="answer-lede">
        {test.whatItIs} {test.whyInPregnancy}
      </p>

      <p className="mt-2 text-sm text-muted">
        {test.trimesters.map((n) => TRIMESTER_LABELS[n]).join(" · ")}
      </p>

      {shouldShowDraftBanner(test.reviewed) && <DraftBanner label={t("draftBanner")} />}
      <p className="mt-2 text-xs text-muted" data-testid="last-reviewed">
        {t("lastReviewed", { date: test.lastReviewed })}
      </p>

      {/* Content V2 — Purpose: the "so what?" answer, held to the stricter
          pregnancy framing. Always visible; the obstetrician line stays above. */}
      {test.purpose && (
        <section className="mt-8" data-testid="purpose">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("purposeTitle", { name: test.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{test.purpose}</p>
          {test.analogy && (
            <p
              className="mt-3 border-l-2 border-brand/30 pl-3 leading-relaxed text-ink"
              data-testid="analogy"
            >
              {test.analogy}
            </p>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("whenTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{test.whenInSchedule}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("whyTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{test.whyInPregnancy}</p>
      </section>

      {/* Content V2 — consequences as MECHANISM (never prediction), rendered
          only where citable. */}
      {test.consequencesHigh && (
        <section className="mt-6" data-testid="consequences-high">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("consequencesHighTitle", { name: test.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{test.consequencesHigh}</p>
        </section>
      )}

      {test.consequencesLow && (
        <section className="mt-6" data-testid="consequences-low">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("consequencesLowTitle", { name: test.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{test.consequencesLow}</p>
        </section>
      )}

      {/* Content V2 — food sources, India + international, each cited. Foods
          only (no doses, no supplements — folic-acid dosing is a treatment
          protocol and stays banned). Rendered only where diet is meaningful. */}
      {test.foodSources &&
        (test.foodSources.indian || test.foodSources.international) && (
          <section className="mt-6" data-testid="food-sources">
            <h2 className="font-serif text-xl font-semibold text-ink">
              {t("foodTitle", { name: test.canonical })}
            </h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {test.foodSources.indian && (
                <div
                  className="rounded-lg border border-hairline p-3"
                  data-testid="food-india"
                >
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    {t("foodIndiaLabel")}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink">
                    {test.foodSources.indian.foods}
                    <span className="mt-1 block text-xs text-muted">
                      {test.foodSources.indian.source.body}
                      {test.foodSources.indian.source.year
                        ? ` (${test.foodSources.indian.source.year})`
                        : ""}
                    </span>
                  </dd>
                </div>
              )}
              {test.foodSources.international && (
                <div
                  className="rounded-lg border border-hairline p-3"
                  data-testid="food-international"
                >
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    {t("foodInternationalLabel")}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-ink">
                    {test.foodSources.international.foods}
                    <span className="mt-1 block text-xs text-muted">
                      {test.foodSources.international.source.body}
                      {test.foodSources.international.source.year
                        ? ` (${test.foodSources.international.source.year})`
                        : ""}
                    </span>
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

      {test.trimesterRanges.length > 0 ? (
        <section className="mt-8 rounded-xl border border-hairline bg-surface p-5">
          <h2 className="font-serif text-xl font-semibold text-ink">{t("rangesTitle")}</h2>
          <ul className="mt-3 space-y-3" data-testid="trimester-ranges">
            {test.trimesterRanges.map((r) => (
              <li key={r.trimester} className="rounded-lg border border-hairline p-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  {t("rangeTrimester", { n: r.trimester })}
                </p>
                <p className="mt-1 text-ink tabular-nums">{r.range}</p>
                <p className="mt-1 text-xs text-muted">
                  {t("sourcesTitle")}: [{r.source.body}
                  {r.source.year ? `, ${r.source.year}` : ""}]
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">{t("noRangeTitle")}</h2>
          <p className="mt-2 leading-relaxed text-muted" data-testid="no-range-note">
            {test.noRangeNote}
          </p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("discussTitle")}</h2>
        <p className="mt-2 leading-relaxed text-muted">{test.discussWithObstetrician}</p>
      </section>

      <div className="mt-8">
        <QuestionGroups
          groups={test.questionGroups}
          title={t("questionsTitle")}
          testId="doctor-questions"
        />
      </div>

      <section className="mt-8" data-testid="faq-block">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("faqTitle")}</h2>
        <dl className="mt-3 space-y-4">
          {test.faqs.map((f) => (
            <div key={f.q}>
              <dt className="font-serif text-base font-semibold text-ink">{f.q}</dt>
              <dd className="mt-1 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-8" data-testid="sources">
        <h2 className="font-serif text-xl font-semibold text-ink">{t("sourcesTitle")}</h2>
        <ul className="mt-3 space-y-1.5 text-sm text-muted">
          {test.sources.map((s) => (
            <li key={s.body + s.detail}>
              <span className="font-medium text-ink">
                {s.body}
                {s.year ? ` (${s.year})` : ""}
              </span>
              {s.detail ? ` — ${s.detail}` : ""}
            </li>
          ))}
        </ul>
      </section>

      <RelatedContent
        groups={[
          {
            title: t("relatedParamTitle"),
            links: [
              ...(relatedParam
                ? [
                    {
                      label: t("relatedParamLink", { name: relatedParam.canonical }),
                      href: `/parameters/${relatedParam.slug}`,
                    },
                  ]
                : []),
              { label: t("breadcrumbPregnancy"), href: "/pregnancy" },
            ],
          },
          {
            title: t("breadcrumbPregnancy"),
            links: [
              ...test.trimesters.map((n) => ({
                label: TRIMESTER_LABELS[n],
                href: `/pregnancy/trimester/${n}`,
              })),
              ...getRelatedTests(test.slug, 4).map((rt) => ({
                label: rt.canonical,
                href: `/pregnancy/${rt.slug}`,
              })),
            ],
          },
        ]}
      />

      <section
        data-testid="parameter-cta"
        className="mt-10 rounded-xl border border-hairline bg-surface p-5"
      >
        <h2 className="font-serif text-lg font-semibold text-ink">{t("ctaTitle")}</h2>
        <p className="mt-1 text-sm text-muted">{t("ctaBody")}</p>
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
