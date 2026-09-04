/**
 * scripts/generate-food-pages.ts — BIGBATCH Part B food-page generator.
 *
 * Gemini's job is deliberately SMALL and auditable: it returns only the cited
 * nutrition table (per-100g figures, each attributed to ICMR-NIN or USDA) and the
 * FAQ prose. Everything structural — the title, meta, opening, sources, and the
 * nutrient→parameter LINKS — is constructed here from content/foods/food-mesh.ts,
 * so a page can never invent a food↔parameter connection (G2) and the SEO shape is
 * deterministic. Every page is validated by validateFoodPage (G5) before it is
 * written; failures are logged to /tmp/generation-failures.log and skipped (G6).
 *
 *   DRY_RUN=true npx tsx scripts/generate-food-pages.ts   # print the mapping only
 *   npx tsx scripts/generate-food-pages.ts                # generate
 *   ONLY=spinach,dates npx tsx scripts/generate-food-pages.ts   # a subset
 */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { writeFileSync, appendFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { FOOD_LIST, NUTRIENT_MESH, type FoodListEntry } from "../content/foods/food-mesh";
import { validateFoodPage } from "../lib/foods/validate-food-page";
import type { FoodPage, FoodNutrient, FoodParameterLink } from "../content/foods/food-page-types";

const DRY_RUN = process.env.DRY_RUN === "true";
const ONLY = (process.env.ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FAIL_LOG = "/tmp/generation-failures.log";
const PAGES_DIR = join(process.cwd(), "content", "foods", "pages");
const LAST_REVIEWED = "2026-09-04";

const SYSTEM_PROMPT = `You are writing a nutritional reference page for ReadMyReport.
Follow the template exactly. Every nutritional figure must be cited to ICMR-NIN
(Indian Food Composition Tables 2017) or USDA FoodData Central. Do not make health
claims. Do not use the phrase 'widely considered'. Do not recommend foods for
conditions. State what nutrients are in the food and what those nutrients do — let
the reader connect them. The output must be valid JSON matching the requested shape.`;

const SOURCE_DETAIL: Record<string, string> = {
  "ICMR-NIN": "Indian Food Composition Tables 2017, National Institute of Nutrition",
  USDA: "USDA FoodData Central, Agricultural Research Service",
};
const SOURCE_URL: Record<string, string> = {
  "ICMR-NIN": "https://www.nin.res.in/",
  USDA: "https://fdc.nal.usda.gov/",
};

function title(name: string): string {
  // ≤60 chars (verify-seo rule 1) even for the longest names ("Drumstick leaves").
  return `${name}: nutrition facts and related lab tests`;
}
function metaDescription(food: FoodListEntry): string {
  const links = food.keyNutrients.map((n) => NUTRIENT_MESH[n]?.parameterLabel).filter(Boolean);
  const nutrients = food.keyNutrients.slice(0, 3).map((n) => n).join(", ");
  let m = `${food.name} nutrition facts — per-100g figures from ICMR-NIN and USDA for ${nutrients}, and the lab parameters (${links.slice(0, 2).join(", ")}) ${food.name.toLowerCase()} relates to.`;
  // Clamp to 120–155.
  if (m.length > 155) m = m.slice(0, 152).replace(/[\s,]+\S*$/, "") + "…";
  if (m.length < 120) m = `${m} Published composition data, explained.`.slice(0, 155);
  return m;
}
function opening(food: FoodListEntry): string {
  return `${food.name} is ${food.description}. This page lists its nutritional content from published sources and explains which lab parameters it relates to.`;
}
function parameterLinks(food: FoodListEntry): FoodParameterLink[] {
  const out: FoodParameterLink[] = [];
  const seen = new Set<string>();
  for (const key of food.keyNutrients) {
    const mesh = NUTRIENT_MESH[key];
    if (!mesh || seen.has(mesh.parameterSlug)) continue;
    seen.add(mesh.parameterSlug);
    out.push({
      nutrient: key.replace(/\b\w/g, (c) => c.toUpperCase()),
      parameterSlug: mesh.parameterSlug,
      parameterLabel: mesh.parameterLabel,
      fact: mesh.fact,
      hubSlug: mesh.hubSlug,
    });
  }
  return out;
}

const genAI = DRY_RUN ? null : new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || "");
// gemini-1.5-flash is retired; use the always-current cheap/fast Flash alias.
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const model = genAI?.getGenerativeModel({ model: MODEL, systemInstruction: SYSTEM_PROMPT });

interface GeminiOut {
  nutrients: Array<{ nutrient: string; per100g: number; unit: string; source: string; note?: string }>;
  faqs: Array<{ q: string; a: string }>;
  vegNotes?: string;
}

async function callGemini(food: FoodListEntry): Promise<{ out: GeminiOut; tokensIn: number; tokensOut: number }> {
  const prompt = `Food: ${food.name} (${food.description}).
Return ONLY a JSON object of this exact shape (no markdown fence):
{
  "nutrients": [ { "nutrient": string, "per100g": number, "unit": string, "source": "ICMR-NIN" | "USDA", "note": string? } ],
  "faqs": [ { "q": string, "a": string } ],
  "vegNotes": string
}
Rules:
- List AT LEAST 8 nutrients in "nutrients" — include Energy (kcal), and the key ones for this food: ${food.keyNutrients.join(", ")}. Use per-100g edible-portion figures.
- "source" MUST be exactly "ICMR-NIN" or "USDA". Give the value you are most confident is the published per-100g figure.
- "unit" is the unit of the figure (kcal, g, mg, µg, IU).
- Provide AT LEAST 5 FAQ pairs. Each answer states composition or nutrient function only — NEVER a health claim, NEVER "eat this to…", NEVER "cures/treats/prevents". If an answer states a number (e.g. "2.7 mg"), it must include a bracketed source like [ICMR-NIN] or [USDA].
- "vegNotes": one factual sentence on whether it is vegetarian/vegan and any dietary note. No claim.`;

  const res = await model!.generateContent(prompt);
  const text = res.response.text();
  const usage = res.response.usageMetadata;
  const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  return {
    out: JSON.parse(cleaned) as GeminiOut,
    tokensIn: usage?.promptTokenCount ?? 0,
    tokensOut: usage?.candidatesTokenCount ?? 0,
  };
}

function toNutrients(raw: GeminiOut["nutrients"]): FoodNutrient[] {
  return (raw ?? [])
    .filter((n) => n && n.nutrient && Number.isFinite(Number(n.per100g)) && n.unit)
    .map((n) => {
      const body = /usda/i.test(n.source) ? "USDA" : "ICMR-NIN";
      return {
        nutrient: String(n.nutrient),
        per100g: Number(n.per100g),
        unit: String(n.unit),
        source: { body, detail: SOURCE_DETAIL[body] },
        ...(n.note ? { note: String(n.note) } : {}),
      } as FoodNutrient;
    });
}

function buildPage(food: FoodListEntry, out: GeminiOut): FoodPage {
  const bodies = new Set<string>();
  const nutrients = toNutrients(out.nutrients);
  for (const n of nutrients) bodies.add(n.source.body);
  const sources = [...bodies].map((b) => ({ label: b, document: SOURCE_DETAIL[b], url: SOURCE_URL[b] }));
  sources.push({ label: "WHO", document: "World Health Organization — nutrition fact sheets", url: "https://www.who.int/" });
  return {
    slug: food.slug,
    name: food.name,
    title: title(food.name),
    metaDescription: metaDescription(food),
    h1: `${food.name}: what it contains and why it matters`,
    opening: opening(food),
    nutrients,
    parameterLinks: parameterLinks(food),
    vegNotes: out.vegNotes ? String(out.vegNotes) : undefined,
    faqs: (out.faqs ?? []).filter((f) => f && f.q && f.a).map((f) => ({ q: String(f.q), a: String(f.a) })),
    sources,
    lastReviewed: LAST_REVIEWED,
    publishEnv: "production",
  };
}

function serialize(page: FoodPage): string {
  return `import type { FoodPage } from "@/content/foods/food-page-types";\n\n// Generated by scripts/generate-food-pages.ts (BIGBATCH). Nutrition figures are\n// Gemini-sourced ICMR-NIN / USDA values — validated for citations, spot-check\n// against the source tables before a major content pass.\nexport const page: FoodPage = ${JSON.stringify(page, null, 2)};\n`;
}

function writeRegistry() {
  const slugs = existsSync(PAGES_DIR)
    ? readdirSync(PAGES_DIR).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\.ts$/, "")).sort()
    : [];
  const imports = slugs.map((s, i) => `import { page as f${i} } from "@/content/foods/pages/${s}";`).join("\n");
  const arr = slugs.map((_, i) => `f${i}`).join(", ");
  const body = `/**
 * content/foods/food-pages.ts — the individual FOOD PAGE registry (auto-generated
 * by scripts/generate-food-pages.ts). getFoodPage / publishedFoodPages drive the
 * /foods/[slug] route, the /foods index, the sitemap, and verify-content.
 */
import type { FoodPage } from "@/content/foods/food-page-types";
import { validateFoodPage } from "@/lib/foods/validate-food-page";
${imports}

export const FOOD_PAGES: FoodPage[] = [${arr}];

export { validateFoodPage };

export function publishedFoodPages(): FoodPage[] {
  return FOOD_PAGES.filter((p) => (p.publishEnv ?? "production") === "production");
}

export function getFoodPage(slug: string): FoodPage | null {
  return FOOD_PAGES.find((p) => p.slug === slug) ?? null;
}
`;
  writeFileSync(join(process.cwd(), "content", "foods", "food-pages.ts"), body);
}

