/**
 * Shared by native-source, check-native, native-progress and
 * tests/native-guides.test.ts. Never imported by app code.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { publishedParameterPages, getParameterPage } from "@/content/parameters/data";
import type { ParameterPageContent } from "@/content/parameters/types";
import { foodSummaryForParameter } from "@/content/foods/data";
import { ORBIT_TOPICS } from "@/content/home/orbit";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"] as const;
export type Lang = (typeof LANGS)[number];

/** The fields both page models share. */
export interface NativePage {
  lang?: string;
  slug: string;
  enSlug: string;
  testName: string;
  h1: string;
  metaDescription: string;
  intro: string;
  whatItMeasures: string;
  rangeFact: string;
  citation: string;
  lowMeans: string;
  highMeans: string;
  cannotTellYou?: string;
  foodsNote?: string;
  foodHubSlug?: string;
  faqs: { q: string; a: string }[];
  lastReviewed: string;
  publishEnv?: string;
}

export interface Sidecar {
  lowMeans: string;
  highMeans: string;
  cannotTellYou: string;
  faqAnswers: string[];
}

/* ------------------------------ loading --------------------------------- */

/** Loads ONE language, so another writer's half-saved file cannot break it. */
export async function loadPages(lang: Lang): Promise<{ old: NativePage[]; added: NativePage[] }> {
  const added: NativePage[] = (await import(/* @vite-ignore */ `../content/i18n/${lang}/index`)).NEW_PAGES;
  const all: NativePage[] =
    lang === "hi"
      ? (await import("../content/hi/parameters")).HINDI_PARAMETERS
      : (await import(/* @vite-ignore */ `../content/i18n/${lang}`))[`${lang.toUpperCase()}_PAGES`];
  return { old: lang === "hi" ? all.slice(0, all.length - added.length) : all, added };
}

export async function loadLabels(lang: Exclude<Lang, "hi">): Promise<Record<string, string>> {
  return (await import(/* @vite-ignore */ `../content/i18n/${lang}`))[`${lang.toUpperCase()}_LABELS`];
}

export const PROGRESS_FILE = join(ROOT, "prompts/data/native-progress.json");
export type Progress = Record<string, { done: string[]; rewritten: string[] }>;

function readJson<T>(path: string, fallback: T): T {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : fallback;
}

export function readProgress(): Progress {
  return readJson<Progress>(PROGRESS_FILE, {});
}

/** Old pages recorded as rewritten (progress file + the writer's own list). */
export function rewrittenSlugs(lang: Lang): string[] {
  const own = readJson<string[]>(join(ROOT, `content/i18n/${lang}/rewritten.json`), []);
  return [...new Set([...(readProgress()[lang]?.rewritten ?? []), ...own])].sort();
}

/** Part files on disk that the language index forgot to import. */
export function unregisteredParts(lang: Lang): string[] {
  const dir = join(ROOT, `content/i18n/${lang}`);
  const index = readFileSync(join(dir, "index.ts"), "utf8");
  return readdirSync(dir).filter(
    (f) => /^part-\d+\.ts$/.test(f) && !index.includes(`./${f.slice(0, -3)}"`),
  );
}

export function sidecarPath(lang: string, slug: string): string {
  return join(ROOT, `content/i18n/_checks/${lang}/${slug}.json`);
}
export function readSidecar(lang: string, slug: string): Sidecar | null {
  return readJson<Sidecar | null>(sidecarPath(lang, slug), null);
}

/* --------------------------- English source ------------------------------ */

/** The one older page that covers three English tests. */
const COMBINED: Record<string, { extra: string[]; rangeFact: string }> = {
  "thyroid-profile": {
    extra: ["total-t3", "total-t4"],
    rangeFact: "TSH 0.4–4.0 mIU/L; Total T3 80–200 ng/dL; Total T4 5.0–12.0 µg/dL [ATA, 2014]",
  },
};

const PROSE_RANGE =
  /what a value means|laboratories|widely used|often (quoted|below)|reference population|derived from|see lab|no single|no standalone/i;
const BODY_NOTE =
  /\s*\((ICMR|WHO|CLSI|NIH|AHA|ADA|ESC|IFCC|Endocrine|Institute|International|NCEP|NACB)[^()]*\)\s*$/;

/** The range a native page must copy. "" = the English page has no clean one. */
export function rangeFactFor(p: ParameterPageContent): string {
  const raw = (p.hasIndiaRange ? p.normalRange.india : p.normalRange.global)
    .replace(/\s*\[[^\]]*\]\s*$/, "")
    .replace(BODY_NOTE, "")
    .trim();
  const clean = (/\d/.test(raw) || raw === "Negative") && raw.length <= 150 && !PROSE_RANGE.test(raw);
  return clean ? `${raw} ${p.citation}` : "";
}

