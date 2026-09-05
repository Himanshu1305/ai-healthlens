/**
 * content/foods/food-mesh.ts — the CANONICAL nutrient → lab-parameter mesh and the
 * food list (BIGBATCH Part B). The generation script uses this so a food page never
 * INVENTS a food↔parameter connection: the parameter links are built from THIS map
 * (real slugs, cited function facts), not from the model. Gemini only fills the
 * nutrition table figures and the FAQ prose.
 *
 * `fact` is a FUNCTION statement (what the nutrient does), cited to WHO — never a
 * health claim, never an instruction to eat (G2).
 */
export interface NutrientMeshEntry {
  parameterSlug: string;
  parameterLabel: string;
  hubSlug?: string;
  fact: string;
}

/** Nutrient (lower-case key) → the parameter/hub it relates to + the cited fact. */
export const NUTRIENT_MESH: Record<string, NutrientMeshEntry> = {
  iron: {
    parameterSlug: "hemoglobin",
    parameterLabel: "Haemoglobin",
    hubSlug: "iron-rich-foods",
    fact: "Iron is needed to make haemoglobin, the protein in red blood cells that carries oxygen around the body [WHO].",
  },
  "vitamin b12": {
    parameterSlug: "vitamin-b12",
    parameterLabel: "Vitamin B12",
    hubSlug: "vitamin-b12-rich-foods",
    fact: "Vitamin B12 is needed to make red blood cells and to keep the nervous system working [WHO].",
  },
  "vitamin d": {
    parameterSlug: "vitamin-d-25-oh",
    parameterLabel: "Vitamin D",
    hubSlug: "vitamin-d-rich-foods",
    fact: "Vitamin D helps the body absorb calcium and keep bones healthy [WHO].",
  },
  calcium: {
    parameterSlug: "calcium",
    parameterLabel: "Calcium",
    hubSlug: "calcium-rich-foods",
    fact: "Calcium is the main mineral in bones and teeth, and is also needed for muscles and nerves [WHO].",
  },
  magnesium: {
    parameterSlug: "magnesium",
    parameterLabel: "Magnesium",
    hubSlug: "magnesium-rich-foods",
    fact: "Magnesium supports muscle and nerve function and helps build bone [WHO].",
  },
  "vitamin c": {
    parameterSlug: "vitamin-c",
    parameterLabel: "Vitamin C",
    hubSlug: "vitamin-c-rich-foods",
    fact: "Vitamin C supports the immune system and helps the body absorb non-heme iron from plant foods [WHO].",
  },
  folate: {
    parameterSlug: "folate",
    parameterLabel: "Folate",
    hubSlug: "folate-rich-foods",
    fact: "Folate is needed to make and repair DNA and to form red blood cells [WHO].",
  },
  potassium: {
    parameterSlug: "potassium",
    parameterLabel: "Potassium",
    hubSlug: "potassium-rich-foods",
    fact: "Potassium helps nerves and muscles work and helps balance the body's fluids [WHO].",
  },
  "vitamin a": {
    parameterSlug: "vitamin-a",
    parameterLabel: "Vitamin A",
    hubSlug: "vitamin-a-rich-foods",
    fact: "Vitamin A supports vision, the immune system and the health of skin [WHO].",
  },
  "vitamin e": {
    parameterSlug: "vitamin-e",
    parameterLabel: "Vitamin E",
    fact: "Vitamin E is an antioxidant that helps protect cells from damage [WHO].",
  },
  zinc: {
    parameterSlug: "zinc",
    parameterLabel: "Zinc",
    hubSlug: "zinc-rich-foods",
    fact: "Zinc supports the immune system, wound healing and normal growth [WHO].",
  },
  phosphorus: {
    parameterSlug: "phosphorus",
    parameterLabel: "Phosphorus",
    fact: "Phosphorus works together with calcium to build and maintain bones and teeth [WHO].",
  },
  protein: {
    parameterSlug: "total-protein",
    parameterLabel: "Total Protein",
    hubSlug: "protein-rich-foods",
    fact: "Dietary protein provides the amino acids the body uses to build and repair tissue [WHO].",
  },
};

export interface FoodListEntry {
  slug: string;
  name: string;
  /** A short factual description Gemini uses in the opening (no claim). */
  description: string;
  /** Nutrients (mesh keys) this food is a notable source of — drives the links. */
  keyNutrients: string[];
  tier: number;
}

/**
 * The 50 foods in BIGBATCH priority order (Tier 1 first). `keyNutrients` are the
 * mesh nutrients this food genuinely provides — the parameter links are built from
 * these, so every connection is real. Gemini generates the full nutrition table.
 */
