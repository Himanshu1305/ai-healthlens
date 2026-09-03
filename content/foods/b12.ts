import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/b12.ts — /foods/vitamin-b12-rich-foods (FOODS Phase 3).
 *
 * B12 occurs naturally almost only in animal foods (F3.2). The vegetarian section
 * says so plainly: dairy and eggs are the natural veg-accessible sources; purely
 * plant foods carry essentially none, so fortified foods and supplements are the
 * other routes. Stating that fortified foods exist is composition; a supplement
 * DOSE is not (F4) and never appears. Figures cited to USDA / ICMR-NIN (F1).
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;

export const B12_HUB: NutrientHub = {
  slug: "vitamin-b12-rich-foods",
  nutrient: "Vitamin B12",
  h1: "Vitamin B12-rich foods: what they contain and why B12 matters",
  title: "Vitamin B12-rich foods: content and sources",
  metaDescription:
    "Vitamin B12-rich foods with per-100g figures from USDA and ICMR-NIN — from liver and fish to eggs and dairy — plus an honest look at plant-based B12.",
  primaryKeyword: "vitamin b12 rich foods",
  opening:
    "Vitamin B12 is needed to make red blood cells and to keep nerve cells working [WHO]. It occurs naturally almost only in animal foods, which makes it the nutrient a vegetarian diet most needs to plan for [ICMR-NIN].",
  tableHeading: "How much vitamin B12 is in common foods",
  tableIntro:
    "Values are micrograms (µg) of vitamin B12 per 100 g edible portion. Shellfish and organ meats sit far above everything else.",
  foods: [
    { food: "Clams", per100g: 98.9, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Beef liver", per100g: 70.6, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Octopus", per100g: 36.0, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Oysters", per100g: 24.5, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Mackerel", per100g: 19.0, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Chicken liver", per100g: 16.6, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Sardines", per100g: 8.9, unit: "µg", type: "Animal", source: U, note: "canned" },
    { food: "Salmon", per100g: 3.2, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Lean beef", per100g: 2.6, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Lamb / mutton", per100g: 2.6, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Tuna", per100g: 2.4, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Prawns", per100g: 1.5, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Egg", per100g: 1.1, unit: "µg", type: "Animal", source: U, note: "whole" },
    { food: "Cheese (cheddar)", per100g: 1.1, unit: "µg", type: "Dairy", veg: true, source: U },
    { food: "Cow's milk", per100g: 0.5, unit: "µg", type: "Dairy", veg: true, source: U },
    { food: "Curd / plain yogurt", per100g: 0.5, unit: "µg", type: "Dairy", veg: true, source: U },
    { food: "Chicken", per100g: 0.3, unit: "µg", type: "Animal", source: U, note: "cooked" },
  ],
  vegetarian: {
    heading: "What this means for vegetarians and vegans",
    body:
      "For lacto-vegetarians, dairy — milk, curd, paneer and cheese — is the main natural source of B12, and eggs add more for those who eat them [USDA]. Purely plant foods (grains, dals, vegetables, fruit) contain essentially no reliable B12 [ICMR-NIN]. That is why the practical plant-based routes are fortified foods and supplements. Some fermented foods and algae are sometimes described as B12 sources, but the amounts are inconsistent and not dependable [ICMR-NIN]. What a supplement should contain is a question for a doctor, not this page.",
  },
  extra: {
    heading: "How the body takes up B12",
    body:
      "B12 needs stomach acid and a protein called intrinsic factor to be absorbed [WHO]. This is why absorption can fall with age and after some stomach or gut conditions — the amount in food is not the whole picture. Ordinary cooking leaves most of the B12 in food intact [USDA].",
  },
  parameterHeading: "Vitamin B12 and your blood test",
  parameterIntro:
    "A serum vitamin B12 test shows the level circulating in your blood. If you have a lab report, ReadMyReport explains what your result means.",
  parameterLinks: [{ slug: "vitamin-b12", label: "Understand your vitamin B12 result" }],
  parameterSummary: {
    picks: ["Beef liver", "Egg", "Cheese (cheddar)", "Cow's milk"],
    note: "B12 comes almost entirely from animal foods; for vegetarians, dairy and eggs are the main natural sources.",
  },
  faqs: [
    {
      q: "Which foods have the most vitamin B12?",
      a: "Clams and organ meats such as beef and chicken liver are by far the richest, followed by oysters, octopus and oily fish like mackerel [USDA].",
    },
    {
      q: "Can vegetarians get enough vitamin B12 from food?",
      a: "Dairy and eggs are the main natural sources for vegetarians [USDA]. Purely plant foods contain essentially none, so fortified foods and supplements are the other routes [ICMR-NIN].",
    },
    {
      q: "Do any plant foods contain vitamin B12 naturally?",
      a: "No reliable natural plant source exists [ICMR-NIN]. Some fermented foods and algae show B12-like compounds, but the amounts are inconsistent, which is why fortified foods and supplements are used instead.",
    },
    {
      q: "Is there vitamin B12 in milk and curd?",
      a: "Yes, dairy carries small amounts — cow's milk holds about 0.5 µg per 100 g, and cheese rather more [USDA].",
    },
    {
      q: "Does cooking destroy vitamin B12?",
      a: "Ordinary cooking leaves most of the B12 in food intact, though prolonged high heat can reduce it [USDA].",
    },
    {
      q: "Why do vegans need to plan for vitamin B12?",
      a: "Because plant foods are not a dependable natural source, a vegan diet relies on fortified foods or a supplement to cover B12 [ICMR-NIN].",
    },
    {
      q: "What does vitamin B12 do in the body?",
      a: "It is needed to make red blood cells and to keep the nervous system working [WHO].",
    },
  ],
  sources: [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    { label: "WHO", document: "World Health Organization — vitamin B12 and nutritional anaemias", url: "https://www.who.int/" },
  ],
  images: [],
  publishEnv: "production",
  lastReviewed: "2026-09-03",
};
