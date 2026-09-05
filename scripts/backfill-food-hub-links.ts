/**
 * scripts/backfill-food-hub-links.ts — OVERNIGHT2 Task 13. The Task-2 hubs
 * (vitamin C, folate, potassium, vitamin A, zinc, protein) were added to
 * NUTRIENT_MESH after the 50 food pages were generated, so those pages' baked
 * parameterLinks carry the nutrient but no hubSlug. This backfills hubSlug on each
 * baked page from the mesh — a pure DATA patch (no Gemini, figures untouched) — so
 * every food page links to its hub. Idempotent: a link that already has the right
 * hubSlug is left alone. Rewrites only files that change.
 *
 *   npx tsx scripts/backfill-food-hub-links.ts
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { NUTRIENT_MESH } from "../content/foods/food-mesh";

const PAGES_DIR = join(process.cwd(), "content", "foods", "pages");
let patched = 0;
let linksAdded = 0;

for (const file of readdirSync(PAGES_DIR).filter((f) => f.endsWith(".ts"))) {
  const path = join(PAGES_DIR, file);
  const src = readFileSync(path, "utf8");
  const start = src.indexOf("export const page: FoodPage = ");
  const braceStart = src.indexOf("{", start);
  const json = src.slice(braceStart, src.lastIndexOf("}") + 1);
  const page = JSON.parse(json) as {
    parameterLinks: Array<{ nutrient: string; hubSlug?: string }>;
  };

  let changed = false;
  for (const link of page.parameterLinks) {
    const meshHub = NUTRIENT_MESH[link.nutrient.toLowerCase()]?.hubSlug;
    if (meshHub && link.hubSlug !== meshHub) {
      link.hubSlug = meshHub;
      changed = true;
      linksAdded++;
    }
  }

  if (changed) {
    const header = src.slice(0, braceStart);
    const tail = src.slice(src.lastIndexOf("}") + 1);
    writeFileSync(path, `${header}${JSON.stringify(page, null, 2)}${tail}`);
    patched++;
  }
}

console.log(`Backfilled ${linksAdded} hub links across ${patched} food page(s).`);
