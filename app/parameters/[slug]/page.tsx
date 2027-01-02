import { ReportCheckCta } from "@/components/ReportCheckCta";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { gluedParamRedirect } from "@/lib/i18n/slug-redirects";
import { getTranslations } from "next-intl/server";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { DraftBanner } from "@/components/DraftBanner";
import { RelatedContent } from "@/components/RelatedContent";
import { Disclosure } from "@/components/Disclosure";
import { DirectionChip } from "@/components/DirectionChip";
import { RangeContextNote } from "@/components/RangeContextNote";
import { QuestionGroups } from "@/components/QuestionGroups";
import { TumourMarkerBanner } from "@/components/TumourMarkerBanner";
import { isTumourMarkerPage } from "@/content/parameters/types";
import { specialtyForSystem } from "@/lib/seo/specialty";
import { toolLinksFor } from "@/content/parameters/tool-links";
import { ValueBands } from "@/components/ValueBands";
import { UnitConverterCard } from "@/components/UnitConverterCard";
import { ParameterShareLanguageBar } from "@/components/ParameterShareLanguageBar";
import { createGlossaryLinker } from "@/components/GlossaryText";
import { hasConversion, sampleValues } from "@/lib/units";
import {
  publishedParameterPages,
  getParameterPage,
  getParameterPageByCanonical,
  PANEL_BY_KEY,
} from "@/content/parameters/data";
import { isPublished, shouldShowDraftBanner } from "@/lib/publish";
import { getHindiParameter } from "@/content/hi/parameters";
import { publishedLangPages, LANG_CODES } from "@/content/i18n/data";
import { liveLanguagesFor } from "@/content/i18n/hub";
import { robotsFor } from "@/lib/parameters/review-pending";
import { BODY_SYSTEMS, type SystemSlug } from "@/content/systems/taxonomy";
import { conditionsForParameter } from "@/content/parameters/condition-links";
import { LanguagePreferenceBanner } from "@/components/LanguagePreferenceBanner";
import { foodSummaryForParameter } from "@/content/foods/data";
import { understandSlugForParam } from "@/content/understand/data";
import { FoodSummaryCard } from "@/components/FoodSummaryCard";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";
import { ParameterFoodSection } from "@/components/ParameterFoodSection";
import { findArticleBySlug } from "@/content/learn/articles";
import {
  breadcrumbList,
  faqPage,
  medicalWebPage,
  medicalTest,
  jsonLdString,
} from "@/lib/seo/jsonld";
import { RelatedParameters } from "@/components/RelatedParameters";
import { relatedNetworkFor } from "@/lib/parameters/related-network";
import { ReadingLayout } from "@/components/ReadingLayout";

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
  // CONTENT_NIGHT Task 10 (10.5): reciprocal hreflang — the English page points back
  // to every PUBLISHED translation (Hindi is production; te/kn/ml only when their
  // staging env is visible, so we never emit an hreflang to a page that 404s).
  // Language Hub: x-default points to the per-parameter hub (the fallback for any
  // unmatched language), NOT the English page.
  const languages: Record<string, string> = {
    en: url,
    "x-default": `${baseUrl()}/parameters/${p.slug}/languages`,
  };
  // Each translation lives at ITS OWN slug (e.g. /ta/parameters/sgot-ast for
  // /parameters/ast-sgot) — linking the English slug under /<lang>/ 404s.
  const hp = getHindiParameter(p.slug);
  if (hp) languages.hi = `${baseUrl()}/hi/parameters/${hp.slug}`;
  for (const code of LANG_CODES) {
    const lp = publishedLangPages(code).find((x) => x.enSlug === p.slug || x.slug === p.slug);
    if (lp) languages[code] = `${baseUrl()}/${code}/parameters/${lp.slug}`;
  }
  return {
    title: `${p.title} | ${brand.name}`,
    description: p.metaDescription,
    keywords: p.keywords,
    // NIGHT1 Task 5 — noindex a reviewPending page (still followed); else indexed.
    robots: robotsFor(p),
    alternates: { canonical: url, languages },
    openGraph: {
      title: p.title,
      description: p.metaDescription,
      url,
      images: [`${baseUrl()}/og-default.png`],
    },
    // NIGHT23 Task 1 — the layout default set twitter.title to the brand name on
    // every page; override it per page so the card inherits the page title.
    twitter: {
      title: p.title,
      description: p.metaDescription,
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
  if (!p || !isPublished(p)) {
    const to = p ? null : gluedParamRedirect(slug);
    if (to) permanentRedirect(to);
    notFound();
  }

  const t = await getTranslations("parameters");
  const tu = await getTranslations("urgent");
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

  // Content V2 — the confusable counterpart (e.g. hs-CRP for CRP), if any.
  const comparedPage = p.comparedWith ? getParameterPage(p.comparedWith.slug) : null;

  // FOODS Phase 6 — the prominent food card, shown only on the five parameters
  // that have a matching published nutrient hub (iron→haemoglobin, etc.).
  const foodCard = foodSummaryForParameter(p.slug);
  const foodSection = parameterFoodSection(p.slug);

  // GROWTH — result-intent cross-link: "just got this result?" → the /understand
  // landing page, when a published one exists for this parameter.
  const understandSlug = understandSlugForParam(p.slug);

  // Phase 3: inline glossary links. Page-scoped so each term links once (first
  // appearance), applied to the prose sections in reading order. The page's own
  // subject is excluded so a term never links to itself.
  const gloss = createGlossaryLinker([p.canonical, p.layTerm]);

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
      // dateModified = the genuine per-page review date; datePublished defaults
      // to it (no distinct original date is tracked for parameter pages).
      dateModified: p.lastReviewed,
      // Session 2 Task 4 — the cited sources behind the page + the language.
      citation: p.sources.map((s) => `${s.body}${s.year ? `, ${s.year}` : ""}`),
      inLanguage: "en",
      // NIGHT23 Task 1 — associated conditions (about array) + speakable block.
      conditions: conditionsForParameter(p.canonical),
      speakableSelectors: [".answer-first-block", ".parameter-summary"],
    }),
    faqPage(p.faqs),
    // NIGHT23 Group D Rule 7 — MedicalTest schema node for tumour markers.
    // SEO Sprint 1 (E.1) — now emitted on EVERY parameter page; the specialty
    // comes from the parameter's body system (Oncology for tumour markers).
    medicalTest({ name: p.canonical,
      alternateName: p.alsoKnownAs,
      relevantSpecialty: isTumourMarkerPage(p) ? "Oncology" : specialtyForSystem(p.primarySystem),
    }),
    breadcrumbList([
      { name: t("breadcrumbHome"), url: `${base}/` },
      { name: t("breadcrumbParameters"), url: `${base}/parameters` },
      { name: panel.name, url: `${base}/parameters/panels/${panel.slug}` },
      { name: p.canonical, url },
    ]),
  );

  return (
    // NIGHT6 Task 9 — data-param-page scopes the parameter-page print stylesheet.
    <ReadingLayout className="py-10 sm:py-14" data-param-page related={[...toolLinksFor(p.canonical), ...relatedParams]}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">{t("breadcrumbHome")}</Link>
        <span className="px-1.5">/</span>
        {/* NIGHT1B Task 10 — system breadcrumb (does not change this page's URL). */}
        <Link href={`/systems/${p.primarySystem}`} className="hover:text-ink" data-testid="param-system-crumb">
          {BODY_SYSTEMS[p.primarySystem as SystemSlug]?.name ?? "Body systems"}
        </Link>
        <span className="px-1.5">/</span>
        <Link href={`/parameters/panels/${panel.slug}`} className="hover:text-ink">
          {panel.name}
        </Link>
      </nav>

      {/* Session 2 Task 1 — the answer-first block. The first meaningful text on
          the page (before the H1 context): a direct, cited, 60–90-word answer so
          AI engines and readers get the answer immediately. Deterministic, safe. */}
      {p.answerBlock && (
        <p
          data-testid="answer-block"
          className="answer-first-block mt-4 rounded-xl border border-hairline bg-surface p-4 leading-relaxed text-ink/90"
        >
          {p.answerBlock}
        </p>
      )}

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {p.title}
      </h1>

      {/* UX FIX 2 — share + language links as a prominent, bold bar immediately
          below the answer-first block, before any other section. Replaces the
          buried standalone WhatsApp button + the "Available in N languages →"
          globe link (both consolidated here). Language pills only list versions
          that actually exist for this parameter (never a 404); English is active. */}
      <div className="mt-4">
        <ParameterShareLanguageBar
          shareMessage={`${brand.name} — ${p.canonical} explained in plain language: ${(process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl).replace(/^https?:\/\//, "").replace(/\/$/, "")}/parameters/${p.slug}`}
          shareLabel="Share on WhatsApp"
          languages={liveLanguagesFor(p.slug).map((l) => ({ code: l.code, native: l.native, href: l.href }))}
          activeCode="en"
        />
      </div>

      {/* Session 4 Task 2 — remembered-language switch. Shows only when the reader
          has a language preference AND this page exists in it. User-initiated,
          never an auto-redirect; dismissible per session. The wrapper (which owns
          the top margin, D4) renders only when a non-English version exists. */}
      {(() => {
        const langVersions = liveLanguagesFor(p.slug)
          .filter((l) => l.code !== "en")
          .map((l) => ({ code: l.code, native: l.native, href: l.href }));
        return langVersions.length > 0 ? (
          <div className="mt-4">
            <LanguagePreferenceBanner slug={p.slug} available={langVersions} />
          </div>
        ) : null;
      })()}

      {/* New to reading lab reports? Link to the report-mechanics pillar. */}
      <p className="mt-3 text-sm" data-testid="reading-report-link">
        <span className="text-muted">{t("newToReports")} </span>
        <Link href="/learn/reading-your-report" className="text-brand hover:underline">
          {t("newToReportsLink")}
        </Link>
      </p>

      {understandSlug && (
        <p className="mt-2 text-sm" data-testid="understand-crosslink">
          <span className="text-muted">Just got this result? </span>
          <Link href={`/understand/${understandSlug}`} className="text-brand hover:underline">
            Understanding your {p.canonical} results
          </Link>
        </p>
      )}

      {/* Tumour markers (C1 + C4): the category banner AND what the marker CANNOT
          tell you are the FIRST substantive content — before what it measures or
          why it is ordered. For a frightened reader this is the most reassuring and
          most honest thing on the page, so it leads. Calm tone, never red (C4). */}
      {isTumourMarkerPage(p) && (
        <div className="mt-6 space-y-4" data-testid="tumour-lead">
          <TumourMarkerBanner />
          <section
            className="rounded-xl border border-brand/20 bg-brand/5 p-5"
            data-testid="cannot-tell-you"
          >
            <h2 className="font-serif text-xl font-semibold text-ink">
              What {p.canonical} cannot tell you
            </h2>
            <p className="mt-2 leading-relaxed text-ink/80">{p.cannotTellYou}</p>
          </section>
          {/* NIGHT23 Group D Rule 3 — lab-comparability standing block (same on
              every tumour-marker page) + Rule 4 — trend over a single reading. */}
          <section
            className="rounded-xl border border-hairline bg-surface p-5"
            data-testid="lab-comparability"
          >
            <p className="leading-relaxed text-ink/80">
              Results for this marker are not directly comparable between different
              laboratories. No international reference standard materials exist for{" "}
              {p.canonical}, meaning a result from one lab and a result from another
              lab using a different method cannot be treated as equivalent — even if
              the numbers look similar. If your results are being tracked over time,
              use the same laboratory throughout where possible. If you change labs,
              tell your doctor so the comparison can be interpreted correctly.
            </p>
            <p className="mt-2 leading-relaxed text-ink/80">
              Clinicians read this marker as a trend across several readings over
              time, not as a single value.
            </p>
          </section>
        </div>
      )}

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

      {/* Content V2 — Purpose: the "so what?" answer. First H2 after the opening,
          before the ranges. Always visible (this is the key question a reader has). */}
      {p.purpose && (
        <section className="mt-8" data-testid="purpose">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qPurpose", { name: p.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{gloss.render(p.purpose, "purpose")}</p>
          {p.analogy && (
            <p
              className="mt-3 border-l-2 border-brand/30 pl-3 leading-relaxed text-ink"
              data-testid="analogy"
            >
              {p.analogy}
            </p>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qWhatIs", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{gloss.render(p.whatItIs, "whatItIs")}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qWhyTested", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{gloss.render(p.whyTested, "whyTested")}</p>
      </section>

      {/* Tumour markers (C2): what can raise this marker — BENIGN causes FIRST
          (the most protective information), each cited, THEN the serious causes a
          doctor also considers, in understand/explain framing (never diagnostic). */}
      {isTumourMarkerPage(p) && (
        <section className="mt-8" data-testid="marker-causes">
          <h2 className="font-serif text-xl font-semibold text-ink">
            What can raise {p.canonical}
          </h2>
          <div className="mt-3" data-testid="benign-causes">
            <h3 className="font-serif text-base font-semibold text-ink">
              Common, non-cancer causes
            </h3>
            <ul className="mt-2 space-y-1.5 text-muted">
              {p.benignCauses.map((c) => (
                <li key={c.cause} className="leading-relaxed">
                  {c.cause}{" "}
                  <span className="text-xs text-muted">
                    [{c.source.body}{c.source.year ? `, ${c.source.year}` : ""}]
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4" data-testid="serious-causes">
            <h3 className="font-serif text-base font-semibold text-ink">
              Causes a doctor will also consider
            </h3>
            <ul className="mt-2 space-y-1.5 text-muted">
              {p.seriousCauses.map((c) => (
                <li key={c.cause} className="leading-relaxed">
                  {c.cause}{" "}
                  <span className="text-xs text-muted">
                    [{c.source.body}{c.source.year ? `, ${c.source.year}` : ""}]
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {/* C3 — a single reading without context is incomplete; trends matter. */}
          <p className="mt-4 leading-relaxed text-ink/80" data-testid="trend-note">
            {p.trendNote}
          </p>
        </section>
      )}

      {/* Content V2 — confusable-pair cross-link (e.g. CRP vs hs-CRP). Explains
          the difference plainly and links to the counterpart page. */}
      {p.comparedWith && comparedPage && (
        <section className="mt-6" data-testid="compared-with">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("comparedWithTitle", {
              name: p.canonical,
              other: comparedPage.canonical,
            })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.comparedWith.difference}</p>
          <Link
            href={`/parameters/${comparedPage.slug}`}
            className="mt-2 inline-flex text-sm text-brand hover:underline"
            data-testid="compared-with-link"
          >
            {t("comparedWithCta", { other: comparedPage.canonical })}
          </Link>
        </section>
      )}

      {/* Reference ranges (region-aware, India + international both visible) */}
      <section className="mt-8 rounded-xl border border-hairline bg-surface p-5">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {p.rangeKind === "cutoff" ? t("qCutoff", { name: p.canonical }) : t("qRange", { name: p.canonical })}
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

      {/* Content V2 — age/sex/life-stage ranges, where a citable source exists.
          A real <table> (AI engines extract tables); scrolls inside its own
          container at 390px so the page never scrolls horizontally. */}
      {p.groupRanges && p.groupRanges.length > 0 && (
        <section className="mt-8" data-testid="group-ranges">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qGroups", { name: p.canonical })}
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                {t("qGroups", { name: p.canonical })}
              </caption>
              <thead>
                <tr className="border-b border-hairline text-left">
                  <th scope="col" className="py-2 pr-3 font-medium text-ink">
                    {t("groupColGroup")}
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium text-ink">
                    {t("groupColRange")}
                  </th>
                  <th scope="col" className="py-2 font-medium text-ink">
                    {t("groupColSource")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {p.groupRanges.map((g) => (
                  <tr key={g.group} className="border-b border-hairline/60 align-top">
                    <th
                      scope="row"
                      className="whitespace-nowrap py-2 pr-3 font-normal text-ink"
                    >
                      {g.group}
                    </th>
                    <td className="py-2 pr-3 tabular-nums text-muted">{g.range}</td>
                    <td className="py-2 text-muted">
                      {g.source.body}
                      {g.source.year ? ` (${g.source.year})` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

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

      {/* Dec 2026 — acute markers (heart, sepsis, early pregnancy): the signs that
          mean "get help now", in their own calm box before the value meanings. */}
      {p.urgentHelp && (
        <section
          data-testid="urgent-help"
          className="mt-8 rounded-xl border border-status-warn/40 bg-surface p-4"
        >
          <h2 className="font-serif text-lg font-semibold text-ink">{tu("title")}</h2>
          <p className="mt-2 leading-relaxed text-ink/90">{p.urgentHelp}</p>
        </section>
      )}

      <ReportCheckCta source="parameter" />

      <section className="mt-8">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qHigh", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.highMeans}</p>
      </section>

      {/* Content V2 — consequences of a HIGH result, as mechanism (never a
          prediction about the reader). Rendered only where citable. */}
      {p.consequencesHigh && (
        <section className="mt-6" data-testid="consequences-high">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qConsequencesHigh", { name: p.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.consequencesHigh}</p>
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {t("qLow", { name: p.canonical })}
        </h2>
        <p className="mt-2 leading-relaxed text-muted">{p.lowMeans}</p>
      </section>

      {/* Content V2 — consequences of a LOW result, as mechanism. */}
      {p.consequencesLow && (
        <section className="mt-6" data-testid="consequences-low">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qConsequencesLow", { name: p.canonical })}
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.consequencesLow}</p>
        </section>
      )}

      {/* Content V2 — food sources, India and international, each cited. Foods
          only (no doses, no brands). Rendered only where diet is meaningful. */}
      {p.foodSources && (p.foodSources.indian || p.foodSources.international) && (
        <section className="mt-6" data-testid="food-sources">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("qFood", { name: p.canonical })}
          </h2>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            {p.foodSources.indian && (
              <div className="rounded-lg border border-hairline p-3" data-testid="food-india">
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  {t("foodIndiaLabel")}
                </dt>
                <dd className="mt-1 leading-relaxed text-ink">
                  {p.foodSources.indian.foods}
                  <span className="mt-1 block text-xs text-muted">
                    {p.foodSources.indian.source.body}
                    {p.foodSources.indian.source.year
                      ? ` (${p.foodSources.indian.source.year})`
                      : ""}
                  </span>
                </dd>
              </div>
            )}
            {p.foodSources.international && (
              <div
                className="rounded-lg border border-hairline p-3"
                data-testid="food-international"
              >
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  {t("foodInternationalLabel")}
                </dt>
                <dd className="mt-1 leading-relaxed text-ink">
                  {p.foodSources.international.foods}
                  <span className="mt-1 block text-xs text-muted">
                    {p.foodSources.international.source.body}
                    {p.foodSources.international.source.year
                      ? ` (${p.foodSources.international.source.year})`
                      : ""}
                  </span>
                </dd>
              </div>
            )}
          </dl>
        </section>
      )}

      {/* FOODS Phase 6 — prominent, cited food card linking to the nutrient hub.
          The page owns the top margin (D4: components carry no margin-top). */}
      {foodCard && (
        <div className="mt-8">
          <FoodSummaryCard hub={foodCard.hub} rows={foodCard.rows} note={foodCard.note} />
        </div>
      )}

      {/* BIGBATCH Phase 7 — food section for the other nutrient parameters (iron
          studies, vitamins, minerals). Disjoint from foodCard: a parameter never
          shows two cards. */}
      {!foodCard && foodSection && (
        <div className="mt-8">
          <ParameterFoodSection section={foodSection} />
        </div>
      )}

      {/* Session 3 Task 6 — evidence-backed lifestyle note, below the food card and
          above the FAQ. Only for the parameters with a named-body lifestyle factor;
          cited inline, never prescriptive. */}
      {p.lifestyleNote && (
        <section className="mt-8" data-testid="parameter-lifestyle">
          <h2 className="font-serif text-xl font-semibold text-ink">Lifestyle factors</h2>
          <p className="mt-2 leading-relaxed text-muted">
            {p.lifestyleNote}
            {p.lifestyleSource ? ` [${p.lifestyleSource.body}]` : ""}
          </p>
        </section>
      )}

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

      {/* Session 1 Task 5 — "What this test alone cannot tell you" for a regular
          parameter, below the explanation and above the FAQ. A tumour marker
          already leads with its own cited version at the top, so this is for
          non-tumour pages only. Informational tone, never alarming. */}
      {!isTumourMarkerPage(p) && p.cannotTellYou && (
        <section
          className="mt-8 rounded-xl border border-hairline bg-surface p-5"
          data-testid="cannot-tell-you"
        >
          <h2 className="font-serif text-xl font-semibold text-ink">
            What this test alone cannot tell you
          </h2>
          <p className="mt-2 leading-relaxed text-ink/80">{p.cannotTellYou}</p>
        </section>
      )}

      {/* Session 4 Task 4 — factors that can affect this test (medications,
          supplements, timing). Below cannotTellYou, above the FAQ. Informational
          only — an info tone, never a warning, never prescriptive. */}
      {p.medicationNote && (
        <section className="mt-8 rounded-xl border border-hairline bg-surface p-5" data-testid="medication-note">
          <h2 className="font-serif text-xl font-semibold text-ink">
            Factors that can affect this test
          </h2>
          <p className="mt-2 leading-relaxed text-ink/80">{p.medicationNote}</p>
        </section>
      )}

      {/* Session 4 Task 5 — how quickly this typically changes. Below the
          medication note, above the FAQ. Realistic expectations, never a
          prognosis about the reader. */}
      {p.timeContext && (
        <section className="mt-6" data-testid="time-context">
          <h2 className="font-serif text-xl font-semibold text-ink">
            How quickly does this typically change?
          </h2>
          <p className="mt-2 leading-relaxed text-muted">{p.timeContext}</p>
        </section>
      )}

      {/* SEO Sprint Task 6 — deep content sections targeting high-volume query
          clusters (e.g. the 86-query A1C cluster at positions 25–79). Rendered
          as H2 + paragraph blocks; always in the HTML for crawlers/AI engines. */}
      {p.deepContent && p.deepContent.length > 0 && (
        <div className="mt-8 space-y-6" data-testid="deep-content">
          {p.deepContent.map((section) => (
            <section key={section.heading}>
              <h2 className="font-serif text-xl font-semibold text-ink">{section.heading}</h2>
              <p className="mt-2 leading-relaxed text-muted">{section.body}</p>
            </section>
          ))}
        </div>
      )}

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

      {/* Session 4 Task 5 — worth knowing for your family. After the FAQ, subtle,
          never alarming, never a genetic diagnosis. */}
      {p.familyContext && (
        <section className="mt-8 rounded-xl border border-hairline bg-surface p-5" data-testid="family-context">
          <h2 className="font-serif text-xl font-semibold text-ink">Worth knowing for your family</h2>
          <p className="mt-2 leading-relaxed text-ink/80">{p.familyContext}</p>
        </section>
      )}

      {/* Session 2 Task 8 — the knowledge-graph block: read-together parameters,
          relevant patterns, and relevant condition pages. */}
      <div className="mt-10">
        <RelatedParameters network={relatedNetworkFor(p.canonical, p.slug)} />
      </div>

      {/* Sources */}
      <div className="mt-8">
        <Disclosure title={t("sourcesTitle")} testId="sources">
          <ul className="space-y-1.5 pt-2 text-sm text-muted">
            {p.sources.map((s) => {
              const title = s.document ?? s.detail;
              return (
                <li key={s.body + (s.document ?? s.detail)}>
                  <span className="font-medium text-ink">
                    {s.body}
                    {s.year ? ` (${s.year})` : ""}
                  </span>
                  {title ? ` — ${title}` : ""}
                  {s.url && (
                    <>
                      {" "}
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand hover:underline"
                      >
                        Link
                      </a>
                    </>
                  )}
                </li>
              );
            })}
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
          // SEO Sprint 1 (E.3) — calculators / guides that build on this test.
          { title: "Calculators and guides", links: toolLinksFor(p.canonical) },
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
    </ReadingLayout>
  );
}