export const FOOD_LIST: FoodListEntry[] = [
  // Tier 1 — iron cluster
  { slug: "spinach", name: "Spinach", tier: 1, description: "a dark green leafy vegetable (palak) eaten across India", keyNutrients: ["iron", "calcium", "magnesium", "vitamin c", "folate", "vitamin a"] },
  { slug: "pomegranate", name: "Pomegranate", tier: 1, description: "a jewelled red fruit (anar)", keyNutrients: ["iron", "vitamin c", "potassium", "folate"] },
  { slug: "dates", name: "Dates", tier: 1, description: "a sweet dried fruit (khajur)", keyNutrients: ["iron", "potassium", "magnesium"] },
  { slug: "jaggery", name: "Jaggery", tier: 1, description: "an unrefined cane sugar (gur)", keyNutrients: ["iron", "magnesium", "potassium"] },
  { slug: "beetroot", name: "Beetroot", tier: 1, description: "a deep red root vegetable (chukandar)", keyNutrients: ["folate", "potassium", "iron", "vitamin c"] },
  { slug: "lentils", name: "Lentils", tier: 1, description: "dried pulses (dal) such as masoor and moong", keyNutrients: ["iron", "folate", "potassium", "magnesium", "protein"] },
  { slug: "ragi", name: "Ragi", tier: 1, description: "finger millet, a staple grain in South India", keyNutrients: ["calcium", "iron", "magnesium"] },
  { slug: "sesame-seeds", name: "Sesame seeds", tier: 1, description: "tiny oil-rich seeds (til)", keyNutrients: ["calcium", "iron", "magnesium", "zinc"] },
  { slug: "drumstick-leaves", name: "Drumstick leaves", tier: 1, description: "the leaves of the moringa tree", keyNutrients: ["iron", "calcium", "vitamin c", "vitamin a"] },
  { slug: "amaranth-leaves", name: "Amaranth leaves", tier: 1, description: "a leafy green (chaulai / thotakura)", keyNutrients: ["iron", "calcium", "vitamin c", "vitamin a"] },

  // Tier 2 — blood sugar / HbA1c cluster (composition only, no glucose claims)
  { slug: "bitter-gourd", name: "Bitter gourd", tier: 2, description: "a green ridged vegetable (karela)", keyNutrients: ["vitamin c", "folate", "potassium"] },
  { slug: "fenugreek", name: "Fenugreek", tier: 2, description: "the seeds and leaves of methi", keyNutrients: ["iron", "magnesium", "protein"] },
  { slug: "jamun", name: "Jamun", tier: 2, description: "the Indian black plum", keyNutrients: ["iron", "vitamin c", "potassium"] },
  { slug: "guava", name: "Guava", tier: 2, description: "a tropical fruit (amrood)", keyNutrients: ["vitamin c", "folate", "potassium"] },
  { slug: "amla", name: "Amla", tier: 2, description: "the Indian gooseberry", keyNutrients: ["vitamin c", "iron", "calcium"] },
  { slug: "oats", name: "Oats", tier: 2, description: "a whole-grain cereal", keyNutrients: ["magnesium", "iron", "zinc", "protein"] },
  { slug: "barley", name: "Barley", tier: 2, description: "a whole grain (jau)", keyNutrients: ["magnesium", "iron", "potassium", "protein"] },

  // Tier 3 — lipid / heart cluster
  { slug: "almonds", name: "Almonds", tier: 3, description: "a tree nut (badam)", keyNutrients: ["magnesium", "calcium", "vitamin e", "protein"] },
  { slug: "walnuts", name: "Walnuts", tier: 3, description: "a tree nut (akhrot)", keyNutrients: ["magnesium", "potassium", "protein"] },
  { slug: "flaxseed", name: "Flaxseed", tier: 3, description: "the seeds of the flax plant (alsi)", keyNutrients: ["magnesium", "potassium", "protein"] },
  { slug: "garlic", name: "Garlic", tier: 3, description: "an aromatic bulb (lehsun)", keyNutrients: ["vitamin c", "potassium"] },
  { slug: "avocado", name: "Avocado", tier: 3, description: "a creamy green fruit", keyNutrients: ["potassium", "folate", "vitamin e"] },
  { slug: "rajma", name: "Rajma", tier: 3, description: "red kidney beans", keyNutrients: ["iron", "folate", "potassium", "magnesium", "protein"] },
  { slug: "chana", name: "Chana", tier: 3, description: "chickpeas (Bengal gram)", keyNutrients: ["iron", "folate", "magnesium", "protein"] },

  // Tier 4 — vitamin D / calcium
  { slug: "mushroom", name: "Mushroom", tier: 4, description: "an edible fungus", keyNutrients: ["potassium", "zinc"] },
  { slug: "curd", name: "Curd", tier: 4, description: "yoghurt (dahi)", keyNutrients: ["calcium", "vitamin b12", "phosphorus"] },
  { slug: "paneer", name: "Paneer", tier: 4, description: "fresh Indian cheese", keyNutrients: ["calcium", "protein", "phosphorus"] },
  { slug: "milk", name: "Milk", tier: 4, description: "cow's milk (doodh)", keyNutrients: ["calcium", "vitamin b12", "phosphorus"] },

  // Tier 5 — general high-search fruits and vegetables
  { slug: "apple", name: "Apple", tier: 5, description: "a common orchard fruit (seb)", keyNutrients: ["potassium", "vitamin c"] },
  { slug: "banana", name: "Banana", tier: 5, description: "a soft tropical fruit (kela)", keyNutrients: ["potassium", "vitamin c", "magnesium"] },
  { slug: "orange", name: "Orange", tier: 5, description: "a citrus fruit (santra)", keyNutrients: ["vitamin c", "folate", "potassium"] },
  { slug: "mango", name: "Mango", tier: 5, description: "the king of fruits (aam)", keyNutrients: ["vitamin c", "vitamin a", "potassium"] },
  { slug: "papaya", name: "Papaya", tier: 5, description: "a tropical fruit (papita)", keyNutrients: ["vitamin c", "vitamin a", "folate", "potassium"] },
  { slug: "tomato", name: "Tomato", tier: 5, description: "a red salad fruit (tamatar)", keyNutrients: ["vitamin c", "potassium", "vitamin a"] },
  { slug: "carrot", name: "Carrot", tier: 5, description: "an orange root vegetable (gajar)", keyNutrients: ["vitamin a", "potassium", "vitamin c"] },
  { slug: "sweet-potato", name: "Sweet potato", tier: 5, description: "an orange-fleshed tuber (shakarkand)", keyNutrients: ["vitamin a", "potassium", "vitamin c"] },
  { slug: "pumpkin", name: "Pumpkin", tier: 5, description: "an orange gourd (kaddu)", keyNutrients: ["vitamin a", "potassium", "vitamin c"] },
  { slug: "cucumber", name: "Cucumber", tier: 5, description: "a cooling salad vegetable (kheera)", keyNutrients: ["potassium", "vitamin c"] },
  { slug: "watermelon", name: "Watermelon", tier: 5, description: "a large summer fruit (tarbooz)", keyNutrients: ["vitamin c", "vitamin a", "potassium"] },
  { slug: "grapes", name: "Grapes", tier: 5, description: "a vine fruit (angoor)", keyNutrients: ["vitamin c", "potassium"] },
  { slug: "pear", name: "Pear", tier: 5, description: "an orchard fruit (nashpati)", keyNutrients: ["potassium", "vitamin c"] },
  { slug: "kiwi", name: "Kiwi", tier: 5, description: "a green tropical fruit", keyNutrients: ["vitamin c", "potassium", "vitamin e"] },
  { slug: "broccoli", name: "Broccoli", tier: 5, description: "a green cruciferous vegetable", keyNutrients: ["vitamin c", "calcium", "iron", "folate", "vitamin a"] },
  { slug: "cauliflower", name: "Cauliflower", tier: 5, description: "a white cruciferous vegetable (gobi)", keyNutrients: ["vitamin c", "folate", "potassium"] },
  { slug: "onion", name: "Onion", tier: 5, description: "a common cooking bulb (pyaz)", keyNutrients: ["vitamin c", "potassium"] },
  { slug: "coconut", name: "Coconut", tier: 5, description: "the fruit of the coconut palm (nariyal)", keyNutrients: ["magnesium", "potassium", "iron"] },
  { slug: "lemon", name: "Lemon", tier: 5, description: "a sour citrus fruit (nimbu)", keyNutrients: ["vitamin c", "potassium"] },
  { slug: "pineapple", name: "Pineapple", tier: 5, description: "a tropical fruit (ananas)", keyNutrients: ["vitamin c", "potassium"] },

  // OVERNIGHT2 Task 4 — the two gap foods that round the set to 50, both high-value
  // sources feeding the new zinc / protein / iron hubs.
  { slug: "soybean", name: "Soybean", tier: 1, description: "the soya bean (used for soya chunks, tofu and soy milk)", keyNutrients: ["protein", "iron", "calcium", "magnesium", "potassium", "folate"] },
  { slug: "pumpkin-seeds", name: "Pumpkin seeds", tier: 1, description: "shelled pumpkin seeds (a common snack and topping)", keyNutrients: ["zinc", "iron", "magnesium", "protein"] },
];
