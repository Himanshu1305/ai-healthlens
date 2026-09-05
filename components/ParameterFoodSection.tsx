import Link from "next/link";
import type { ParameterFoodSection as Section } from "@/content/foods/parameter-food-map";

/**
 * ParameterFoodSection — the Phase 7 food card on a parameter page for parameters
 * with a REAL nutrient connection beyond the five hub-linked ones. It states what
 * foods CONTAIN (cited per-100g figures reused from the food pages) and links to
 * those pages and the hub — never "eat X" (7.5). A diet-affected parameter (uric
 * acid) shows an honest "Foods to be mindful of" note instead of a provide list.
 * Carries no margin-top (D4); the page owns the spacing.
 */
export function ParameterFoodSection({ section }: { section: Section }) {
  if (section.framing === "mindful" || section.framing === "dietary") {
    return (
      <section data-testid="parameter-food-section">
        <div className="rounded-xl border-2 border-brand/30 bg-brand/5 p-4 sm:p-5">
          <h2 className="font-serif text-xl font-semibold text-brand">{section.heading}</h2>
          <p className="pt-2 leading-relaxed text-ink">{section.mindfulNote}</p>
          {section.hubSlug ? (
            <p className="pt-3 text-sm">
              <Link
                href={`/foods/${section.hubSlug}`}
                data-testid="parameter-food-hub"
                className="font-medium text-brand underline underline-offset-4"
              >
                See {section.hubLabel ?? section.nutrientLabel}-rich foods →
              </Link>
            </p>
          ) : null}
        </div>
      </section>
    );
  }

  const phrase = section.foods
    .map((f, i) => `${f.name.toLowerCase()} (${f.per100g} ${f.unit}${i === 0 ? " per 100 g" : ""})`);
  const sources = Array.from(new Set(section.foods.map((f) => f.source)));

  return (
    <section data-testid="parameter-food-section">
      <div className="space-y-3 rounded-xl border-2 border-brand/30 bg-brand/5 p-4 sm:p-5">
        <h2 className="font-serif text-xl font-semibold text-brand">{section.heading}</h2>
        {section.lead ? <p className="leading-relaxed text-ink">{section.lead}</p> : null}
        <p className="leading-relaxed text-ink">
          <span className="capitalize">
            {phrase.slice(0, -1).join(", ")}
            {phrase.length > 1 ? " and " : ""}
            {phrase[phrase.length - 1]}
          </span>{" "}
          are among the foods that provide {section.nutrientLabel}{" "}
          <span className="text-muted">[{sources.join(", ")}]</span>.
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {section.foods.map((f) =>
            f.slug ? (
              <Link
                key={f.slug}
                href={`/foods/${f.slug}`}
                data-testid="parameter-food-link"
                className="font-medium text-brand underline underline-offset-4"
              >
                {f.name}
              </Link>
            ) : (
              <span key={f.name} data-testid="parameter-food-name" className="font-medium text-ink">
                {f.name}
              </span>
            ),
          )}
          {section.hubSlug ? (
            <Link
              href={`/foods/${section.hubSlug}`}
              data-testid="parameter-food-hub"
              className="font-medium text-brand underline underline-offset-4"
            >
              See all {section.nutrientLabel}-rich foods →
            </Link>
          ) : null}
        </p>
        {section.absorptionNote ? (
          <p
            className="leading-relaxed text-muted"
            data-testid="parameter-food-absorption"
          >
            {section.absorptionNote}
          </p>
        ) : null}
      </div>
    </section>
  );
}
