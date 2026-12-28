/**
 * npx tsx scripts/native-progress.ts          all languages; rewrites the progress file
 * npx tsx scripts/native-progress.ts hi [N]   one language, prints only (safe for writers)
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import {
  LANGS, PROGRESS_FILE, loadPages, prioritySlugs, readProgress, rewrittenSlugs, type Lang,
} from "./native-lib";

async function main() {
  const [only, n = "10"] = process.argv.slice(2);
  if (only && !LANGS.includes(only as Lang)) throw new Error(`unknown language ${only}`);
  const progress = readProgress();
  const order = prioritySlugs();
  for (const lang of only ? [only as Lang] : LANGS) {
    try {
      const { old, added } = await loadPages(lang);
      const covered = new Set([...old, ...added].map((p) => p.enSlug));
      const rewritten = rewrittenSlugs(lang);
      progress[lang] = { done: order.filter((s) => covered.has(s)).sort(), rewritten };
      const toRewrite = old.filter((p) => !rewritten.includes(p.slug)).map((p) => p.slug);
      const missing = order.filter((s) => !covered.has(s));
      console.log(`${lang}: covered ${progress[lang].done.length}/${order.length}, old pages to rewrite ${toRewrite.length}, missing ${missing.length}`);
      console.log(`  next missing: ${missing.slice(0, Number(n)).join(" ") || "none"}`);
      if (only) console.log(`  to rewrite: ${toRewrite.slice(0, Number(n)).join(" ") || "none"}`);
    } catch (e) {
      console.log(`${lang}: could not load (${(e as Error).message.split("\n")[0]}); entry left as it was`);
    }
  }
  if (only) return;
  mkdirSync(dirname(PROGRESS_FILE), { recursive: true });
  writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 1) + "\n");
}
main();
