import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/magnesium.ts — /foods/magnesium-rich-foods (FOODS Phase 5).
 *
 * Nuts, seeds, whole grains, millets, legumes, greens and dark chocolate (5.3).
 * No health claim, no dose. Figures cited to USDA / ICMR-NIN (F1).
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;
const I = { body: "ICMR-NIN", detail: "Indian Food Composition Tables 2017" } as const;

export const MAGNESIUM_HUB: NutrientHub = {
  slug: "magnesium-rich-foods",
  nutrient: "Magnesium",
  h1: "Magnesium-rich foods: what they contain and why magnesium matters",
  title: "Magnesium-rich foods: content and sources",
  metaDescription:
    "Magnesium-rich foods with per-100g figures from USDA and ICMR-NIN — pumpkin seeds, nuts, whole grains, millets, legumes, greens and dark chocolate.",
  primaryKeyword: "magnesium rich foods",
  opening:
    "Magnesium is needed for hundreds of processes in the body, including muscle and nerve function and building bone [WHO]. It is spread widely across plant foods, so a varied diet offers plenty of sources [ICMR-NIN].",
  tableHeading: "How much magnesium is in common foods",
  tableIntro:
    "Values are milligrams of magnesium per 100 g edible portion. Seeds and nuts sit at the top, with whole grains and legumes close behind.",
  foods: [
    { food: "Pumpkin seeds", per100g: 592, unit: "mg", type: "Seeds", veg: true, source: U },
    { food: "Sesame seeds (til)", per100g: 351, unit: "mg", type: "Seeds", veg: true, source: U },
    { food: "Chia seeds", per100g: 335, unit: "mg", type: "Seeds", veg: true, source: U },
    { food: "Cashew nuts", per100g: 292, unit: "mg", type: "Nuts", veg: true, source: U },
    { food: "Almonds", per100g: 270, unit: "mg", type: "Nuts", veg: true, source: U },
    { food: "Buckwheat", per100g: 231, unit: "mg", type: "Grain", veg: true, source: U },
    { food: "Dark chocolate (70–85%)", per100g: 228, unit: "mg", type: "Other", veg: true, source: U },
    { food: "Oats", per100g: 177, unit: "mg", type: "Grain", veg: true, source: U, note: "raw" },
    { food: "Peanuts", per100g: 168, unit: "mg", type: "Nuts", veg: true, source: U },
    { food: "Finger millet (ragi)", per100g: 137, unit: "mg", type: "Grain", veg: true, source: I },
    { food: "Pearl millet (bajra)", per100g: 137, unit: "mg", type: "Grain", veg: true, source: I },
    { food: "Soybeans", per100g: 86, unit: "mg", type: "Legume", veg: true, source: U, note: "cooked" },
    { food: "Spinach", per100g: 79, unit: "mg", type: "Greens", veg: true, source: U, note: "raw" },
    { food: "Black beans", per100g: 70, unit: "mg", type: "Legume", veg: true, source: U, note: "cooked" },
    { food: "Quinoa", per100g: 64, unit: "mg", type: "Grain", veg: true, source: U, note: "cooked" },
    { food: "Kidney beans (rajma)", per100g: 45, unit: "mg", type: "Legume", veg: true, source: U, note: "cooked" },
    { food: "Brown rice", per100g: 44, unit: "mg", type: "Grain", veg: true, source: U, note: "cooked" },
  ],
  extra: {
    heading: "Whole grains keep more magnesium than refined ones",
    body:
      "Much of a grain's magnesium sits in the bran and germ, which milling removes — so whole grains and millets hold more than refined flour and polished rice [ICMR-NIN]. Phytates in whole grains and legumes lower magnesium absorption a little; soaking, sprouting and fermenting reduce them [ICMR-NIN].",
  },
  vegetarian: {
    heading: "Vegetarian and vegan sources",
    body:
      "Magnesium is a plant-food nutrient: seeds, nuts, whole grains, millets, legumes and dark leafy greens are all rich in it, and dark chocolate adds more [ICMR-NIN, USDA]. Vegetarian and vegan diets built on these foods usually supply magnesium comfortably.",
  },
  parameterHeading: "Magnesium and your blood test",
  parameterIntro:
    "A serum magnesium test shows the level in your blood, though most of the body's magnesium sits in bone and cells. If you have a lab report, ReadMyReport explains what your result means.",
  parameterLinks: [{ slug: "magnesium", label: "Understand your magnesium result" }],
  parameterSummary: {
    picks: ["Pumpkin seeds", "Cashew nuts", "Almonds", "Finger millet (ragi)", "Dark chocolate (70–85%)"],
    note: "Magnesium is spread across seeds, nuts, whole grains and legumes, so varied plant foods supply plenty.",
  },
  faqs: [
    {
      q: "Which foods are highest in magnesium?",
      a: "Seeds such as pumpkin, sesame and chia lead, followed by nuts like cashews and almonds [USDA].",
    },
    {
      q: "What are good vegetarian sources of magnesium?",
      a: "Seeds, nuts, whole grains, millets, legumes and dark leafy greens are all strong sources [ICMR-NIN, USDA].",
    },
    {
      q: "Do whole grains and millets contain magnesium?",
      a: "Yes. Whole grains and millets such as ragi and bajra are good sources, more so than refined grains [ICMR-NIN].",
    },
    {
      q: "Does dark chocolate contain magnesium?",
      a: "Yes. Dark chocolate is notably rich in magnesium compared with most everyday foods [USDA].",
    },
    {
      q: "Does refining or polishing grains affect magnesium?",
      a: "Yes. Milling removes the bran and germ where much of the magnesium sits, so whole grains keep more than refined ones [ICMR-NIN].",
    },
    {
      q: "Can vegetarians and vegans get enough magnesium?",
      a: "Usually, yes. Plant foods are rich in magnesium, so a varied plant-based diet supplies plenty [ICMR-NIN].",
    },
    {
      q: "What does magnesium do in the body?",
      a: "It supports muscle and nerve function and helps build bone, among many other roles [WHO].",
    },
  ],
  sources: [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    { label: "WHO", document: "World Health Organization — magnesium and nutrition", url: "https://www.who.int/" },
  ],
  images: [],
  publishEnv: "production",
  lastReviewed: "2026-09-03",
};
