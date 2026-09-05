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
import { getFoodHub } from "@/content/foods/data";

interface ParamFoodDef {
  /** The nutrient name as it appears in a food page's table ("Iron", "Vitamin C"). */
  nutrient: string;
  /** Display label for the heading ("iron", "vitamin C"). */
  nutrientLabel: string;
  /**
   * "provide" → foods that provide the nutrient; "mindful" → diet to be aware of;
   * "dietary" → a cited "Dietary factors" note for a non-nutrient parameter whose
   * result responds to diet (glucose, lipids, urea) — OVERNIGHT2 Task 6.
   */
  framing: "provide" | "mindful" | "dietary";
  /** The matching hub, where one exists. */
  hubSlug?: string;
  /** For a "mindful"/"dietary" parameter (no nutrient list), the cited note to show. */
  mindfulNote?: string;
  /**
   * Source the richest foods from the hub's own cited table rather than the food
   * pages (OVERNIGHT2 Task 3). Needed for nutrients no food page covers — e.g.
   * selenium — so the card still reuses ICMR-NIN/USDA figures and never invents one.
   */
  sourceFromHub?: boolean;
  /** An optional cited lead sentence explaining why the nutrient relates here. */
  lead?: string;
  /**
   * A cited note on absorption factors, shown below the food list (GROWTH Task 2).
   * Composition/function facts only — how the body takes up the nutrient — never
   * an instruction to eat or avoid anything.
   */
  absorptionNote?: string;
}

// GROWTH Task 2 — iron absorption factors, cited. Non-haem (plant) iron is taken
// up less readily than haem (animal) iron; vitamin C in the same meal improves
// non-haem uptake, while tea, coffee and calcium reduce it. Information about the
// nutrient, not dietary advice.
const IRON_ABSORPTION =
  "The body absorbs iron from meat, fish and poultry (haem iron) more readily than iron from plant foods (non-haem iron). Vitamin C eaten in the same meal improves uptake of non-haem iron, while tea, coffee and calcium-rich foods reduce it [ICMR-NIN, 2020; WHO, 2020].";

