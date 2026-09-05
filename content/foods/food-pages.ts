/**
 * content/foods/food-pages.ts — the individual FOOD PAGE registry (auto-generated
 * by scripts/generate-food-pages.ts). getFoodPage / publishedFoodPages drive the
 * /foods/[slug] route, the /foods index, the sitemap, and verify-content.
 */
import type { FoodPage } from "@/content/foods/food-page-types";
import { validateFoodPage } from "@/lib/foods/validate-food-page";
import { page as f0 } from "@/content/foods/pages/almonds";
import { page as f1 } from "@/content/foods/pages/amaranth-leaves";
import { page as f2 } from "@/content/foods/pages/amla";
import { page as f3 } from "@/content/foods/pages/apple";
import { page as f4 } from "@/content/foods/pages/avocado";
import { page as f5 } from "@/content/foods/pages/banana";
import { page as f6 } from "@/content/foods/pages/barley";
import { page as f7 } from "@/content/foods/pages/beetroot";
import { page as f8 } from "@/content/foods/pages/bitter-gourd";
import { page as f9 } from "@/content/foods/pages/broccoli";
import { page as f10 } from "@/content/foods/pages/carrot";
import { page as f11 } from "@/content/foods/pages/cauliflower";
import { page as f12 } from "@/content/foods/pages/chana";
import { page as f13 } from "@/content/foods/pages/coconut";
import { page as f14 } from "@/content/foods/pages/cucumber";
import { page as f15 } from "@/content/foods/pages/curd";
import { page as f16 } from "@/content/foods/pages/dates";
import { page as f17 } from "@/content/foods/pages/drumstick-leaves";
import { page as f18 } from "@/content/foods/pages/fenugreek";
import { page as f19 } from "@/content/foods/pages/flaxseed";
import { page as f20 } from "@/content/foods/pages/garlic";
import { page as f21 } from "@/content/foods/pages/grapes";
import { page as f22 } from "@/content/foods/pages/guava";
import { page as f23 } from "@/content/foods/pages/jaggery";
import { page as f24 } from "@/content/foods/pages/jamun";
import { page as f25 } from "@/content/foods/pages/kiwi";
import { page as f26 } from "@/content/foods/pages/lemon";
import { page as f27 } from "@/content/foods/pages/lentils";
import { page as f28 } from "@/content/foods/pages/mango";
import { page as f29 } from "@/content/foods/pages/milk";
import { page as f30 } from "@/content/foods/pages/mushroom";
import { page as f31 } from "@/content/foods/pages/oats";
import { page as f32 } from "@/content/foods/pages/onion";
import { page as f33 } from "@/content/foods/pages/orange";
import { page as f34 } from "@/content/foods/pages/paneer";
import { page as f35 } from "@/content/foods/pages/papaya";
import { page as f36 } from "@/content/foods/pages/pear";
import { page as f37 } from "@/content/foods/pages/pineapple";
import { page as f38 } from "@/content/foods/pages/pomegranate";
import { page as f39 } from "@/content/foods/pages/pumpkin";
import { page as f40 } from "@/content/foods/pages/pumpkin-seeds";
import { page as f41 } from "@/content/foods/pages/ragi";
import { page as f42 } from "@/content/foods/pages/rajma";
import { page as f43 } from "@/content/foods/pages/sesame-seeds";
import { page as f44 } from "@/content/foods/pages/soybean";
import { page as f45 } from "@/content/foods/pages/spinach";
import { page as f46 } from "@/content/foods/pages/sweet-potato";
import { page as f47 } from "@/content/foods/pages/tomato";
import { page as f48 } from "@/content/foods/pages/walnuts";
import { page as f49 } from "@/content/foods/pages/watermelon";

export const FOOD_PAGES: FoodPage[] = [f0, f1, f2, f3, f4, f5, f6, f7, f8, f9, f10, f11, f12, f13, f14, f15, f16, f17, f18, f19, f20, f21, f22, f23, f24, f25, f26, f27, f28, f29, f30, f31, f32, f33, f34, f35, f36, f37, f38, f39, f40, f41, f42, f43, f44, f45, f46, f47, f48, f49];

export { validateFoodPage };

export function publishedFoodPages(): FoodPage[] {
  return FOOD_PAGES.filter((p) => (p.publishEnv ?? "production") === "production");
}

export function getFoodPage(slug: string): FoodPage | null {
  return FOOD_PAGES.find((p) => p.slug === slug) ?? null;
}
