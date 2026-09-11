/**
 * content/foods/data.ts — the nutrient-hub registry + the validation guard.
 *
 * FOOD_HUBS is authored per nutrient (iron, B12, D, calcium, magnesium). Every
 * per-100g figure is cited to ICMR-NIN or USDA (F1); no health claims (F2); no
 * "widely considered" (F3); no dose (F4). `validateHub` is the single source of
 * truth — it is called by scripts/verify-content.ts AND tests/foods-model.test.ts,
 * so the guard and the pages can never drift.
 */
import type { NutrientHub, FoodRow } from "@/content/foods/types";
import { validateHub } from "@/lib/foods/validate";
import { IRON_HUB } from "@/content/foods/iron";
import { B12_HUB } from "@/content/foods/b12";
import { VITAMIN_D_HUB } from "@/content/foods/vitamin-d";
import { CALCIUM_HUB } from "@/content/foods/calcium";
import { MAGNESIUM_HUB } from "@/content/foods/magnesium";
import { HUBS_OVERNIGHT2 } from "@/content/foods/hubs-overnight2";

// Hubs are registered here as each is authored (Phase 2 iron, 3 B12, 4 D, 5 Ca/Mg;
// OVERNIGHT2 Task 2 adds zinc, potassium, fibre, omega-3, protein, folate,
// vitamin C, vitamin A, selenium).
export const FOOD_HUBS: NutrientHub[] = [
  IRON_HUB,
  B12_HUB,
  VITAMIN_D_HUB,
  CALCIUM_HUB,
  MAGNESIUM_HUB,
  ...HUBS_OVERNIGHT2,
];

export { validateHub };

export function publishedFoodHubs(): NutrientHub[] {
  return FOOD_HUBS.filter((h) => (h.publishEnv ?? "production") === "production");
}

export function getFoodHub(slug: string): NutrientHub | null {
  return FOOD_HUBS.find((h) => h.slug === slug) ?? null;
}

/**
 * The five original hubs whose parameter is the nutrient's OWN test — these drive
 * the prominent FoodSummaryCard on that parameter page (FOODS Phase 6). The
 * OVERNIGHT2 Task 2 hubs also carry parameterLinks, but those are navigation /
 * dietary-relationship links (e.g. fibre → LDL, folate → haemoglobin); they must NOT
 * spawn a provide-card on a lipid or blood-count page. Those parameters instead show
 * a "Foods that provide X" or a "Dietary factors" section from parameter-food-map.
 */
const SUMMARY_CARD_HUBS = new Set([
  "iron-rich-foods",
  "vitamin-b12-rich-foods",
  "vitamin-d-rich-foods",
  "calcium-rich-foods",
  "magnesium-rich-foods",
]);

/**
 * The Phase 6 food card for a PARAMETER page: find the published hub that links to
 * this parameter slug, resolve its `parameterSummary.picks` to their already-cited
 * FoodRows, and return them with the hub. Returns null when no matching published
 * hub exists (so the card never shows on a parameter without a hub — Phase 6 test).
 */
export function foodSummaryForParameter(
  parameterSlug: string,
): { hub: NutrientHub; rows: FoodRow[]; note: string } | null {
  const hub = publishedFoodHubs().find(
    (h) => SUMMARY_CARD_HUBS.has(h.slug) && h.parameterLinks.some((l) => l.slug === parameterSlug),
  );
  if (!hub?.parameterSummary) return null;
  const rows = hub.parameterSummary.picks
    .map((name) => hub.foods.find((f) => f.food === name))
    .filter((f): f is FoodRow => Boolean(f));
  if (rows.length === 0) return null;
  return { hub, rows, note: hub.parameterSummary.note };
}

/**
 * Session 3 Task 2 — the food card for a PATTERN page, resolved directly from a
 * hub SLUG the pattern explicitly names (not via a parameter link). Returns the
 * same { hub, rows, note } shape FoodSummaryCard consumes, or null when the hub
 * has no usable summary — so the card never renders empty.
 */
export function foodSummaryForHub(
  hubSlug: string,
): { hub: NutrientHub; rows: FoodRow[]; note: string } | null {
  const hub = publishedFoodHubs().find((h) => h.slug === hubSlug);
  if (!hub?.parameterSummary) return null;
  const rows = hub.parameterSummary.picks
    .map((name) => hub.foods.find((f) => f.food === name))
    .filter((f): f is FoodRow => Boolean(f));
  if (rows.length === 0) return null;
  return { hub, rows, note: hub.parameterSummary.note };
}