export function expectedRangeFact(page: { slug: string; enSlug: string }): string {
  return COMBINED[page.slug]?.rangeFact ?? rangeFactFor(getParameterPage(page.enSlug)!);
}

export function foodHubFor(enSlug: string): string | undefined {
  return foodSummaryForParameter(enSlug)?.hub.slug;
}

function englishText(page: { slug: string; enSlug: string }): string {
  const slugs = [page.enSlug, ...(COMBINED[page.slug]?.extra ?? [])];
  return slugs.map((s) => JSON.stringify(getParameterPage(s))).join(" ");
}

/** English slugs, most-uploaded first. */
export function prioritySlugs(): string[] {
  const all = publishedParameterPages();
  const order = [...ORBIT_TOPICS.flatMap((t) => t.markers.map((m) => m.slug))];
  for (const panel of ["cbc", "lipid", "thyroid", "liver", "kidney", "diabetes", "vitamins"] as const)
    order.push(...all.filter((p) => p.panels.includes(panel)).map((p) => p.slug));
  order.push(...all.map((p) => p.slug));
  const known = new Set(all.map((p) => p.slug));
  return [...new Set(order)].filter((s) => known.has(s));
}

/* ------------------------------- checks ---------------------------------- */

const SCRIPT: Partial<Record<Lang, RegExp>> = {
  hi: /[\u0900-\u097F]/g,
  bn: /[\u0980-\u09FF]/g,
  te: /[\u0C00-\u0C7F]/g,
  ta: /[\u0B80-\u0BFF]/g,
  kn: /[\u0C80-\u0CFF]/g,
  ml: /[\u0D00-\u0D7F]/g,
  ar: /[\u0600-\u06FF]/g,
};
/** Zero of each native digit set. */
const DIGIT_ZEROS = [0x0966, 0x09e6, 0x0c66, 0x0be6, 0x0ce6, 0x0d66, 0x0660, 0x06f0];
const NATIVE_DIGIT = /[०-९০-৯౦-౯௦-௯೦-೯൦-൯٠-٩۰-۹]/g;

const toWestern = (s: string) =>
  s
    .replace(NATIVE_DIGIT, (c) => {
      const code = c.charCodeAt(0);
      return String(code - DIGIT_ZEROS.find((z) => code >= z && code <= z + 9)!);
    })
    .replace(/\u066B/g, ".")
    .replace(/\u066C/g, ",");

export function numbersIn(text: string, lang: string = "en"): string[] {
  return (toWestern(text).match(/\d+(?:[.,]\d+)*/g) ?? []).map((raw) => {
    let n = raw;
    if (lang === "es" || lang === "pt") {
      if (/^\d{1,3}(\.\d{3})+$/.test(n)) n = n.replace(/\./g, "");
      else if (/^\d+,\d{1,2}$/.test(n)) n = n.replace(",", ".");
    }
    n = n.replace(/,/g, "");
    return String(Number.isNaN(Number(n)) ? n : Number(n));
  });
}

const NUMBER_WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Phrases the older per-language tests already ban on every page. */
export const BANNED: Record<Lang, string[]> = {
  hi: ["ठीक करता है", "ठीक कर देता", "इलाज", "दवाई", "दवा दें"],
  bn: ["নিরাময় করে", "ওষুধ", "রোগ নির্ণয়", "সুস্থ করবে"],
  te: ["నయం చేస్తుంది", "చికిత్స చేస్తుంది", "దివ్యౌషధం", "బాగు చేస్తుంది", "నివారిస్తుంది", "ఖచ్చితమైన మందు", "నయమవుతుంది"],
  ta: [],
  kn: ["ಗುಣಪಡಿಸುತ್ತದೆ", "ವಾಸಿಮಾಡುತ್ತದೆ", "ಚಿಕಿತ್ಸೆ ನೀಡುತ್ತದೆ", "ನಿವಾರಿಸುತ್ತದೆ", "ಶಾಶ್ವತ ಪರಿಹಾರ", "ಸಿದ್ಧೌಷಧ", "ರಾಮಬಾಣ", "ಗುಣವಾಗುತ್ತದೆ"],
  ml: ["പൂർണ്ണമായി മാറ്റുന്നു", "ഭേദമാക്കും", "സുഖപ്പെടുത്തുന്നു", "സുഖമാക്കും", "ചികിത്സിച്ചു മാറ്റാം", "ഒറ്റമൂലി", "ഇതിനുള്ള മരുന്ന്", "ശാശ്വത പരിഹാരം"],
  es: ["cura", "trata", "medicamento", "diagnosticar", "sanará"],
  pt: ["cura", "trata", "medicamento", "diagnosticar", "vai curar"],
  ar: ["يشفي", "علاج", "دواء", "تشخيص", "سيشفيك"],
};
const BANNED_ENGLISH = ["cures", "will cure", "medicine for", "will fix", "diagnose"];

