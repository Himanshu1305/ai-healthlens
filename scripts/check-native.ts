/**
 * npx tsx scripts/check-native.ts <lang> [slug…]
 * No slugs = all new and rewritten pages of that language.
 */
import { checkLanguage, LANGS, type Lang } from "./native-lib";

async function main() {
  const [lang, ...slugs] = process.argv.slice(2);
  if (!LANGS.includes(lang as Lang)) {
    console.error(`usage: check-native.ts <${LANGS.join("|")}> [slug…]`);
    process.exit(2);
  }
  const { checked, problems } = await checkLanguage(lang as Lang, slugs);
  for (const p of problems) console.log(p);
  console.log(`${lang}: ${checked} page(s) checked, ${problems.length} problem(s)`);
  process.exit(problems.length ? 1 : 0);
}
main();
