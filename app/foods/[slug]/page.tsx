import { ReportCheckCta } from "@/components/ReportCheckCta";
import { foodPageTitle, foodPageDescription, hubTitle, hubDescription } from "@/lib/seo/ctr-titles";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Leaf, FlaskConical, Sprout } from "lucide-react";
import { brand } from "@/lib/brand";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { getFoodHub, publishedFoodHubs } from "@/content/foods/data";
import { getFoodPage, publishedFoodPages } from "@/content/foods/food-pages";
import { FoodPageView } from "@/components/FoodPageView";
import type { NutrientHub } from "@/content/foods/types";
import { article, faqPage, breadcrumbList, jsonLdString } from "@/lib/seo/jsonld";

/**
 * app/foods/[slug]/page.tsx — a nutrient hub (FOODS session). A public,
 * fully-SEO/AEO marketing page: a cited composition table, an absorption section
 * (F5), a vegetarian section, the conversion link to the matching parameter page,
 * ≥6 FAQ, sources, and JSON-LD (Article + FAQPage + BreadcrumbList — F8). Nothing
 * is gated; it renders identically signed out.
 */
export const dynamic = "force-static";

export function generateStaticParams() {
  return [
    ...publishedFoodHubs().map((h) => ({ slug: h.slug })),
    ...publishedFoodPages().map((p) => ({ slug: p.slug })),
  ];
}

function base(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const hub = getFoodHub(slug);
  const foodPage = hub ? null : getFoodPage(slug);
  const meta = hub
    ? { title: hubTitle(hub), description: hubDescription(hub), path: hub.slug }
    : foodPage
      ? { title: foodPageTitle(foodPage), description: foodPageDescription(foodPage), path: foodPage.slug }
      : null;
  if (!meta) return {};
  const url = `${base()}/foods/${meta.path}`;
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: url },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url,
      images: [`${base()}/og-default.png`],
    },
  };
}

function sourceListJsonLd(hub: NutrientHub, url: string) {
  return article({
    headline: hub.h1,
    description: hub.metaDescription,
    url,
    datePublished: hub.lastReviewed,
    dateModified: hub.lastReviewed,
  });
}