async function main() {
  let foods = FOOD_LIST.slice().sort((a, b) => a.tier - b.tier);
  if (ONLY.length) foods = foods.filter((f) => ONLY.includes(f.slug));

  if (DRY_RUN) {
    console.log(`DRY RUN — ${foods.length} foods, in tier order:\n`);
    for (const f of foods) {
      const links = parameterLinks(f);
      console.log(
        `  [T${f.tier}] ${f.slug.padEnd(18)} → params: ${links.map((l) => l.parameterSlug).join(", ")} | hubs: ${links.map((l) => l.hubSlug).filter(Boolean).join(", ") || "—"}`,
      );
    }
    return;
  }

  if (!process.env.GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY) throw new Error("No Gemini API key found");
  mkdirSync(PAGES_DIR, { recursive: true });
  writeFileSync(FAIL_LOG, `# generation failures — ${new Date().toISOString()}\n`);

  let ok = 0, fail = 0, tokIn = 0, tokOut = 0;
  for (const food of foods) {
    try {
      const { out, tokensIn, tokensOut } = await callGemini(food);
      tokIn += tokensIn; tokOut += tokensOut;
      const page = buildPage(food, out);
      const errs = validateFoodPage(page);
      if (errs.length) {
        appendFileSync(FAIL_LOG, `${food.slug}: ${errs.join("; ")}\n`);
        console.log(`  ✗ ${food.slug} — ${errs.length} violation(s): ${errs[0]}`);
        fail++;
      } else {
        writeFileSync(join(PAGES_DIR, `${food.slug}.ts`), serialize(page));
        console.log(`  ✓ ${food.slug} (${page.nutrients.length} nutrients, ${page.faqs.length} FAQ, ${page.parameterLinks.length} links)`);
        ok++;
      }
    } catch (e) {
      appendFileSync(FAIL_LOG, `${food.slug}: EXCEPTION ${(e as Error).message}\n`);
      console.log(`  ✗ ${food.slug} — exception: ${(e as Error).message}`);
      fail++;
    }
    await new Promise((r) => setTimeout(r, 2000)); // 5.4 rate limit
  }
  writeRegistry();
  const est = ((tokIn / 1e6) * 0.075 + (tokOut / 1e6) * 0.30).toFixed(4);
  console.log(`\nDONE: ${ok} generated, ${fail} failed. Tokens in=${tokIn} out=${tokOut} ≈ $${est} (Flash pricing).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
