/**
 * content/foods/food-page-types.ts — the individual FOOD PAGE content type
 * (BIGBATCH Part B). Distinct from a NutrientHub: a hub lists many foods for ONE
 * nutrient; a food page lists many nutrients for ONE food, and links each relevant
 * nutrient to the lab parameter it relates to (and the hub, where one exists).
 *
 * Every per-100g figure is cited to ICMR-NIN or USDA (G1); composition + function
 * only, no health claims (G2); no "widely considered" (G3); no dose/diagnosis (G4).
 * `validateFoodPage` (lib/foods/validate-food-page.ts) is the single source of truth
 * for the verifier, the generation script, and the tests.
 */
import type { Source } from "@/content/parameters/types";

/** One row of the nutrition table — a nutrient's per-100g amount, cited. */
export interface FoodNutrient {
  /** The nutrient, as a reader knows it ("Iron", "Vitamin C", "Fibre"). */
  nutrient: string;
  /** Amount per 100 g edible portion. */
  per100g: number;
  /** Unit ("mg", "µg", "g", "kcal", "IU"). */
  unit: string;
  /** REQUIRED citation for THIS figure (ICMR-NIN or USDA). */
  source: Source;
  /** Optional qualifier ("raw", "cooked", "per medium fruit"). */
  note?: string;
}

/** A factual nutrient → lab-parameter link (and the hub, where one exists). */
export interface FoodParameterLink {
  /** The nutrient in this food that relates to the parameter ("Iron"). */
  nutrient: string;
  /** The parameter page slug this links to ("hemoglobin"). Must be a real page. */
  parameterSlug: string;
  /** The parameter's display label ("Haemoglobin"). */
  parameterLabel: string;
  /** The FACTUAL link — a function statement, cited: "Iron is needed to make
   *  haemoglobin [WHO]." Never a health claim or an instruction to eat. */
  fact: string;
  /** The matching nutrient hub slug, when one exists ("iron-rich-foods"). */
  hubSlug?: string;
}

export interface FoodPage {
  /** The food, hyphenated ("spinach", "bitter-gourd"). */
  slug: string;
  /** Display name ("Spinach", "Bitter gourd"). */
  name: string;
  /** <title> — the template's long form is allowed (≤ 70). */
  title: string;
  /** Meta description — 120–155 characters. */
  metaDescription: string;
  h1: string;
  /** 2-sentence factual opening (no claim). */
  opening: string;
  /** The nutrition table — ≥ 8 nutrients, each cited (G1). */
  nutrients: FoodNutrient[];
  /** ≥ 1 factual parameter link (the mesh). */
  parameterLinks: FoodParameterLink[];
  /** Optional vegetarian / dietary note (cited where it states a figure). */
  vegNotes?: string;
  /** ≥ 5 FAQ pairs. */
  faqs: { q: string; a: string }[];
  /** Full source list. */
  sources: { label: string; document: string; url: string }[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}
