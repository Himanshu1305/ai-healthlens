import Link from "next/link";
import { ReportCheckCta } from "@/components/ReportCheckCta";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { Disclosure } from "@/components/Disclosure";
import type { FoodPage } from "@/content/foods/food-page-types";
import { FOOD_IMAGES } from "@/content/foods/food-images";

/**
 * FoodPageView — an individual food page (BIGBATCH Part B). Public, static, no
 * gating. A cited nutrition table (≥8 nutrients), the lab parameters the food's
 * nutrients relate to (each a factual, cited link to the parameter page and the hub
 * where one exists), optional dietary notes, ≥5 FAQ, and sources. Composition +
 * function only — never a health claim (G2).
 */
export function FoodPageView({ page }: { page: FoodPage }) {
  // OVERNIGHT2 Task 19 — a verified Wikimedia Commons image, where one has been
  // sourced for this food. Fixed aspect box prevents layout shift; attribution is
  // rendered below (F6). Only appears for foods with a checked, CC/PD-licensed image.
  const image = FOOD_IMAGES[page.slug];
  return (
    <>
      <h1
        className="pt-4 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
        data-testid="food-h1"
      >
        {page.h1}
      </h1>
      <p className="pt-4 text-lg leading-relaxed text-ink" data-testid="food-opening">
        {page.opening}
      </p>
      {image && (
        <figure className="pt-6" data-testid="food-image">
          <div className="aspect-[3/2] overflow-hidden rounded-xl border border-hairline bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element -- external Commons
                host; width/height set for layout, object-cover avoids distortion. */}
            <img
              src={image.src}
              alt={image.alt}
              width={1200}
              height={800}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="pt-2 text-xs text-muted" data-testid="food-image-credit">
            {image.credit} ·{" "}
            <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
              Wikimedia Commons
            </a>{" "}
            ·{" "}
            <a href={image.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline">
              {image.licenceName}
            </a>
          </figcaption>
        </figure>
      )}
      <p className="pt-2 text-sm text-muted" data-testid="last-reviewed">
        Last reviewed: {page.lastReviewed}
      </p>

      {/* Nutrition table — every figure cited (G1). */}
      <section className="pt-10" data-testid="food-nutrition">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Nutritional content of {page.name.toLowerCase()}
        </h2>
        <p className="pt-2 text-sm text-muted">Per 100 g edible portion, from published composition data.</p>
        <div className="pt-6 overflow-x-auto">
          <table className="w-full border-collapse text-sm" data-testid="food-nutrient-table">
            <thead>
              <tr className="border-b border-hairline text-left">
                <th className="py-3 pr-4 font-medium text-ink">Nutrient</th>
                <th className="px-3 py-3 font-medium text-ink">Per 100 g</th>
                <th className="px-3 py-3 font-medium text-ink">Source</th>
              </tr>
            </thead>
            <tbody>
              {page.nutrients.map((n) => (
                <tr key={n.nutrient} data-testid="food-nutrient-row" className="border-b border-hairline align-top">
                  <td className="py-3 pr-4 text-ink" data-testid="food-nutrient-name">
                    {n.nutrient}
                    {n.note ? <span className="block text-xs text-muted">{n.note}</span> : null}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-ink" data-testid="food-nutrient-value" data-numeric>
                    {n.per100g} {n.unit}
                  </td>
                  <td className="px-3 py-3 text-muted" data-testid="food-nutrient-source">
                    {n.source.body}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Which lab parameters does this food relate to? — cited nutrient → parameter. */}
      <ReportCheckCta source="food" title="Had a blood test recently? See what your numbers mean." />

      <section className="pt-10" data-testid="food-parameters">
        <h2 className="font-serif text-2xl font-semibold text-ink">
          Which lab parameters does {page.name.toLowerCase()} relate to?
        </h2>
        <ul className="pt-5 space-y-4">
          {page.parameterLinks.map((l) => (
            <li
              key={l.parameterSlug}
              className="rounded-xl border-2 border-brand/30 bg-brand/5 p-4"
              data-testid="food-parameter-link"
            >
              <p className="font-medium text-ink">{l.nutrient}</p>
              <p className="pt-1 leading-relaxed text-ink">{l.fact}</p>
              <p className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link
                  href={`/parameters/${l.parameterSlug}`}
                  data-testid="food-param-page-link"
                  className="font-medium text-brand underline underline-offset-4"
                >
                  Understand your {l.parameterLabel} result →
                </Link>
                {l.hubSlug ? (
                  <Link
                    href={`/foods/${l.hubSlug}`}
                    data-testid="food-hub-link"
                    className="font-medium text-brand underline underline-offset-4"
                  >
                    See all {l.nutrient.toLowerCase()}-rich foods →
                  </Link>
                ) : null}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {page.vegNotes ? (
        <section className="pt-10" data-testid="food-veg-notes">
          <h2 className="font-serif text-2xl font-semibold text-ink">Vegetarian and dietary notes</h2>
          <p className="pt-3 leading-relaxed text-ink">{page.vegNotes}</p>
        </section>
      ) : null}

      <section className="pt-12" data-testid="food-faq">
        <h2 className="font-serif text-2xl font-semibold text-ink">Frequently asked questions</h2>
        <div className="pt-4 space-y-3">
          {page.faqs.map((f) => (
            <Disclosure key={f.q} title={f.q} testId="food-faq-item">
              <p className="leading-relaxed text-ink">{f.a}</p>
            </Disclosure>
          ))}
        </div>
      </section>

      <section className="pt-12" data-testid="food-sources">
        <h2 className="font-serif text-xl font-semibold text-ink">Sources</h2>
        <ul className="pt-3 space-y-2 text-sm text-muted">
          {page.sources.map((s) => (
            <li key={s.url}>
              <span className="font-medium text-ink">{s.label}</span> — {s.document}.{" "}
              <a href={s.url} className="text-brand underline underline-offset-4" rel="nofollow noopener" target="_blank">
                {s.url}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <MedicalDisclaimer className="pt-10" />
    </>
  );
}