/** Avoid words found at the start of a word (anywhere, for Arabic prefixes). */
export function avoidWordsIn(text: string, lang: Lang): string[] {
  return (AVOID_WORDS[lang] ?? []).filter((w) => {
    if (lang === "ar") return text.includes(w);
    const end = lang === "es" || lang === "pt" ? "(?![\\p{L}\\p{M}])" : "";
    return new RegExp(`(?<![\\p{L}\\p{M}])${w}${end}`, "iu").test(text);
  });
}

export const MAX_WORDS = 25;

export function longSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।॥؟])\s+|\n+/)
    .filter((s) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length > MAX_WORDS);
}

/** Share of native-script characters among native + Latin letters. */
export function nativeShare(text: string, lang: Lang): number {
  const re = SCRIPT[lang];
  if (!re) return 1;
  const native = text.match(re)?.length ?? 0;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  return native / (native + latin || 1);
}

export function checkSidecar(page: NativePage, side: Sidecar | null): string[] {
  if (!side) return ["sidecar file is missing"];
  const out: string[] = [];
  const answers = Array.isArray(side.faqAnswers) ? side.faqAnswers : [];
  if (answers.length !== page.faqs.length)
    out.push(`sidecar faqAnswers has ${answers.length}, page has ${page.faqs.length} FAQs`);
  const fields: [string, unknown][] = [
    ["lowMeans", side.lowMeans],
    ["highMeans", side.highMeans],
    ["cannotTellYou", side.cannotTellYou],
    ...answers.map((a, i): [string, unknown] => [`faqAnswers[${i}]`, a]),
  ];
  for (const [name, value] of fields) {
    if (typeof value !== "string" || !value.trim()) {
      out.push(`sidecar ${name} is empty`);
      continue;
    }
    if ([...value].some((c) => /\p{L}/u.test(c) && !/[A-Za-zµμβαÀ-ÿ]/.test(c)))
      out.push(`sidecar ${name} must be plain English`);
    for (const v of diagnosticInferenceViolations(value)) out.push(`sidecar ${name} names a condition (T2): "${v}"`);
    for (const v of predictionViolations(value)) out.push(`sidecar ${name} predicts (T3): "${v}"`);
  }
  return out;
}

const REQUIRED = [
  "slug", "enSlug", "testName", "h1", "metaDescription", "intro", "whatItMeasures",
  "citation", "lowMeans", "highMeans", "cannotTellYou", "lastReviewed",
] as const;

