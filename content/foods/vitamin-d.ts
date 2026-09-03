import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/vitamin-d.ts — /foods/vitamin-d-rich-foods (FOODS Phase 4).
 *
 * Few foods carry much vitamin D; oily fish lead, and the vegetarian routes
 * (UV-exposed mushrooms, fortified milk/cereals, egg yolk) get a full section
 * (4.2 — 40k+/mo on their own). Sunlight is stated as FACT, never as advice with a
 * duration (4.3 / F4). No supplement dose. Figures cited to USDA / ICMR-NIN (F1).
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;

export const VITAMIN_D_HUB: NutrientHub = {
  slug: "vitamin-d-rich-foods",
  nutrient: "Vitamin D",
  h1: "Vitamin D-rich foods: what they contain and where it comes from",
  title: "Vitamin D-rich foods: sources, sunlight and content",
  metaDescription:
    "Vitamin D-rich foods with per-100g figures from USDA and ICMR-NIN — oily fish, UV mushrooms, egg yolk, fortified milk — plus sunlight, the main source.",
  primaryKeyword: "vitamin d rich foods",
  opening:
    "Vitamin D helps the body absorb calcium and keep bones healthy [WHO]. Few foods contain much of it naturally, and for most people sunlight — not food — is the largest source [ICMR-NIN].",
  tableHeading: "How much vitamin D is in common foods",
  tableIntro:
    "Values are micrograms (µg) of vitamin D per 100 g edible portion. Oily fish sit far above other foods.",
  foods: [
    { food: "Cod liver oil", per100g: 250.0, unit: "µg", type: "Animal", source: U },
    { food: "Trout", per100g: 16.0, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Salmon", per100g: 14.2, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Mackerel", per100g: 13.8, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Mushrooms, UV-exposed", per100g: 10.0, unit: "µg", type: "Plant", veg: true, source: U },
    { food: "Egg yolk", per100g: 5.4, unit: "µg", type: "Animal", source: U },
    { food: "Sardines", per100g: 4.8, unit: "µg", type: "Animal", source: U, note: "canned" },
    { food: "Egg (whole)", per100g: 2.0, unit: "µg", type: "Animal", source: U },
    { food: "Tuna", per100g: 1.7, unit: "µg", type: "Animal", source: U, note: "canned" },
    { food: "Fortified milk", per100g: 1.2, unit: "µg", type: "Dairy", veg: true, source: U, note: "fortified" },
    { food: "Beef liver", per100g: 1.2, unit: "µg", type: "Animal", source: U, note: "cooked" },
    { food: "Cheese", per100g: 0.6, unit: "µg", type: "Dairy", veg: true, source: U },
    { food: "Mushrooms (unexposed)", per100g: 0.2, unit: "µg", type: "Plant", veg: true, source: U, note: "raw" },
    { food: "Cow's milk (plain)", per100g: 0.1, unit: "µg", type: "Dairy", veg: true, source: U },
  ],
  vegetarian: {
    heading: "Vegetarian and vegan sources",
    body:
      "The richest natural sources are oily fish, so a vegetarian diet leans on a shorter list. Mushrooms exposed to UV light are the standout plant source and can carry as much as some fish [USDA]. Fortified milk and fortified breakfast cereals have vitamin D added, and egg yolk supplies some for those who eat eggs [ICMR-NIN, USDA]. Most everyday plant foods contain little or none, which is why fortified foods and — where a doctor advises — supplements fill the gap. What a supplement should contain is a question for a doctor, not this page.",
  },
  extra: {
    heading: "Sunlight, the main source for most people",
    body:
      "The skin makes vitamin D when it is exposed to UVB in sunlight, and for most people this is the largest source — larger than food [WHO, ICMR-NIN]. How much the skin makes depends on latitude, season, time of day, skin tone and how much skin is uncovered [ICMR-NIN]. In low-sunlight countries and seasons, food and fortified products matter more.",
  },
  parameterHeading: "Vitamin D and your blood test",
  parameterIntro:
    "A 25-hydroxy vitamin D test shows the level circulating in your blood. If you have a lab report, ReadMyReport explains what your result means.",
  parameterLinks: [{ slug: "vitamin-d-25-oh", label: "Understand your vitamin D result" }],
  parameterSummary: {
    picks: ["Salmon", "Mackerel", "Mushrooms, UV-exposed", "Egg yolk", "Fortified milk"],
    note: "Few foods carry much vitamin D; for most people, sunlight is the largest source.",
  },
  faqs: [
    {
      q: "Which foods are highest in vitamin D?",
      a: "Cod liver oil is the richest by far, followed by oily fish such as trout, salmon and mackerel [USDA].",
    },
    {
      q: "What are the vegetarian sources of vitamin D?",
      a: "UV-exposed mushrooms, fortified milk and cereals, and egg yolk for those who eat eggs are the main vegetarian sources [ICMR-NIN, USDA].",
    },
    {
      q: "Can you get vitamin D from sunlight?",
      a: "Yes. The skin makes vitamin D from the UVB in sunlight, and for most people this is the main source [WHO, ICMR-NIN].",
    },
    {
      q: "Do mushrooms contain vitamin D?",
      a: "Mushrooms exposed to UV light contain meaningful amounts, while ordinary mushrooms grown in the dark have very little [USDA].",
    },
    {
      q: "Is there vitamin D in milk?",
      a: "Plain milk has very little, but fortified milk has vitamin D added during processing [USDA].",
    },
    {
      q: "Why is vitamin D hard to get from a vegetarian diet?",
      a: "Because the richest natural sources are oily fish, a vegetarian diet relies on UV-exposed mushrooms, fortified foods and egg yolk instead [ICMR-NIN].",
    },
    {
      q: "What does vitamin D do in the body?",
      a: "It helps the body absorb calcium and supports healthy bones [WHO].",
    },
  ],
  sources: [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    { label: "WHO", document: "World Health Organization — vitamin D and bone health", url: "https://www.who.int/" },
  ],
  images: [],
  publishEnv: "production",
  lastReviewed: "2026-09-03",
};