const PARAM_FOOD: Record<string, ParamFoodDef> = {
  // Iron studies — all relate to iron.
  "serum-iron": { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  ferritin: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  tibc: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  uibc: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  transferrin: { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  "transferrin-saturation": { nutrient: "Iron", nutrientLabel: "iron", framing: "provide", hubSlug: "iron-rich-foods", absorptionNote: IRON_ABSORPTION },
  // Vitamins / minerals with a real dietary source. hubSlug wired now that the
  // OVERNIGHT2 Task 2 hubs exist (folate, vitamin C/A, potassium, zinc, selenium).
  folate: { nutrient: "Folate", nutrientLabel: "folate", framing: "provide", hubSlug: "folate-rich-foods" },
  "vitamin-c": { nutrient: "Vitamin C", nutrientLabel: "vitamin C", framing: "provide", hubSlug: "vitamin-c-rich-foods" },
  "vitamin-a": { nutrient: "Vitamin A", nutrientLabel: "vitamin A", framing: "provide", hubSlug: "vitamin-a-rich-foods" },
  "vitamin-e": { nutrient: "Vitamin E", nutrientLabel: "vitamin E", framing: "provide" },
  potassium: { nutrient: "Potassium", nutrientLabel: "potassium", framing: "provide", hubSlug: "potassium-rich-foods" },
  zinc: { nutrient: "Zinc", nutrientLabel: "zinc", framing: "provide", hubSlug: "zinc-rich-foods" },
  phosphorus: { nutrient: "Phosphorus", nutrientLabel: "phosphorus", framing: "provide" },
  // Selenium and the thyroid tests — selenium is a component of the enzymes that
  // activate thyroid hormone, a cited physiological link (not advice). No food page
  // carries selenium, so the card sources the richest 4 from the selenium hub table.
  selenium: {
    nutrient: "Selenium",
    nutrientLabel: "selenium",
    framing: "provide",
    hubSlug: "selenium-rich-foods",
    sourceFromHub: true,
    lead: "Selenium is a component of several of the body's antioxidant and thyroid-hormone enzymes [NIH ODS].",
  },
  ...Object.fromEntries(
    ["tsh", "total-t3", "total-t4", "free-t3-ft3", "free-t4-ft4", "reverse-t3"].map((slug) => [
      slug,
      {
        nutrient: "Selenium",
        nutrientLabel: "selenium",
        framing: "provide" as const,
        hubSlug: "selenium-rich-foods",
        sourceFromHub: true,
        lead: "Selenium is a component of the deiodinase enzymes that convert thyroid hormone to its active form, so it has a documented role in thyroid physiology [NIH ODS]. Iodine is the other key nutrient the thyroid depends on [WHO].",
      },
    ]),
  ),
  // OVERNIGHT2 Task 6 — non-nutrient parameters whose result responds to diet.
  // A cited "Dietary factors" note, framed as information (never "eat X to fix").
  "fasting-glucose": {
    nutrient: "",
    nutrientLabel: "blood glucose",
    framing: "dietary",
    hubSlug: "fibre-rich-foods",
    mindfulNote:
      "Foods differ in how quickly they raise blood sugar. Slower-digesting foods — whole grains, legumes and most vegetables — raise it more gently, and dietary fibre slows the rise further [ADA, 2024; RSSDI, 2022]. This page explains what the number means; any change to your diet is a conversation for you and your doctor.",
  },
  hba1c: {
    nutrient: "",
    nutrientLabel: "blood glucose",
    framing: "dietary",
    hubSlug: "fibre-rich-foods",
    mindfulNote:
      "HbA1c reflects average blood sugar over about three months. Slower-digesting, higher-fibre foods raise blood sugar more gently than refined carbohydrate [ADA, 2024; RSSDI, 2022]. This page explains what the number means; any change to your diet is a conversation for you and your doctor.",
  },
  "total-cholesterol": {
    nutrient: "",
    nutrientLabel: "cholesterol",
    framing: "dietary",
    hubSlug: "fibre-rich-foods",
    mindfulNote:
      "Saturated fat and trans fat in the diet tend to raise LDL cholesterol, while soluble fibre is linked with lower LDL [ICMR-NIN, 2020; WHO, 2023]. This page explains what the number means; any change to your diet is a conversation for you and your doctor.",
  },
  "ldl-cholesterol": {
    nutrient: "",
    nutrientLabel: "LDL cholesterol",
    framing: "dietary",
    hubSlug: "fibre-rich-foods",
    mindfulNote:
      "Saturated fat and trans fat in the diet tend to raise LDL cholesterol, while soluble fibre is linked with lower LDL [ICMR-NIN, 2020; WHO, 2023]. This page explains what the number means; any change to your diet is a conversation for you and your doctor.",
  },
  triglycerides: {
    nutrient: "",
    nutrientLabel: "triglycerides",
    framing: "dietary",
    hubSlug: "omega-3-rich-foods",
    mindfulNote:
      "Triglycerides respond to diet: refined carbohydrate and alcohol tend to raise them, while omega-3 fats are linked with lower triglycerides [ICMR-NIN, 2020]. This page explains what the number means; any change to your diet is a conversation for you and your doctor.",
  },
  urea: {
    nutrient: "",
    nutrientLabel: "urea",
    framing: "dietary",
    hubSlug: "protein-rich-foods",
    mindfulNote:
      "Urea is a waste product the kidneys clear. A high-protein diet raises how much urea the body makes, and being well hydrated affects the reading [NICE, 2021]. These are context for the number, not a reason to change your diet without your doctor.",
  },
  creatinine: {
    nutrient: "",
    nutrientLabel: "creatinine",
    framing: "dietary",
    hubSlug: "protein-rich-foods",
    mindfulNote:
      "Creatinine reflects muscle turnover and how the kidneys clear it. A large meat (protein) intake and dehydration can nudge the reading up [NICE, 2021]. These are context for the number, not a reason to change your diet without your doctor.",
  },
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
  framing: "provide" | "mindful" | "dietary";
  heading: string;
  nutrientLabel: string;
  hubSlug?: string;
  foods: ParameterFood[];
  mindfulNote?: string;
  /** Cited lead sentence shown above the food list (thyroid ↔ selenium etc.). */
  lead?: string;
  /** Cited note on absorption factors, shown below the food list (GROWTH Task 2). */
  absorptionNote?: string;
  /** Lower-case hub nutrient for the "See X-rich foods →" link on a dietary note. */
  hubLabel?: string;
}

/** The food section for a parameter, or null when it has no mapped food connection. */
export function parameterFoodSection(parameterSlug: string): ParameterFoodSection | null {
  const def = PARAM_FOOD[parameterSlug];
  if (!def) return null;

  if (def.framing === "mindful" || def.framing === "dietary") {
    const hubLabel = def.hubSlug ? getFoodHub(def.hubSlug)?.nutrient.toLowerCase() : undefined;
    return {
      framing: def.framing,
      heading: def.framing === "dietary" ? "Dietary factors" : "Foods to be mindful of",
      nutrientLabel: def.nutrientLabel,
      mindfulNote: def.mindfulNote,
      hubSlug: def.hubSlug,
      ...(hubLabel ? { hubLabel } : {}),
      foods: [],
    };
  }

  const key = def.nutrient.toLowerCase();
  const foods: ParameterFood[] = [];

  if (def.sourceFromHub && def.hubSlug) {
    // Reuse the hub's own cited table (for nutrients no food page covers, e.g.
    // selenium). Link a food to its page only when one exists — no dead links.
    const hub = getFoodHub(def.hubSlug);
    const pageSlug = new Map(publishedFoodPages().map((p) => [p.name.toLowerCase(), p.slug]));
    for (const f of hub?.foods ?? []) {
      foods.push({ name: f.food, slug: pageSlug.get(f.food.toLowerCase()) ?? "", per100g: f.per100g, unit: f.unit, source: f.source.body });
    }
  } else {
    // Pick the richest 4 food pages that carry this nutrient — real, cited figures.
    for (const p of publishedFoodPages()) {
      const row = p.nutrients.find((n) => n.nutrient.toLowerCase() === key);
      if (row) foods.push({ name: p.name, slug: p.slug, per100g: row.per100g, unit: row.unit, source: row.source.body });
    }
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
    ...(def.lead ? { lead: def.lead } : {}),
    ...(def.absorptionNote ? { absorptionNote: def.absorptionNote } : {}),
  };
}
