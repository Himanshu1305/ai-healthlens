/**
 * content/foods/data.ts — the nutrient-hub registry + the validation guard.
 *
 * FOOD_HUBS is authored per nutrient (iron, B12, D, calcium, magnesium). Every
 * per-100g figure is cited to ICMR-NIN or USDA (F1); no health claims (F2); no
 * "widely considered" (F3); no dose (F4). `validateHub` is the single source of
 * truth — it is called by scripts/verify-content.ts AND tests/foods-model.test.ts,
 * so the guard and the pages can never drift.
 */
import type { NutrientHub } from "@/content/foods/types";
import { validateHub } from "@/lib/foods/validate";
import { IRON_HUB } from "@/content/foods/iron";
import { B12_HUB } from "@/content/foods/b12";
import { VITAMIN_D_HUB } from "@/content/foods/vitamin-d";
import { CALCIUM_HUB } from "@/content/foods/calcium";
import { MAGNESIUM_HUB } from "@/content/foods/magnesium";

// Hubs are registered here as each is authored (Phase 2 iron, 3 B12, 4 D, 5 Ca/Mg).
export const FOOD_HUBS: NutrientHub[] = [IRON_HUB, B12_HUB, VITAMIN_D_HUB, CALCIUM_HUB, MAGNESIUM_HUB];

export { validateHub };

export function publishedFoodHubs(): NutrientHub[] {
  return FOOD_HUBS.filter((h) => (h.publishEnv ?? "production") === "production");
}

export function getFoodHub(slug: string): NutrientHub | null {
  return FOOD_HUBS.find((h) => h.slug === slug) ?? null;
}
