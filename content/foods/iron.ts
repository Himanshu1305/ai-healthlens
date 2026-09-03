import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/iron.ts — /foods/iron-rich-foods (FOODS Phase 2).
 *
 * Every per-100g figure is cited to USDA FoodData Central (U) or the ICMR-NIN
 * Indian Food Composition Tables 2017 (I). Composition + function only — no health
 * claims (F2), no hedge (F3), no dose (F4). Absorption is stated where citable (F5).
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;
const I = { body: "ICMR-NIN", detail: "Indian Food Composition Tables 2017" } as const;

export const IRON_HUB: NutrientHub = {
  slug: "iron-rich-foods",
  nutrient: "Iron",
  h1: "Iron-rich foods: what they contain and why iron matters",
  title: "Iron-rich foods: content, absorption and sources",
  metaDescription:
    "Iron-rich foods with per-100g figures from USDA and ICMR-NIN, from spinach and ragi to liver and seeds — plus what helps and hinders iron absorption.",
  primaryKeyword: "iron rich foods",
  opening:
    "Iron is needed to make haemoglobin, the protein in red blood cells that carries oxygen around your body [WHO]. This page lists foods by their iron content, using published composition data — and explains why how much iron a food contains is only half the story.",
  tableHeading: "How much iron is in common foods",
  tableIntro:
    "Values are milligrams of iron per 100 g edible portion. Type marks whether the iron is heme (from animal foods, absorbed more readily) or non-heme (from plants).",
  foods: [
    // Animal (heme) — USDA, cooked portions.
    { food: "Clams", per100g: 28.0, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Chicken liver", per100g: 11.6, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Oysters", per100g: 9.2, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Beef liver", per100g: 6.5, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Sardines", per100g: 2.9, unit: "mg", type: "Heme", source: U, note: "canned" },
    { food: "Lean beef", per100g: 2.7, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Lamb / mutton", per100g: 1.9, unit: "mg", type: "Heme", source: U, note: "cooked" },
    { food: "Egg", per100g: 1.8, unit: "mg", type: "Heme", source: U, note: "whole" },
    // Plant (non-heme) — seeds, nuts, legumes, grains, greens, fruit.
    { food: "Sesame seeds", per100g: 14.6, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Dark chocolate (70–85%)", per100g: 11.9, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Pumpkin seeds", per100g: 8.8, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Amaranth grain (rajgira)", per100g: 7.6, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Cashew nuts", per100g: 6.7, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Pearl millet (bajra)", per100g: 6.4, unit: "mg", type: "Non-heme", veg: true, source: I },
    { food: "Soybeans", per100g: 5.1, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
    { food: "Finger millet (ragi)", per100g: 4.6, unit: "mg", type: "Non-heme", veg: true, source: I },
    { food: "Peanuts", per100g: 4.6, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Drumstick (moringa) leaves", per100g: 4.0, unit: "mg", type: "Non-heme", veg: true, source: I },
    { food: "Almonds", per100g: 3.7, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Lentils (masoor)", per100g: 3.3, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
    { food: "Chickpeas (chana)", per100g: 2.9, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
    { food: "Kidney beans (rajma)", per100g: 2.9, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
    { food: "Spinach", per100g: 2.7, unit: "mg", type: "Non-heme", veg: true, source: U, note: "raw" },
    { food: "Dried apricots", per100g: 2.7, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Tofu (firm)", per100g: 2.7, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Amaranth leaves (chaulai)", per100g: 2.3, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Raisins", per100g: 1.9, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Quinoa", per100g: 1.5, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
    { food: "Kale", per100g: 1.5, unit: "mg", type: "Non-heme", veg: true, source: U, note: "raw" },
    { food: "Dates", per100g: 0.9, unit: "mg", type: "Non-heme", veg: true, source: U },
    { food: "Broccoli", per100g: 0.7, unit: "mg", type: "Non-heme", veg: true, source: U, note: "cooked" },
  ],
  vegetarian: {
    heading: "Vegetarian and vegan sources",
    body:
      "The richest plant sources are seeds (sesame, pumpkin), millets (bajra, ragi), legumes (soybeans, lentils, chickpeas, rajma), nuts and dark leafy greens. All of these carry non-heme iron, which the body absorbs less efficiently than the heme iron in animal foods [ICMR-NIN]. That is why the amount in the table is only part of the picture — the next section covers what changes how much of it your body takes up.",
  },
  absorption: {
    heading: "What affects how much iron your body absorbs",
    intro:
      "How much iron a food contains is only half the story; how much crosses from the gut into the blood matters just as much. Heme iron (animal foods) is absorbed more readily than non-heme iron (plants) [WHO].",
    points: [
      { text: "Vitamin C eaten in the same meal markedly improves the absorption of non-heme iron from plants — for example a squeeze of lemon or amla with a lentil meal [ICMR-NIN]." },
      { text: "Tannins in tea and coffee, taken with or soon after a meal, reduce non-heme iron absorption [WHO]." },
      { text: "Phytates in whole grains and legumes bind iron and lower its absorption; soaking, sprouting and fermenting reduce phytate content [ICMR-NIN]." },
      { text: "Calcium competes with iron for absorption when both are eaten together [USDA]." },
    ],
  },
  parameterHeading: "Iron and your blood test",
  parameterIntro:
    "Iron status shows up in several tests — haemoglobin, serum ferritin, serum iron and transferrin saturation. If you have a lab report, ReadMyReport explains what each of these means for you.",
  parameterLinks: [{ slug: "hemoglobin", label: "Understand your haemoglobin result" }],
  parameterSummary: {
    picks: ["Sesame seeds", "Pumpkin seeds", "Lentils (masoor)", "Spinach"],
    note: "How much of this iron your body absorbs depends on what you eat alongside it — vitamin C helps, while tea and coffee reduce it.",
  },
  faqs: [
    {
      q: "Which foods have the most iron?",
      a: "By weight, clams, organ meats (chicken and beef liver) and oysters are the highest heme sources, and sesame seeds, dark chocolate and pumpkin seeds are among the highest plant sources [USDA].",
    },
    {
      q: "What are the best vegetarian sources of iron?",
      a: "Sesame and pumpkin seeds, soybeans and other legumes, millets such as bajra and ragi, nuts and dark leafy greens are the leading plant sources [ICMR-NIN, USDA]. Their iron is non-heme, so absorption depends on the rest of the meal.",
    },
    {
      q: "Does drinking tea affect iron absorption?",
      a: "Yes. Tannins in tea and coffee reduce how much non-heme iron the body absorbs when taken with a meal, so a gap between the meal and the drink helps [WHO].",
    },
    {
      q: "How much iron does an adult need per day?",
      a: "The ICMR-NIN recommended dietary allowance for iron is about 11 mg for an adult man and 15 mg for an adult woman of reproductive age, and higher in pregnancy [ICMR-NIN].",
    },
    {
      q: "Can you get too much iron from food?",
      a: "For most healthy people, getting too much iron from food alone is uncommon [WHO]. Iron from supplements is a different matter and is a question for a doctor.",
    },
    {
      q: "Which fruits contain iron?",
      a: "Fresh fruit is generally low in iron, but dried fruit is more concentrated — dried apricots and raisins carry a few milligrams per 100 g [USDA]. Vitamin-C-rich fruit also helps you absorb iron from other foods.",
    },
    {
      q: "Do millets like ragi and bajra contain iron?",
      a: "Yes. Pearl millet (bajra) and finger millet (ragi) are among the more iron-containing grains in Indian composition data [ICMR-NIN]; soaking and fermenting them lowers phytates and improves absorption.",
    },
  ],
  sources: [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    { label: "WHO", document: "World Health Organization — iron and nutritional anaemias", url: "https://www.who.int/" },
    { label: "ICMR-NIN RDA", document: "Nutrient Requirements for Indians, 2020 (RDA/EAR)", url: "https://www.nin.res.in/" },
  ],
  images: [],
  publishEnv: "production",
  lastReviewed: "2026-09-03",
};
