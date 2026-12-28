import { rewrittenSlugs, type Lang } from "@/scripts/native-lib";
import existing from "./native-existing-slugs.json";

/** Pages that existed before the native rewrite and have not been rewritten yet. */
export function legacySlugs(lang: Lang): Set<string> {
  const done = new Set(rewrittenSlugs(lang));
  return new Set(existing[lang].filter((s) => !done.has(s)));
}
