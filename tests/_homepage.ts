/**
 * The homepage source for text-reading tests. Dec 2026: the body moved from the
 * route into HomeView (shared with /hi, /ta, …) and the words into the English
 * dictionary, so all three are read together.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

export function homepageSource(): string {
  return ["app/(marketing)/page.tsx", "components/home/HomeView.tsx", "content/home/i18n/en.ts"]
    .map((p) => readFileSync(join(__dirname, "..", p), "utf8"))
    .join("\n");
}
