/**
 * lib/seo/ctr-titles.ts — search-matched <title> and meta description builders.
 *
 * Why: Search Console (Oct 2026 – Jan 2027) shows many pages ranking 3–10
 * with 0 clicks. People search "mchc meaning in tamil", "coconut calories",
 * "foods high in zinc", "b12 normal range"; our titles said "Kiwi: nutrition
 * facts and related lab tests" or only the native-script heading. These
 * builders put the searcher's words (and real numbers from our own cited
 * data) at the front. On-page H1s and body copy are unchanged.
 *
 * Safety: titles describe what a test or food is — never a diagnosis,
 * "you have", a medicine or a dose. Every number comes from the page's own
 * cited data.
 */
import type { FoodPage } from "@/content/foods/food-page-types";
import type { NutrientHub } from "@/content/foods/types";

const DESC_MAX = 155;

/** Trim to a word boundary and add an ellipsis when over `max`. */
export function clip(text: string, max = DESC_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[,;:—–-]\s*$/, "")}…`;
}

/** 3.33 → "3.3", 354 → "354", 0.046 → "0.05". */
export function num(n: number): string {
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) return String(Math.round(n * 10) / 10).replace(/\.0$/, "");
  return String(Math.round(n * 100) / 100).replace(/\.?0+$/, "");
}

/** One decimal at most, for titles: 3.33 → "3.3", 20.5 → "20.5", 354 → "354". */
export function num1(n: number): string {
  return n >= 100 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
}

/** USDA's long labels → the words people use ("Total lipid (fat)" → "fat"). */
export function nutrientLabel(raw: string): string {
  const t = raw.replace(/,\s*(by difference|total dietary|total)$/i, "").trim();
  if (/^total lipid/i.test(t) || /^total fat$/i.test(t)) return "fat";
  if (/fib(er|re)/i.test(t)) return "fibre";
  if (/^carbohydrate/i.test(t)) return "carbs";
  return /^(vitamin|omega)/i.test(t) ? t.replace(/^vitamin/i, "vitamin") : t.toLowerCase();
}

/** "Oysters, eastern" → "Oysters" */
function foodLabel(raw: string): string {
  return raw.split(",")[0].trim();
}

function amount(per100g: number, unit: string): string {
  return unit === "kcal" ? `${num(per100g)} kcal` : `${num(per100g)} ${unit}`;
}

// ---------------------------------------------------------------- foods

/** "Coconut Nutrition per 100g: 354 Calories, 3.3g Protein" */
export function foodPageTitle(p: FoodPage): string {
  const energy = p.nutrients.find((n) => /^energy$/i.test(n.nutrient) && n.unit === "kcal");
  const protein = p.nutrients.find((n) => /^protein$/i.test(n.nutrient));
  const parts: string[] = [];
  if (energy) parts.push(`${num1(energy.per100g)} Calories`);
  if (protein) parts.push(`${num1(protein.per100g)}${protein.unit} Protein`);
  const title = parts.length
    ? `${p.name} Nutrition per 100g: ${parts.join(", ")}`
    : `${p.name} Nutrition Facts per 100g`;
  return title.length <= 70 ? title : `${p.name} Nutrition Facts per 100g`;
}

/** "Coconut per 100g: 354 kcal, 3.3 g protein, 33.5 g total fat… Figures from USDA / ICMR-NIN…" */
export function foodPageDescription(p: FoodPage): string {
  const figures = p.nutrients
    .slice(0, 4)
    .map((n) => `${amount(n.per100g, n.unit)} ${/^energy$/i.test(n.nutrient) ? "" : nutrientLabel(n.nutrient)}`.trim());
  const bodies = Array.from(new Set(p.nutrients.map((n) => String((n.source as { body?: string }).body ?? "")).filter(Boolean)));
  const src = bodies.length ? ` Figures from ${bodies.join(" and ")}` : "";
  const tests = p.parameterLinks.slice(0, 2).map((l) => l.parameterLabel);
  const link = tests.length ? `, plus how it links to your ${tests.join(" and ")} ${tests.length > 1 ? "tests" : "test"}.` : ".";
  return clip(`${p.name} per 100g: ${figures.join(", ")}.${src}${link}`);
}

/** "Foods High in Zinc: Top 30 Sources per 100g" (≤ 60). */
export function hubTitle(h: NutrientHub): string {
  const n = h.foods.length;
  const t = `Foods High in ${h.nutrient}: Top ${n} Sources per 100g`;
  if (t.length <= 60) return t;
  const short = `Foods High in ${h.nutrient}: Top Sources per 100g`;
  return short.length <= 60 ? short : h.title;
}

/** "Oysters (78.6 mg), wheat germ (16.7 mg), watermelon seeds… Veg options: … per 100g, from USDA and ICMR-NIN." */
export function hubDescription(h: NutrientHub): string {
  const top = [...h.foods].sort((a, b) => b.per100g - a.per100g);
  const list = top.slice(0, 3).map((f) => `${foodLabel(f.food)} (${num(f.per100g)} ${f.unit})`).join(", ");
  const veg = top.filter((f) => f.veg).slice(0, 2).map((f) => foodLabel(f.food).toLowerCase());
  const vegPart = veg.length ? ` Top veg picks: ${veg.join(", ")}.` : "";
  return clip(`Highest in ${h.nutrient} per 100g: ${list}.${vegPart} Full list with USDA and ICMR-NIN figures.`);
}

// ---------------------------------------------------------- understand

/** "Understanding your Vitamin B12 results" → "Vitamin B12 Normal Range: What High or Low Results Mean" */
export function understandTitle(original: string): string {
  const m = /^Understanding your (.+?) results$/i.exec(original.trim());
  if (!m) return original;
  const t = `${m[1]} Normal Range: What High or Low Results Mean`;
  return t.length <= 62 ? t : `${m[1]} Test: Normal Range Explained`;
}

// ------------------------------------------------- native-language pages

const INDIAN_NAMES: Record<string, string> = {
  te: "Telugu", ta: "Tamil", kn: "Kannada", ml: "Malayalam", bn: "Bengali",
};

/**
 * Title for a native-language parameter page, in the words people search:
 * "MCHC Meaning in Tamil: Normal Range, High & Low", "MCV: qué significa,
 * valores normales", "Neutrophils Test in Hindi: Kya Hota Hai, Normal Range".
 */
export function langParamTitle(lang: string, testName: string, h1: string): string {
  const name = testName.trim();
  switch (lang) {
    case "hi":
      return `${name} Test in Hindi: Kya Hota Hai, Normal Range`;
    case "es":
      return `${name}: qué significa, valores normales, alto y bajo`;
    case "pt":
      return `${name}: o que significa e valores de referência`;
    case "ar":
      return `${name}: ماذا يعني التحليل والمعدل الطبيعي`;
    default: {
      const l = INDIAN_NAMES[lang];
      return l ? `${name} Meaning in ${l}: Normal Range, High & Low` : `${h1} — ${name}`;
    }
  }
}

/** Native description with the searched English phrase in front for Indian languages. */
export function langParamDescription(lang: string, testName: string, native: string): string {
  const name = testName.trim();
  if (lang === "es") return clip(`${name}: valores normales y qué significa. ${native}`, 170);
  if (lang === "pt") return clip(`${name}: valores de referência e o que significa. ${native}`, 170);
  const l = lang === "hi" ? "Hindi" : INDIAN_NAMES[lang];
  if (!l) return native;
  return clip(`${testName.trim()} meaning in ${l} and normal range: ${native}`, 170);
}
