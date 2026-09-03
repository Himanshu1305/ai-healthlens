import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/calcium.ts — /foods/calcium-rich-foods (FOODS Phase 5).
 *
 * Dairy + plant sources (ragi, sesame, amaranth/drumstick leaves, almonds, tofu).
 * The absorption section is mandatory here (5.2): oxalates in spinach bind calcium
 * and lower absorption [ICMR-NIN] — the detail a listicle misses. No health claim,
 * no dose. Figures cited to USDA / ICMR-NIN (F1).
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;
const I = { body: "ICMR-NIN", detail: "Indian Food Composition Tables 2017" } as const;

export const CALCIUM_HUB: NutrientHub = {
  slug: "calcium-rich-foods",
  nutrient: "Calcium",
  h1: "Calcium-rich foods: what they contain and why calcium matters",
  title: "Calcium-rich foods: content, absorption and sources",
  metaDescription:
    "Calcium-rich foods with per-100g figures from USDA and ICMR-NIN — dairy, ragi, sesame, almonds and greens — plus why oxalates lower calcium absorption.",
  primaryKeyword: "calcium rich foods",
  opening:
    "Calcium is the main mineral in bones and teeth, and it is also needed for muscles and nerves to work [WHO]. This page lists foods by their calcium content and explains why the amount in a food is not the same as the amount your body absorbs [ICMR-NIN].",
  tableHeading: "How much calcium is in common foods",
  tableIntro:
    "Values are milligrams of calcium per 100 g edible portion. Some plant foods sit high on the list but release less of their calcium — the absorption section explains why.",
  foods: [
    { food: "Cheese (parmesan)", per100g: 1180, unit: "mg", type: "Dairy", veg: true, source: U },
    { food: "Sesame seeds (til)", per100g: 975, unit: "mg", type: "Plant", veg: true, source: U, note: "whole" },
    { food: "Cheese (cheddar)", per100g: 720, unit: "mg", type: "Dairy", veg: true, source: U },
    { food: "Chia seeds", per100g: 631, unit: "mg", type: "Plant", veg: true, source: U },
    { food: "Tofu (calcium-set)", per100g: 350, unit: "mg", type: "Plant", veg: true, source: U },
    { food: "Finger millet (ragi)", per100g: 344, unit: "mg", type: "Plant", veg: true, source: I },
    { food: "Almonds", per100g: 269, unit: "mg", type: "Plant", veg: true, source: U },
    { food: "Kale", per100g: 254, unit: "mg", type: "Plant", veg: true, source: U, note: "raw" },
    { food: "Amaranth leaves (chaulai)", per100g: 215, unit: "mg", type: "Plant", veg: true, source: U },
    { food: "Drumstick (moringa) leaves", per100g: 185, unit: "mg", type: "Plant", veg: true, source: I },
    { food: "Dried figs", per100g: 162, unit: "mg", type: "Plant", veg: true, source: U },
    { food: "Cow's milk", per100g: 120, unit: "mg", type: "Dairy", veg: true, source: U },
    { food: "Curd / plain yogurt", per100g: 120, unit: "mg", type: "Dairy", veg: true, source: U },
    { food: "Spinach", per100g: 99, unit: "mg", type: "Plant", veg: true, source: U, note: "raw" },
    { food: "White beans", per100g: 90, unit: "mg", type: "Plant", veg: true, source: U, note: "cooked" },
    { food: "Broccoli", per100g: 47, unit: "mg", type: "Plant", veg: true, source: U, note: "cooked" },
  ],
  absorption: {
    heading: "Why the amount in a food isn't the amount you absorb",
    intro:
      "Two foods with the same calcium on paper can deliver very different amounts to the body, because some plant compounds bind calcium in the gut [ICMR-NIN].",
    points: [
      { text: "Oxalates in spinach and some other greens bind calcium and lower how much is absorbed, so spinach's calcium is far less available than the calcium in dairy or kale [ICMR-NIN]." },
      { text: "Phytates in whole grains and legumes also reduce calcium absorption; soaking, sprouting and fermenting lower phytate content [ICMR-NIN]." },
      { text: "Vitamin D helps the body absorb calcium, which is why the two are often considered together [WHO]." },
    ],
  },
  vegetarian: {
    heading: "Non-dairy and vegan sources",
    body:
      "Beyond dairy, calcium-set tofu, sesame and chia seeds, ragi, almonds, amaranth and drumstick leaves and fortified plant milks all supply calcium [ICMR-NIN, USDA]. Because oxalates and phytates lower absorption from some plants, spreading calcium across several of these foods works better than relying on one.",
  },
  parameterHeading: "Calcium and your blood test",
  parameterIntro:
    "A serum calcium test shows the level in your blood, which is tightly controlled and separate from what is stored in bone. If you have a lab report, ReadMyReport explains what your result means.",
  parameterLinks: [{ slug: "calcium", label: "Understand your calcium result" }],
  parameterSummary: {
    picks: ["Sesame seeds (til)", "Finger millet (ragi)", "Almonds", "Cheese (cheddar)", "Cow's milk"],
    note: "Oxalates in some greens such as spinach bind calcium and lower how much of it is absorbed.",
  },
  faqs: [
    {
      q: "Which foods are highest in calcium?",
      a: "Hard cheeses top the list, followed by sesame and chia seeds, then dairy, ragi and calcium-set tofu [USDA, ICMR-NIN].",
    },
    {
      q: "What are the best non-dairy sources of calcium?",
      a: "Sesame and chia seeds, calcium-set tofu, ragi, almonds and leafy greens such as kale and amaranth leaves [ICMR-NIN, USDA].",
    },
    {
      q: "Does spinach count as a calcium source?",
      a: "Spinach contains calcium, but oxalates in it bind much of that calcium so less is absorbed than from dairy or kale [ICMR-NIN].",
    },
    {
      q: "Is ragi a good source of calcium?",
      a: "Yes. Finger millet (ragi) is one of the richest grains in calcium in Indian composition data [ICMR-NIN].",
    },
    {
      q: "Does vitamin D affect calcium?",
      a: "Yes. Vitamin D helps the body absorb calcium, so the two work together [WHO].",
    },
    {
      q: "Can vegetarians and vegans get enough calcium?",
      a: "Dairy is an easy source for vegetarians, and calcium-set tofu, sesame, ragi, almonds, greens and fortified foods cover vegans [ICMR-NIN, USDA].",
    },
    {
      q: "Why is the calcium in some greens less useful?",
      a: "Oxalates in greens such as spinach reduce how much of their calcium the body can absorb [ICMR-NIN].",
    },
  ],
  sources: [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    { label: "WHO", document: "World Health Organization — calcium and bone health", url: "https://www.who.int/" },
  ],
  images: [],
  publishEnv: "production",
  lastReviewed: "2026-09-03",
};
