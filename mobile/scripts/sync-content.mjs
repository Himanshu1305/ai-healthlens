/**
 * Copies the homepage's health topics (sample values + English and Hindi words)
 * from the website into src/generated/topics.json, so the app and the site say
 * the same thing. Run `npm run content` after the website's text changes.
 */
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const code = `
import { ORBIT_TOPICS } from "./content/home/orbit";
import { en } from "./content/home/i18n/en";
import { hi } from "./content/home/i18n/hi";
const words = (d: any, t: any) => ({
  label: d.topics[t.key].label,
  headline: d.topics[t.key].headline,
  markers: Object.fromEntries(t.markers.map((m: any) => [m.slug, d.topics[t.key].markers[m.slug]])),
});
console.log(JSON.stringify(ORBIT_TOPICS.map((t) => ({
  key: t.key, color: t.color,
  markers: t.markers.map((m) => ({ slug: m.slug, value: m.us[0], unit: m.us[1], flag: m.flag })),
  en: words(en, t), hi: words(hi, t),
}))));`;
const out = execFileSync("npx", ["tsx", "-e", code], { cwd: root, encoding: "utf8" });
writeFileSync(new URL("../src/generated/topics.json", import.meta.url), JSON.stringify(JSON.parse(out), null, 1) + "\n");
