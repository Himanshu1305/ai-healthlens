/**
 * lib/results/food-link.ts — "Foods rich in X" link on a results card (Dec 2026,
 * membership Phase 2: food guidance linked to your results).
 *
 * Shown only when a result is BELOW the lab's range (low or borderline-low —
 * never critical, where the card already says to seek care) AND the parameter
 * has a real, cited nutrient hub. A high result never gets a "rich in" link, and
 * a parameter with no hub gets nothing (never invent a food connection — E3).
 * Educational: it links to the cited hub, it does not prescribe a diet.
 */
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { foodSummaryForParameter, getFoodHub } from "@/content/foods/data";
import { parameterFoodSection } from "@/content/foods/parameter-food-map";

const LOW_FLAGS = new Set(["low", "borderline_low"]);

export interface ResultFoodLink {
  href: string;
  nutrient: string;
}

export function foodLinkForResult(canonical: string, flag: string): ResultFoodLink | null {
  if (!LOW_FLAGS.has(flag)) return null;
  const page = getParameterPageByCanonical(canonical);
  if (!page) return null;
  const summary = foodSummaryForParameter(page.slug);
  if (summary) return { href: `/foods/${summary.hub.slug}`, nutrient: summary.hub.nutrient };
  const section = parameterFoodSection(page.slug);
  if (section?.framing === "provide" && section.hubSlug) {
    const hub = getFoodHub(section.hubSlug);
    if (hub) return { href: `/foods/${hub.slug}`, nutrient: hub.nutrient };
  }
  return null;
}