/** Every rule a new or rewritten page must pass. Empty = clean. */
export function checkPage(lang: Lang, page: NativePage, side: Sidecar | null): string[] {
  const out: string[] = [];
  for (const k of REQUIRED) if (typeof page[k] !== "string" || !page[k]!.trim()) out.push(`${k} is missing`);
  if (typeof page.rangeFact !== "string") out.push("rangeFact is missing");
  if (!Array.isArray(page.faqs) || page.faqs.length < 5 || page.faqs.some((f) => !f.q?.trim() || !f.a?.trim()))
    out.push("needs at least 5 FAQs, each with q and a");
  if (lang !== "hi" && (page.lang !== lang || page.publishEnv !== "production"))
    out.push(`needs lang "${lang}" and publishEnv "production"`);
  const en = getParameterPage(page.enSlug);
  if (!en) out.push(`enSlug "${page.enSlug}" is not an English page`);
  if (out.length || !en) return out;

  const range = expectedRangeFact(page);
  if (page.rangeFact !== range) out.push(`rangeFact must be exactly ${JSON.stringify(range)}`);
  if (page.citation !== en.citation) out.push(`citation must be exactly ${JSON.stringify(en.citation)}`);
  const meta = page.metaDescription.length;
  const [min, max] = lang === "hi" ? [120, 154] : [50, 154];
  if (meta < min || meta > max) out.push(`metaDescription is ${meta} characters, needs ${min}–${max}`);
  const hub = foodHubFor(page.enSlug);
  if (page.foodHubSlug && page.foodHubSlug !== hub)
    out.push(hub ? `foodHubSlug must be "${hub}"` : "no food hub for this test: remove foodHubSlug");
  if (page.foodsNote && !hub && !en.foodSources) out.push("English page has no food note: remove foodsNote");

  const fields: [string, string][] = [
    ["h1", page.h1], ["metaDescription", page.metaDescription], ["intro", page.intro],
    ["whatItMeasures", page.whatItMeasures], ["lowMeans", page.lowMeans], ["highMeans", page.highMeans],
    ["cannotTellYou", page.cannotTellYou!], ["foodsNote", page.foodsNote ?? ""],
    ...page.faqs.flatMap((f, i): [string, string][] => [[`faqs[${i}].q`, f.q], [`faqs[${i}].a`, f.a]]),
  ];
  const source = englishText(page);
  const allowed = new Set(numbersIn(source));
  NUMBER_WORDS.forEach((w, i) => {
    if (new RegExp(`\\b${w}\\b`, "i").test(source)) allowed.add(String(i + 1));
  });
  // Verbatim English facts and test names do not count as prose.
  const prose = (s: string) =>
    [page.rangeFact, page.citation].filter(Boolean).reduce((t, v) => t.split(v).join(" "), s);

  for (const [name, value] of fields) {
    if (!value) continue;
    if (value.match(NATIVE_DIGIT)) out.push(`${name}: use 0-9, not native digits`);
    const extra = numbersIn(value, lang).filter((n) => !allowed.has(n));
    if (extra.length) out.push(`${name}: number not on the English page: ${extra.join(", ")}`);
    for (const w of avoidWordsIn(value, lang)) out.push(`${name}: avoid word "${w}"`);
    for (const b of BANNED[lang]) if (value.includes(b)) out.push(`${name}: banned phrase "${b}"`);
    for (const b of BANNED_ENGLISH) if (value.toLowerCase().includes(b)) out.push(`${name}: banned word "${b}"`);
    for (const s of longSentences(prose(value))) out.push(`${name}: sentence over ${MAX_WORDS} words: "${s}"`);
  }
  if (SCRIPT[lang]) {
    if (nativeShare(page.h1, lang) === 0) out.push("h1 is not in the language's script");
    const share = nativeShare(prose(fields.map(([, v]) => v).join(" ")), lang);
    if (share < 0.6) out.push(`page is mostly English (${Math.round(share * 100)}% native)`);
    for (const k of ["intro", "lowMeans", "highMeans", "cannotTellYou"] as const)
      if (nativeShare(prose(page[k]!), lang) < 0.4) out.push(`${k} is mostly English`);
  }
  return [...out, ...checkSidecar(page, side)];
}

/**
 * Check one language. With no slugs: every new page and every rewritten page.
 * Older pages that were not rewritten are left alone.
 */
export async function checkLanguage(lang: Lang, slugs: string[] = []): Promise<{ checked: number; problems: string[] }> {
  const { old, added } = await loadPages(lang);
  const rewritten = rewrittenSlugs(lang);
  const all = [...old, ...added];
  const problems: string[] = [];
  for (const f of unregisteredParts(lang)) problems.push(`${lang}/${f} is not imported by index.ts`);
  for (const s of [...slugs, ...rewritten])
    if (!all.some((p) => p.slug === s)) problems.push(`${lang}/${s}: no such page`);
  const covered = new Set(old.map((p) => p.enSlug));
  for (const p of added) {
    if (p.slug !== p.enSlug) problems.push(`${lang}/${p.slug}: a new page's slug must equal enSlug`);
    if (covered.has(p.enSlug)) problems.push(`${lang}/${p.slug}: ${p.enSlug} already has a page`);
    covered.add(p.enSlug);
  }
  const targets = slugs.length
    ? all.filter((p) => slugs.includes(p.slug))
    : [...added, ...old.filter((p) => rewritten.includes(p.slug))];
  for (const p of targets)
    for (const problem of checkPage(lang, p, readSidecar(lang, p.slug))) problems.push(`${lang}/${p.slug}: ${problem}`);
  const metas = new Map<string, string>();
  for (const p of all) {
    const first = metas.get(p.metaDescription);
    if (first) problems.push(`${lang}/${p.slug}: same metaDescription as ${first}`);
    else metas.set(p.metaDescription, p.slug);
  }
  const needsLabel = lang !== "hi" && targets.some((p) => p.cannotTellYou);
  if (needsLabel && !(await loadLabels(lang as Exclude<Lang, "hi">)).cannotTellYou)
    problems.push(`${lang}: add a "cannotTellYou" heading to ${lang.toUpperCase()}_LABELS in content/i18n/${lang}`);
  return { checked: targets.length, problems };
}
