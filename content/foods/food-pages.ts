/**
 * content/foods/food-pages.ts — the individual FOOD PAGE registry (auto-generated
 * by scripts/generate-food-pages.ts). getFoodPage / publishedFoodPages drive the
 * /foods/[slug] route, the /foods index, the sitemap, and verify-content. This stub
 * is overwritten by the generator as pages are created.
 */
import type { FoodPage } from "@/content/foods/food-page-types";
import { validateFoodPage } from "@/lib/foods/validate-food-page";

export const FOOD_PAGES: FoodPage[] = [];

export { validateFoodPage };

export function publishedFoodPages(): FoodPage[] {
  return FOOD_PAGES.filter((p) => (p.publishEnv ?? "production") === "production");
}

export function getFoodPage(slug: string): FoodPage | null {
  return FOOD_PAGES.find((p) => p.slug === slug) ?? null;
}
