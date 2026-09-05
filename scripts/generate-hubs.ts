/**
 * scripts/generate-hubs.ts — OVERNIGHT2 Task 2. Generate nine nutrient hubs with
 * Gemini (zinc, potassium, fibre, omega-3, protein, folate, vitamin C, vitamin A,
 * selenium). Gemini fills the CITED composition table + physiology prose + FAQ; the
 * script authors the SEO-critical, must-be-exact fields (slug / title / meta /
 * parameterLinks / sources / parameterSummary), so those can never drift. Every hub
 * is validated with the SAME validateHub the app + verify-content use, retried up to
 * 4× (spec: 5 attempts), skipped + logged on persistent failure.
 *
 *   ONLY=zinc-rich-foods npx tsx scripts/generate-hubs.ts
 *   DRY_RUN=true npx tsx scripts/generate-hubs.ts
 */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { writeFileSync, appendFileSync } from "node:fs";
import { validateHub } from "../lib/foods/validate";
import type { NutrientHub, FoodRow } from "../content/foods/types";

const DRY_RUN = process.env.DRY_RUN === "true";
const ONLY = (process.env.ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FAIL_LOG = "/tmp/hub-failures.log";
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

const SYSTEM_PROMPT = `You are a nutrition content writer for ReadMyReport. You produce cited food-composition data and physiology, never health advice. Every per-100g figure comes from USDA FoodData Central or the ICMR-NIN Indian Food Composition Tables. Every nutrient figure you state in prose carries a bracketed citation like [ICMR-NIN] or [USDA] or [WHO]. You NEVER write a health claim, NEVER "best food for", NEVER "eat X to fix/raise/lower Y", NEVER "widely considered", NEVER diagnose the reader, NEVER give a dose. You state what foods CONTAIN and how the nutrient FUNCTIONS — nothing else.`;

const U = { body: "USDA", detail: "FoodData Central" } as const;
const I = { body: "ICMR-NIN", detail: "Indian Food Composition Tables 2017" } as const;

interface HubSpec {
  slug: string;
  nutrient: string;
  unit: string;
  title: string; // ≤60
  metaDescription: string; // 120–155
  h1: string;
  primaryKeyword: string;
  parameterHeading: string;
  parameterIntro: string;
  parameterLinks: Array<{ slug: string; label: string }>;
  parameterNote: string; // figure-free
  extraSources: Array<{ label: string; document: string; url: string }>;
  brief: string; // what foods + physiology Gemini should cover
  wantVegetarian: boolean;
  wantAbsorption: boolean;
}

const SPECS: HubSpec[] = [
  {
    slug: "zinc-rich-foods",
    nutrient: "Zinc",
    unit: "mg",
    title: "Zinc-rich foods: content, sources and absorption",
    metaDescription:
      "Zinc-rich foods with per-100g figures from USDA and ICMR-NIN — oysters, pumpkin seeds, legumes, cashews and grains — plus what affects zinc absorption.",
    h1: "Zinc-rich foods: what they contain and why zinc matters",
    primaryKeyword: "zinc rich foods",
    parameterHeading: "Zinc and your blood test",
    parameterIntro:
      "Serum zinc is sometimes measured when a doctor is looking into growth, immunity or skin concerns. If you have a lab report, ReadMyReport explains what your zinc result means for you.",
    parameterLinks: [{ slug: "zinc", label: "Understand your serum zinc result" }],
    parameterNote:
      "Zinc from animal foods is generally absorbed more readily than zinc from grains and legumes, where phytates lower how much your body takes up.",
    extraSources: [
      { label: "ICMR-NIN RDA", document: "Nutrient Requirements for Indians, 2020 (RDA/EAR)", url: "https://www.nin.res.in/" },
    ],
    brief:
      "Zinc content of foods: oysters and other shellfish, red meat and liver, then plant sources — pumpkin and sesame seeds, cashews, legumes (chana, rajma, lentils), whole grains, and dairy. Cover phytate's effect on absorption and that soaking/sprouting/fermenting helps.",
    wantVegetarian: true,
    wantAbsorption: true,
  },
  {
    slug: "potassium-rich-foods",
    nutrient: "Potassium",
    unit: "mg",
    title: "Potassium-rich foods: content and sources",
    metaDescription:
      "Potassium-rich foods with per-100g figures from USDA and ICMR-NIN — beans, leafy greens, banana, potato and coconut water — and what potassium does.",
    h1: "Potassium-rich foods: what they contain and why potassium matters",
    primaryKeyword: "potassium rich foods",
    parameterHeading: "Potassium and your blood test",
    parameterIntro:
      "Serum potassium is a routine part of a kidney and electrolyte panel. If you have a lab report, ReadMyReport explains what your potassium result means for you.",
    parameterLinks: [{ slug: "potassium", label: "Understand your serum potassium result" }],
    parameterNote:
      "Blood potassium is tightly regulated by the kidneys, so a food's potassium content is only part of the picture your report shows.",
    extraSources: [
      { label: "WHO", document: "World Health Organization — Guideline: Potassium intake for adults and children, 2012", url: "https://www.who.int/" },
    ],
    brief:
      "Potassium content of foods: beans and legumes (soya, rajma, lentils), leafy greens, potato and sweet potato, banana, coconut water, tomato, dried fruit (apricots, raisins), yoghurt, and fish. Note potassium's role in fluid balance and nerve/muscle function.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
  {
    slug: "fibre-rich-foods",
    nutrient: "Fibre",
    unit: "g",
    title: "Fibre-rich foods: content and sources",
    metaDescription:
      "Fibre-rich foods with per-100g figures from USDA and ICMR-NIN — legumes, millets, fruit, vegetables and whole grains — soluble and insoluble fibre.",
    h1: "Fibre-rich foods: what they contain and why fibre matters",
    primaryKeyword: "fibre rich foods",
    parameterHeading: "Fibre and your blood tests",
    parameterIntro:
      "Dietary fibre has a well-documented relationship with blood cholesterol and blood glucose. If you have a lab report, ReadMyReport explains what those numbers mean for you.",
    parameterLinks: [
      { slug: "ldl-cholesterol", label: "Understand your LDL cholesterol result" },
      { slug: "hba1c", label: "Understand your HbA1c result" },
    ],
    parameterNote:
      "Soluble fibre binds bile acids in the gut, and reviews link higher intake with lower LDL cholesterol — but a food's fibre content is only one factor behind your result.",
    extraSources: [
      { label: "WHO", document: "World Health Organization — Guideline: Carbohydrate intake for adults and children, 2023", url: "https://www.who.int/" },
    ],
    brief:
      "Dietary fibre content of foods: legumes (rajma, chana, lentils), millets and whole grains (bajra, ragi, oats, whole wheat), fruit (guava, pear, apple with skin), vegetables, nuts and seeds (chia, flax, almonds). Distinguish soluble vs insoluble fibre and their roles. Cite the WHO 25 g/day figure with a citation.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
  {
    slug: "omega-3-rich-foods",
    nutrient: "Omega-3",
    unit: "g",
    title: "Omega-3 foods: content and sources",
    metaDescription:
      "Omega-3-rich foods with per-100g figures from USDA and ICMR-NIN — oily fish, flaxseed, chia, walnuts and mustard oil — the ALA, EPA and DHA forms.",
    h1: "Omega-3-rich foods: what they contain and why omega-3 matters",
    primaryKeyword: "omega 3 foods",
    parameterHeading: "Omega-3 and your blood test",
    parameterIntro:
      "Omega-3 fats have a documented relationship with blood triglycerides. If you have a lipid report, ReadMyReport explains what your triglyceride number means for you.",
    parameterLinks: [{ slug: "triglycerides", label: "Understand your triglycerides result" }],
    parameterNote:
      "Plant foods supply the ALA form of omega-3, while oily fish supply EPA and DHA directly — the body converts only a small share of ALA onward.",
    extraSources: [
      { label: "NIH ODS", document: "NIH Office of Dietary Supplements — Omega-3 Fatty Acids, Fact Sheet", url: "https://ods.od.nih.gov/" },
    ],
    brief:
      "Omega-3 content of foods: oily fish (salmon, sardines, mackerel, Indian rohu/hilsa), then plant sources — flaxseed (alsi), chia, walnuts, mustard/rapeseed oil, soybean. Explain ALA vs EPA/DHA and that plant sources give ALA. Figures are total omega-3 or ALA per 100 g.",
    wantVegetarian: true,
    wantAbsorption: false,
  },
  {
    slug: "protein-rich-foods",
    nutrient: "Protein",
    unit: "g",
    title: "Protein-rich foods: content and sources",
    metaDescription:
      "Protein-rich foods with per-100g figures from USDA and ICMR-NIN — eggs, fish, chicken, dal, paneer, soya, nuts and seeds — vegetarian sources too.",
    h1: "Protein-rich foods: what they contain and why protein matters",
    primaryKeyword: "protein rich foods",
    parameterHeading: "Protein and your blood test",
    parameterIntro:
      "Total protein and albumin appear on a liver and general metabolic panel. If you have a lab report, ReadMyReport explains what those numbers mean for you.",
    parameterLinks: [
      { slug: "total-protein", label: "Understand your total protein result" },
      { slug: "albumin", label: "Understand your albumin result" },
    ],
    parameterNote:
      "Blood protein levels reflect many things — liver function, hydration and inflammation — so they are not a direct readout of how much protein you eat.",
    extraSources: [
      { label: "ICMR-NIN RDA", document: "Nutrient Requirements for Indians, 2020 (RDA/EAR)", url: "https://www.nin.res.in/" },
    ],
    brief:
      "Protein content of foods: eggs, fish, chicken, mutton, then vegetarian sources — soya chunks and tofu, paneer, dals and legumes (chana, rajma, moong, masoor), peanuts and other nuts, seeds, milk and curd, and whole grains. Note plant vs animal protein and complementary proteins.",
    wantVegetarian: true,
    wantAbsorption: false,
  },
  {
    slug: "folate-rich-foods",
    nutrient: "Folate",
    unit: "µg",
    title: "Folate-rich foods: content and sources",
    metaDescription:
      "Folate-rich foods with per-100g figures from USDA and ICMR-NIN — leafy greens, legumes, citrus, beetroot and liver — and how cooking lowers folate.",
    h1: "Folate-rich foods: what they contain and why folate matters",
    primaryKeyword: "folate rich foods",
    parameterHeading: "Folate and your blood test",
    parameterIntro:
      "Serum folate is measured when a doctor is looking into anaemia or red-cell changes. If you have a lab report, ReadMyReport explains what your folate result means for you.",
    parameterLinks: [
      { slug: "folate", label: "Understand your serum folate result" },
      { slug: "hemoglobin", label: "Understand your haemoglobin result" },
    ],
    parameterNote:
      "Folate works alongside vitamin B12 in making red blood cells, which is why the two are often checked together when haemoglobin is low.",
    extraSources: [
      { label: "WHO", document: "World Health Organization — Serum and red blood cell folate concentrations, 2015", url: "https://www.who.int/" },
    ],
    brief:
      "Folate content of foods: dark leafy greens (spinach, methi, amaranth), legumes (chana, rajma, lentils, moong), liver, beetroot, citrus fruit, avocado, nuts and seeds, and whole grains. Note that folate is water-soluble and heat-sensitive, so prolonged cooking lowers it.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
  {
    slug: "vitamin-c-rich-foods",
    nutrient: "Vitamin C",
    unit: "mg",
    title: "Vitamin C foods: content and sources",
    metaDescription:
      "Vitamin C-rich foods with per-100g figures from USDA and ICMR-NIN — amla, guava, citrus, capsicum and greens — plus how cooking lowers vitamin C.",
    h1: "Vitamin C-rich foods: what they contain and why vitamin C matters",
    primaryKeyword: "vitamin c foods",
    parameterHeading: "Vitamin C and your blood test",
    parameterIntro:
      "Vitamin C is occasionally measured directly, and it also affects how you absorb iron from food. If you have a lab report, ReadMyReport explains what your numbers mean for you.",
    parameterLinks: [
      { slug: "vitamin-c", label: "Understand your vitamin C result" },
      { slug: "hemoglobin", label: "See how vitamin C affects iron and haemoglobin" },
    ],
    parameterNote:
      "Vitamin C eaten in the same meal improves how much non-heme iron your body absorbs from plant foods, which is why it links to iron-related results.",
    extraSources: [
      { label: "ICMR-NIN RDA", document: "Nutrient Requirements for Indians, 2020 (RDA/EAR)", url: "https://www.nin.res.in/" },
    ],
    brief:
      "Vitamin C content of foods: amla (Indian gooseberry), guava, citrus (orange, lemon, sweet lime), capsicum, broccoli and other cruciferous veg, drumstick, greens, tomato, and berries. Note vitamin C is water-soluble and heat-sensitive, so long cooking and storage reduce it.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
  {
    slug: "vitamin-a-rich-foods",
    nutrient: "Vitamin A",
    unit: "µg",
    title: "Vitamin A foods: content and sources",
    metaDescription:
      "Vitamin A-rich foods with per-100g figures from USDA and ICMR-NIN — liver, dairy, carrots, greens, mango and papaya — retinol and beta-carotene.",
    h1: "Vitamin A-rich foods: what they contain and why vitamin A matters",
    primaryKeyword: "vitamin a foods",
    parameterHeading: "Vitamin A and your blood test",
    parameterIntro:
      "Serum vitamin A (retinol) is measured in specific situations by a doctor. If you have a lab report, ReadMyReport explains what your vitamin A result means for you.",
    parameterLinks: [{ slug: "vitamin-a", label: "Understand your vitamin A result" }],
    parameterNote:
      "Animal foods supply ready-made retinol, while colourful plants supply carotenoids such as beta-carotene that the body converts to vitamin A.",
    extraSources: [
      { label: "WHO", document: "World Health Organization — Serum retinol concentrations, 2011", url: "https://www.who.int/" },
    ],
    brief:
      "Vitamin A content of foods: liver, egg, dairy and ghee (preformed retinol), then carotenoid sources — carrot, sweet potato, pumpkin, dark leafy greens (spinach, amaranth, drumstick leaves), mango and papaya, red capsicum. Values as µg RAE per 100 g. Explain retinol vs provitamin-A carotenoids.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
  {
    slug: "selenium-rich-foods",
    nutrient: "Selenium",
    unit: "µg",
    title: "Selenium-rich foods: content and sources",
    metaDescription:
      "Selenium-rich foods with per-100g figures from USDA and ICMR-NIN — Brazil nuts, fish, eggs, meat, grains and seeds — and how soil affects the amount.",
    h1: "Selenium-rich foods: what they contain and why selenium matters",
    primaryKeyword: "selenium rich foods",
    parameterHeading: "Selenium and your blood test",
    parameterIntro:
      "Serum selenium is measured only in particular clinical situations. If you have a lab report, ReadMyReport explains what your selenium result means for you.",
    parameterLinks: [{ slug: "selenium", label: "Understand your serum selenium result" }],
    parameterNote:
      "The selenium content of plant foods depends heavily on the selenium in the soil where they grew, so published figures are typical values, not fixed ones.",
    extraSources: [
      { label: "NIH ODS", document: "NIH Office of Dietary Supplements — Selenium, Fact Sheet", url: "https://ods.od.nih.gov/" },
    ],
    brief:
      "Selenium content of foods: Brazil nuts (very high), fish and seafood, eggs, meat and organ meats, sunflower seeds, whole grains and wheat, mushrooms, and lentils. Note that plant selenium varies with soil selenium content.",
    wantVegetarian: false,
    wantAbsorption: false,
  },
];

const genAI = DRY_RUN ? null : new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || "");
const model = genAI?.getGenerativeModel({ model: MODEL, systemInstruction: SYSTEM_PROMPT });

interface Gen {
  opening: string;
  tableIntro: string;
  foods: Array<{ food: string; per100g: number; unit?: string; veg?: boolean; note?: string; sourceBody: string }>;
  vegetarian?: { body: string } | null;
  absorption?: { intro: string; points: string[] } | null;
  faqs: Array<{ q: string; a: string }>;
}

function buildPrompt(s: HubSpec, feedback = ""): string {
  return `Produce the composition data and physiology prose for a page titled "${s.h1}".
Coverage: ${s.brief}
The nutrient value unit is "${s.unit}" per 100 g edible portion.
Return ONLY a JSON object (no markdown fence):
{
  "opening": string,        // 2-3 plain sentences: what ${s.nutrient} does in the body, each factual sentence ending in a bracketed citation like [WHO] or [ICMR-NIN]
  "tableIntro": string,     // one sentence introducing the table (e.g. "Values are ${s.unit} of ${s.nutrient.toLowerCase()} per 100 g edible portion.")
  "foods": [ { "food": string, "per100g": number, "unit": "${s.unit}", "veg": boolean, "note": string, "sourceBody": "USDA" | "ICMR-NIN" } ],  // AT LEAST 25 rows, sorted high to low, Indian foods included, "note" like "cooked"/"raw"/"dry" or ""
  ${s.wantVegetarian ? `"vegetarian": { "body": string },   // 2-3 sentences on the best plant/vegetarian sources, cited` : `"vegetarian": null`},
  ${s.wantAbsorption ? `"absorption": { "intro": string, "points": string[] },  // intro + 3-4 cited points on what affects absorption` : `"absorption": null`},
  "faqs": [ { "q": string, "a": string } ]   // AT LEAST 6; q ends in "?"; each answer factual and, where it states a number, ending in a bracketed citation
}
HARD RULES:
- Every per-100g number must be a realistic published USDA or ICMR-NIN value; set sourceBody accordingly.
- Any nutrient figure you write in PROSE (opening, faqs, vegetarian, absorption) MUST carry a bracketed citation like [ICMR-NIN] or [USDA] or [WHO].
- NEVER a health claim, NEVER "best food for", NEVER "eat X to fix/raise/lower", NEVER "cures/treats/reverses", NEVER "widely considered", NEVER tell the reader they are deficient, NEVER give a supplement dose.
- State what foods CONTAIN and how ${s.nutrient} FUNCTIONS. Composition and physiology only.${feedback ? "\nPREVIOUS ATTEMPT FAILED: " + feedback + " — fix exactly this." : ""}`;
}

function toSource(body: string) {
  return body === "ICMR-NIN" ? I : U;
}

function buildHub(s: HubSpec, g: Gen): NutrientHub {
  const foods: FoodRow[] = g.foods.map((f) => ({
    food: f.food.trim(),
    per100g: f.per100g,
    unit: (f.unit || s.unit).trim(),
    veg: f.veg,
    ...(f.note && f.note.trim() ? { note: f.note.trim() } : {}),
    source: toSource(f.sourceBody),
  }));
  // parameterSummary picks: first 3–4 vegetarian rows (guaranteed to match the table).
  const vegPicks = foods.filter((f) => f.veg).slice(0, 4).map((f) => f.food);
  const picks = (vegPicks.length >= 3 ? vegPicks : foods.slice(0, 4).map((f) => f.food)).slice(0, 4);
  const sources = [
    { label: "USDA FoodData Central", document: "USDA FoodData Central, Agricultural Research Service", url: "https://fdc.nal.usda.gov/" },
    { label: "ICMR-NIN", document: "Indian Food Composition Tables 2017, National Institute of Nutrition", url: "https://www.nin.res.in/" },
    ...s.extraSources,
  ];
  return {
    slug: s.slug,
    nutrient: s.nutrient,
    h1: s.h1,
    title: s.title,
    metaDescription: s.metaDescription,
    primaryKeyword: s.primaryKeyword,
    opening: g.opening.trim(),
    tableHeading: `How much ${s.nutrient.toLowerCase()} is in common foods`,
    tableIntro: g.tableIntro.trim(),
    foods,
    ...(g.absorption && g.absorption.points?.length
      ? { absorption: { heading: `What affects how much ${s.nutrient.toLowerCase()} your body absorbs`, intro: g.absorption.intro.trim(), points: g.absorption.points.map((t) => ({ text: t.trim() })) } }
      : {}),
    ...(g.vegetarian && g.vegetarian.body?.trim()
      ? { vegetarian: { heading: "Vegetarian and vegan sources", body: g.vegetarian.body.trim() } }
      : {}),
    parameterHeading: s.parameterHeading,
    parameterIntro: s.parameterIntro,
    parameterLinks: s.parameterLinks,
    parameterSummary: { picks, note: s.parameterNote },
    faqs: g.faqs.map((f) => ({ q: f.q.trim(), a: f.a.trim() })),
    sources,
    images: [],
    publishEnv: "production",
    lastReviewed: "2026-09-05",
  };
}

async function callGemini(prompt: string): Promise<Gen> {
  const res = await model!.generateContent(prompt);
  const text = res.response.text().trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  return JSON.parse(text) as Gen;
}

function serializeSource(src: { body: string; detail?: string }): string {
  return src.body === "ICMR-NIN" ? "I" : "U";
}

function serialize(hubs: NutrientHub[]): string {
  const body = hubs
    .map((h) => {
      const foodsLines = h.foods
        .map((f) => {
          const parts = [
            `food: ${JSON.stringify(f.food)}`,
            `per100g: ${f.per100g}`,
            `unit: ${JSON.stringify(f.unit)}`,
            f.type ? `type: ${JSON.stringify(f.type)}` : "",
            f.veg ? `veg: true` : "",
            `source: ${serializeSource(f.source as { body: string })}`,
            f.note ? `note: ${JSON.stringify(f.note)}` : "",
          ].filter(Boolean);
          return `    { ${parts.join(", ")} },`;
        })
        .join("\n");
      return `  {
    slug: ${JSON.stringify(h.slug)},
    nutrient: ${JSON.stringify(h.nutrient)},
    h1: ${JSON.stringify(h.h1)},
    title: ${JSON.stringify(h.title)},
    metaDescription: ${JSON.stringify(h.metaDescription)},
    primaryKeyword: ${JSON.stringify(h.primaryKeyword)},
    opening: ${JSON.stringify(h.opening)},
    tableHeading: ${JSON.stringify(h.tableHeading)},
    tableIntro: ${JSON.stringify(h.tableIntro)},
    foods: [
${foodsLines}
    ],
${h.absorption ? `    absorption: ${JSON.stringify(h.absorption, null, 2).split("\n").map((l, i) => (i === 0 ? l : "    " + l)).join("\n")},\n` : ""}${h.vegetarian ? `    vegetarian: ${JSON.stringify(h.vegetarian)},\n` : ""}    parameterHeading: ${JSON.stringify(h.parameterHeading)},
    parameterIntro: ${JSON.stringify(h.parameterIntro)},
    parameterLinks: ${JSON.stringify(h.parameterLinks)},
    parameterSummary: ${JSON.stringify(h.parameterSummary)},
    faqs: ${JSON.stringify(h.faqs, null, 2).split("\n").map((l, i) => (i === 0 ? l : "    " + l)).join("\n")},
    sources: ${JSON.stringify(h.sources, null, 2).split("\n").map((l, i) => (i === 0 ? l : "    " + l)).join("\n")},
    images: [],
    publishEnv: "production",
    lastReviewed: ${JSON.stringify(h.lastReviewed)},
  }`;
    })
    .join(",\n");
  return `import type { NutrientHub } from "@/content/foods/types";

/**
 * content/foods/hubs-overnight2.ts — nine nutrient hubs (OVERNIGHT2 Task 2).
 * Composition tables + physiology prose generated by scripts/generate-hubs.ts
 * (Gemini, gemini-flash-latest); every figure cited to USDA or ICMR-NIN. The
 * slug/title/meta/parameterLinks/sources were authored in the script. Validated by
 * validateHub (lib/foods/validate.ts) — the same contract verify-content enforces.
 */
const U = { body: "USDA", detail: "FoodData Central" } as const;
const I = { body: "ICMR-NIN", detail: "Indian Food Composition Tables 2017" } as const;

export const HUBS_OVERNIGHT2: NutrientHub[] = [
${body},
];
`;
}

async function main() {
  let specs = SPECS;
  if (ONLY.length) specs = specs.filter((s) => ONLY.includes(s.slug));
  if (DRY_RUN) {
    for (const s of specs) console.log(`  ${s.slug.padEnd(24)} title=${s.title.length} meta=${s.metaDescription.length} links=${s.parameterLinks.map((l) => l.slug).join("+")}`);
    return;
  }
  if (!process.env.GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY) throw new Error("No Gemini API key");
  writeFileSync(FAIL_LOG, `# hub failures — ${new Date().toISOString()}\n`);
  const done: NutrientHub[] = [];
  for (const s of specs) {
    let ok = false;
    let feedback = "";
    for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
      try {
        const g = await callGemini(buildPrompt(s, feedback));
        const hub = buildHub(s, g);
        const errs = validateHub(hub);
        if (errs.length === 0) {
          done.push(hub);
          console.log(`  ✓ ${s.slug} (${hub.foods.length} foods, ${hub.faqs.length} FAQ)`);
          ok = true;
        } else {
          feedback = errs.join("; ");
          console.log(`  … ${s.slug} attempt ${attempt}: ${errs[0]}`);
        }
      } catch (e) {
        feedback = `JSON/exception: ${(e as Error).message}`;
        console.log(`  … ${s.slug} attempt ${attempt}: ${feedback}`);
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    if (!ok) {
      appendFileSync(FAIL_LOG, `${s.slug}: ${feedback}\n`);
      console.log(`  ✗ ${s.slug} — skipped: ${feedback}`);
    }
  }
  if (done.length) writeFileSync("content/foods/hubs-overnight2.ts", serialize(done));
  console.log(`\nDONE: ${done.length}/${specs.length} hubs written.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
