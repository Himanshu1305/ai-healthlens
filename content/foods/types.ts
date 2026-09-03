/**
 * content/foods/types.ts — the nutrient-hub content type (FOODS session).
 *
 * A nutrient hub (e.g. /foods/iron-rich-foods) is a public, SEO/AEO marketing
 * page. It is DISTINCT from a parameter page: it carries a per-food composition
 * table where EVERY figure is cited (F1) to ICMR-NIN or USDA, an absorption
 * section (F5), a vegetarian section, a conversion link to the matching parameter
 * page (F9 — no keyword overlap), and ≥6 FAQ pairs. No health claims — composition
 * and function only (F2). Validation lives in `validateHub` (data.ts), enforced by
 * scripts/verify-content.ts.
 */
import type { Source } from "@/content/parameters/types";

/** One row of the composition table. `per100g` MUST carry a real cited source. */
export interface FoodRow {
  /** The food, as a reader searches it ("Spinach", "Ragi (finger millet)"). */
  food: string;
  /** Amount of the nutrient per 100 g edible portion. */
  per100g: number;
  /** Unit of the nutrient value ("mg", "µg", "IU"). */
  unit: string;
  /** Optional classification shown in the table (iron: "Heme" / "Non-heme"). */
  type?: string;
  /** Whether the food is a plant source (drives the vegetarian filter). */
  veg?: boolean;
  /** REQUIRED citation for this exact figure (ICMR-NIN or USDA). */
  source: Source;
  /** Optional short qualifier ("cooked", "dry", "fortified"). */
  note?: string;
}

/** A cited factual point in the absorption / physiology section (F5). */
export interface CitedPoint {
  /** Plain text; MUST carry an inline [Body, year] marker (function/absorption). */
  text: string;
}

/** A food image — Wikimedia Commons only, CC-licensed, attributed on the page (F6). */
export interface FoodImage {
  src: string;
  /** Meaningful description of the food, never "image of spinach" (F6). */
  alt: string;
  /** The author/attribution string rendered on the page. */
  credit: string;
  /** e.g. "CC BY-SA 4.0". */
  licenceName: string;
  /** Absolute https URL to the licence deed. */
  licenceUrl: string;
  /** Absolute https URL to the Commons file page. */
  sourceUrl: string;
}

export interface FoodFaq {
  q: string;
  /** May carry inline [Body, year] markers where it states a figure. */
  a: string;
}

/** A full source entry rendered in the Sources section. */
export interface HubSource {
  label: string;
  document: string;
  url: string;
}

export interface ParameterLink {
  slug: string;
  label: string;
}

/**
 * The prominent food card shown on the MATCHING parameter page (FOODS Phase 6).
 * `picks` names 3–5 foods that MUST exist in the hub's `foods` array — the card
 * reuses their already-cited figures, so no new number is ever introduced. `note`
 * is a one-line, figure-free framing ("How much your body absorbs depends on what
 * you eat alongside them.") — it states composition, never advice (F2/6.4).
 */
export interface ParameterSummary {
  /** 3–5 food names, each must match a FoodRow.food in this hub. */
  picks: string[];
  /** A short, figure-free framing sentence (no "eat X", no dose). */
  note: string;
}

export interface NutrientHub {
  /** Matches the search query exactly ("iron-rich-foods"). */
  slug: string;
  /** The nutrient ("Iron", "Vitamin B12"). */
  nutrient: string;
  h1: string;
  /** <title> — MUST be ≤ 60 characters (F7). */
  title: string;
  /** Meta description — MUST be 120–155 characters (F7). */
  metaDescription: string;
  /** The primary keyword this hub targets ("iron rich foods"). */
  primaryKeyword: string;
  /** 2–3 sentence opening; states function, cited (no fluff). */
  opening: string;
  /** Intro line above the composition table. */
  tableHeading: string;
  tableIntro: string;
  /** The composition table — ≥ 25 rows for the main nutrients. */
  foods: FoodRow[];
  /** F5 — the absorption / bioavailability section (mandatory for iron, calcium). */
  absorption?: { heading: string; intro: string; points: CitedPoint[] };
  /** The vegetarian / vegan section (required on iron, B12, D). */
  vegetarian?: { heading: string; body: string };
  /** Optional extra section (e.g. sunlight for vitamin D) — cited. */
  extra?: { heading: string; body: string };
  /** The conversion section text + links to the matching parameter page(s) (≥1). */
  parameterHeading: string;
  parameterIntro: string;
  parameterLinks: ParameterLink[];
  /** The prominent card shown on the matching parameter page (Phase 6). */
  parameterSummary?: ParameterSummary;
  /** ≥ 6 FAQ pairs (F8 FAQPage; spec minimum). */
  faqs: FoodFaq[];
  /** Full, verified source list. */
  sources: HubSource[];
  /** Wikimedia images, or [] when no suitable free image was verified (F6). */
  images: FoodImage[];
  publishEnv?: "staging" | "production";
  lastReviewed: string;
}
