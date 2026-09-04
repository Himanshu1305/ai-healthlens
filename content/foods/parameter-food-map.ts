/**
 * content/foods/parameter-food-map.ts — food sections for the parameters that have
 * a REAL, mapped nutrient connection (BIGBATCH Phase 7). Most of the ~145 parameters
 * (enzymes, hormones, tumour markers, urinalysis…) have NO food connection and get
 * NO section (E3 — never invent one). This covers the nutrient / mineral / vitamin
 * parameters (and the iron-studies group), reusing the generated food pages for
 * their already-cited per-100g figures.
 *
 * The five parameters a nutrient HUB already links to (haemoglobin, vitamin-b12,
 * vitamin-d-25-oh, calcium, magnesium) keep their existing FoodSummaryCard and are
 * intentionally absent here — a parameter never shows two food cards.
 */
import { publishedFoodPages } from "@/content/foods/food-pages";

interface ParamFoodDef {
  /** The nutrient name as it appears in a food page's table ("Iron", "Vitamin C"). */
  nutrient: string;
  /** Display label for the heading ("iron", "vitamin C"). */
  nutrientLabel: string;
  /** "provide" → foods that provide the nutrient; "mindful" → diet to be aware of. */
  framing: "provide" | "mindful";
  /** The matching hub, where one exists. */
  hubSlug?: string;
  /** For a "mindful" parameter (no nutrient list), the honest note to show. */
  mindfulNote?: string;
}

const PARAM_FOOD: Record<string, ParamFoodDef> = {
  // Iron studies — all relate to iron.
  "serum-iron": { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  ferritin: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  tibc: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  uibc: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  transferrin: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  "transferrin-saturation": { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods" },
  // Vitamins / minerals with a real dietary source.
  folate: { nutrient: "Folate", nutrientLabel: "folate", framing: "provide" },
  "vitamin-c": { nutrient: "Vitamin C", nutrientLabel: "vitamin C", framing: "provide" },
  "vitamin-a": { nutrient: "Vitamin A", nutrientLabel: "vitamin A", framing: "provide" },
  "vitamin-e": { nutrient: "Vitamin E", nutrientLabel: "vitamin E", framing: "provide" },
  potassium: { nutrient: "Potassium", nutrientLabel: "potassium", framing: "provide" },
  zinc: { nutrient: "Zinc", nutrientLabel: "zinc", framing: "provide" },
  phosphorus: { nutrient: "Phosphorus", nutrientLabel: "phosphorus", framing: "provide" },
  // Diet-affected (foods to be mindful of), stated honestly — not "eat X".
  "uric-acid": {
    nutrient: "",
    nutrientLabel: "uric acid",
    framing: "mindful",
    mindfulNote:
      "Uric acid is a breakdown product of purines. Foods high in purines — organ meats, some seafood, and alcohol — raise the purine load the body processes. This page explains what the number means; any dietary change is a conversation for you and your doctor.",
  },
};

export interface ParameterFood {
  name: string;
  slug: string;
  per100g: number;
  unit: string;
  source: string;
}
export interface ParameterFoodSection {
  framing: "provide" | "mindful";
  heading: string;
  nutrientLabel: string;
  hubSlug?: string;
  foods: ParameterFood[];
  mindfulNote?: string;
}

/** The food section for a parameter, or null when it has no mapped food connection. */
export function parameterFoodSection(parameterSlug: string): ParameterFoodSection | null {
  const def = PARAM_FOOD[parameterSlug];
  if (!def) return null;

  if (def.framing === "mindful") {
    return {
      framing: "mindful",
      heading: "Foods to be mindful of",
      nutrientLabel: def.nutrientLabel,
      mindfulNote: def.mindfulNote,
      foods: [],
    };
  }

  // Pick the richest 4 food pages that carry this nutrient — real, cited figures.
  const key = def.nutrient.toLowerCase();
  const foods: ParameterFood[] = [];
  for (const p of publishedFoodPages()) {
    const row = p.nutrients.find((n) => n.nutrient.toLowerCase() === key);
    if (row) foods.push({ name: p.name, slug: p.slug, per100g: row.per100g, unit: row.unit, source: row.source.body });
  }
  foods.sort((a, b) => b.per100g - a.per100g);
  const top = foods.slice(0, 4);
  if (top.length === 0) return null;

  return {
    framing: "provide",
    heading: `Foods that provide ${def.nutrientLabel}`,
    nutrientLabel: def.nutrientLabel,
    hubSlug: def.hubSlug,
    foods: top,
  };
}