export default async function FoodHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hub = getFoodHub(slug);

  // Individual FOOD page (BIGBATCH Part B) — served from the same /foods/[slug]
  // route as the nutrient hubs; slugs never collide ("spinach" vs "iron-rich-foods").
  if (!hub) {
    const foodPage = getFoodPage(slug);
    if (!foodPage || (foodPage.publishEnv ?? "production") !== "production") notFound();
    const fUrl = `${base()}/foods/${foodPage.slug}`;
    const fJsonLd = jsonLdString(
      article({
        headline: foodPage.h1,
        description: foodPage.metaDescription,
        url: fUrl,
        datePublished: foodPage.lastReviewed,
        dateModified: foodPage.lastReviewed,
      }),
      faqPage(foodPage.faqs.map((f) => ({ q: f.q, a: f.a }))),
      breadcrumbList([
        { name: "Home", url: `${base()}/` },
        { name: "Foods", url: `${base()}/foods` },
        { name: foodPage.name, url: fUrl },
      ]),
    );
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: fJsonLd }} />
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-ink">Home</Link>
          <span className="px-1.5">/</span>
          <Link href="/foods" className="hover:text-ink">Foods</Link>
          <span className="px-1.5">/</span>
          <span className="text-ink">{foodPage.name}</span>
        </nav>
        <FoodPageView page={foodPage} />
      </div>
    );
  }

  if ((hub.publishEnv ?? "production") !== "production") notFound();

  const url = `${base()}/foods/${hub.slug}`;
  const jsonLd = jsonLdString(
    sourceListJsonLd(hub, url),
    faqPage(hub.faqs.map((f) => ({ q: f.q, a: f.a }))),
    breadcrumbList([
      { name: "Home", url: `${base()}/` },
      { name: "Foods", url: `${base()}/foods` },
      { name: hub.nutrient, url },
    ]),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <nav className="text-sm text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ink">Home</Link>
        <span className="px-1.5">/</span>
        <Link href="/foods" className="hover:text-ink">Foods</Link>
        <span className="px-1.5">/</span>
        <span className="text-ink">{hub.nutrient}</span>
      </nav>

      <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {hub.h1}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-ink" data-testid="hub-opening">
        {hub.opening}
      </p>
      <p className="mt-2 text-sm text-muted" data-testid="last-reviewed">
        Last reviewed: {hub.lastReviewed}
      </p>

      {/* Composition table — the AEO layer. Scrolls within its container at 390px. */}
      <section className="mt-12" data-testid="composition-section">
        <h2 className="font-serif text-2xl font-semibold text-ink">{hub.tableHeading}</h2>
        <p className="mt-2 text-muted">{hub.tableIntro}</p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="composition-table">
            <thead>
              <tr className="border-b border-hairline text-left">
                <th className="py-3 pr-4 font-medium text-ink">Food</th>
                <th className="px-3 py-3 font-medium text-ink tabular-nums">
                  {hub.nutrient} per 100&nbsp;g
                </th>
                {hub.foods.some((f) => f.type) && (
                  <th className="px-3 py-3 font-medium text-ink">Type</th>
                )}
                <th className="px-3 py-3 font-medium text-ink">Source</th>
              </tr>
            </thead>
            <tbody>
              {hub.foods.map((f) => (
                <tr key={f.food} data-testid="food-row" className="border-b border-hairline align-top">
                  <th scope="row" className="py-3 pr-4 text-left font-normal text-ink">
                    {f.food}
                    {f.note ? <span className="text-muted"> ({f.note})</span> : null}
                  </th>
                  <td className="whitespace-nowrap px-3 py-3 text-ink tabular-nums" data-testid="food-value">
                    {f.per100g} {f.unit}
                  </td>
                  {hub.foods.some((x) => x.type) && (
                    <td className="px-3 py-3 text-muted">{f.type ?? "—"}</td>
                  )}
                  <td className="px-3 py-3 text-muted" data-testid="food-source">
                    {f.source.body}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ReportCheckCta source="food-hub" title={`Want to know your own ${hub.nutrient} level? Check your blood report.`} />

      {/* Vegetarian / vegan section. */}
      {hub.vegetarian && (
        <section className="mt-12" data-testid="vegetarian-section">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
            <Sprout className="size-6 text-brand" aria-hidden />
            {hub.vegetarian.heading}
          </h2>
          <p className="mt-3 leading-relaxed text-ink">{hub.vegetarian.body}</p>
        </section>
      )}

      {/* Absorption / bioavailability — the reason to read this instead of a list (F5). */}
      {hub.absorption && (
        <section className="mt-12" data-testid="absorption-section">
          <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
            <FlaskConical className="size-6 text-brand" aria-hidden />
            {hub.absorption.heading}
          </h2>
          <p className="mt-3 leading-relaxed text-ink">{hub.absorption.intro}</p>
          <ul className="mt-4 space-y-2">
            {hub.absorption.points.map((p) => (
              <li key={p.text} className="flex gap-2 leading-relaxed text-ink">
                <Leaf className="mt-1 size-4 shrink-0 text-brand" aria-hidden />
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Optional extra section (e.g. sunlight for vitamin D). */}
      {hub.extra && (
        <section className="mt-12" data-testid="extra-section">
          <h2 className="font-serif text-2xl font-semibold text-ink">{hub.extra.heading}</h2>
          <p className="mt-3 leading-relaxed text-ink">{hub.extra.body}</p>
        </section>
      )}

      {/* Images — Wikimedia only, attributed (F6). */}
      {hub.images.length > 0 && (
        <section className="mt-12 grid gap-6 sm:grid-cols-2" data-testid="hub-images">
          {hub.images.map((img) => (
            <figure key={img.src} className="overflow-hidden rounded-xl border border-hairline">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.src} alt={img.alt} className="h-48 w-full object-cover" loading="lazy" />
              <figcaption className="p-3 text-xs text-muted" data-testid="image-attribution">
                {img.credit},{" "}
                <a href={img.licenceUrl} className="text-brand hover:underline" rel="noopener noreferrer" target="_blank">
                  {img.licenceName}
                </a>
                , via{" "}
                <a href={img.sourceUrl} className="text-brand hover:underline" rel="noopener noreferrer" target="_blank">
                  Wikimedia Commons
                </a>
              </figcaption>
            </figure>
          ))}
        </section>
      )}

      {/* Conversion — the link to the matching parameter page (F9: distinct query). */}
      <section
        className="mt-12 rounded-xl border border-brand/30 bg-brand/5 p-6"
        data-testid="parameter-link-section"
      >
        <h2 className="font-serif text-2xl font-semibold text-ink">{hub.parameterHeading}</h2>
        <p className="mt-3 leading-relaxed text-ink">{hub.parameterIntro}</p>
        <ul className="mt-4 space-y-2 text-sm">
          {hub.parameterLinks.map((l) => (
            <li key={l.slug}>
              <Link href={`/parameters/${l.slug}`} className="font-medium text-brand hover:underline" data-testid="parameter-link">
                {l.label} →
              </Link>
            </li>
          ))}
          <li>
            <Link href="/upload" className="font-medium text-brand hover:underline">
              Upload your report →
            </Link>
          </li>
        </ul>
      </section>

      {/* FAQ — the AEO answer layer (F8 FAQPage). */}
      <section className="mt-12" data-testid="faq-block">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <dl className="mt-6 space-y-6">
          {hub.faqs.map((f) => (
            <div key={f.q} className="border-b border-hairline pb-6">
              <dt className="font-serif text-lg font-semibold text-ink">{f.q}</dt>
              <dd className="mt-2 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Sources. */}
      <section className="mt-12" data-testid="sources-section">
        <h2 className="font-serif text-xl font-semibold text-ink">Sources</h2>
        <ul className="mt-4 space-y-1.5 text-sm text-muted">
          {hub.sources.map((s) => (
            <li key={s.url}>
              <span className="font-medium text-ink">{s.label}</span> — {s.document}.{" "}
              <a href={s.url} className="text-brand hover:underline" rel="noopener noreferrer" target="_blank">
                {s.url}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {/* Related hubs. */}
      <nav className="mt-12 flex flex-wrap gap-x-4 gap-y-2 text-sm" aria-label="Related">
        <Link href="/foods" className="text-brand hover:underline">All nutrient foods</Link>
        <Link href="/parameters" className="text-brand hover:underline">Lab parameters</Link>
        <Link href="/how-it-works" className="text-brand hover:underline">How it works</Link>
      </nav>

      <MedicalDisclaimer className="mt-10" />
    </div>
  );
}
