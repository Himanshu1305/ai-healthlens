/**
 * lib/foods/validate.ts — the nutrient-hub content contract (FOODS F1–F8).
 *
 * Lives in lib/ (NOT content/) on purpose: it holds the banned-phrase regexes
 * (which necessarily spell out words like "cure"/"treat"), and content/ is scanned
 * by verify-content's banned-term guard — so keeping these patterns here prevents a
 * self-inflicted false positive. `validateHub` is the single source of truth,
 * imported by content/foods/data.ts, scripts/verify-content.ts and the tests.
 */
import type { NutrientHub } from "@/content/foods/types";

/** Only the composition table may cite these (Indian + global composition data). */
const ALLOWED_FIGURE_SOURCES = new Set(["ICMR-NIN", "USDA"]);

/**
 * A NUTRIENT figure in prose ("17 mg", "2.4 µg", "600 IU", "10%") must be cited.
 * The bare-gram "100 g" basis is deliberately excluded (these micronutrients are
 * measured in mg/µg/IU, never grams).
 */
const FIGURE_RE = /\d+(?:\.\d+)?\s*(?:mg|µg|mcg|iu|%)\b/i;
const CITATION_RE = /\[[^\]]+\]/;

/** F2/F3/F4 — health-claim, hedge and diagnosis phrasing forbidden on these pages. */
const BANNED_PHRASES: Array<[RegExp, string]> = [
  [/\bwidely considered\b/i, 'the hedge "widely considered" (F3)'],
  [/\bbest\s+(?:food|fruit|vegetable|source|choice)s?\s+(?:for|to)\b/i, 'a "best food for X" health claim (F2)'],
  [/\b(?:eat|add|include|have|take)\b[^.]*\bto\s+(?:fix|treat|raise|boost|increase|correct|reverse|beat|cure)\b/i, 'an "eat X to fix Y" instruction (F2)'],
  [/\bwill\s+(?:raise|boost|increase|fix|correct|reverse|cure)\s+your\b/i, 'a "will raise your…" claim (F2)'],
  [/\b(?:fixes|treats|reverses|beats|cures)\s+(?:your\s+|low\s+|high\s+)?(?:iron|b12|vitamin|calcium|magnesium|an[ae]mia|deficiency)\b/i, "a treatment claim (F2)"],
  [/\byou\s+(?:are|'re)\s+(?:deficient|an[ae]mic)\b/i, "a diagnosis of the reader (F4)"],
];

const isHttps = (u: string) => /^https:\/\/\S+$/.test(u);

function proseTexts(hub: NutrientHub): string[] {
  return [
    hub.opening,
    hub.tableIntro,
    hub.parameterIntro,
    ...(hub.absorption ? [hub.absorption.intro, ...hub.absorption.points.map((p) => p.text)] : []),
    ...(hub.vegetarian ? [hub.vegetarian.body] : []),
    ...(hub.extra ? [hub.extra.body] : []),
    ...(hub.parameterSummary ? [hub.parameterSummary.note] : []),
    ...hub.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

/** Validate one hub. Returns human-readable violations (empty = valid). */
export function validateHub(hub: NutrientHub): string[] {
  const errs: string[] = [];
  const at = (s: string) => `${hub.slug}: ${s}`;

  // SEO shape (F7).
  if (hub.title.length > 60) errs.push(at(`title ${hub.title.length} chars > 60`));
  if (hub.metaDescription.length < 120 || hub.metaDescription.length > 155)
    errs.push(at(`meta description ${hub.metaDescription.length} chars, need 120–155`));
  if (!hub.h1.trim()) errs.push(at("empty H1"));

  // F1 — every composition figure is cited to ICMR-NIN or USDA.
  if (hub.foods.length === 0) errs.push(at("composition table is empty"));
  for (const f of hub.foods) {
    if (!Number.isFinite(f.per100g)) errs.push(at(`"${f.food}" has a non-numeric value`));
    if (!f.source?.body?.trim()) errs.push(at(`"${f.food}" figure has no citation body (F1)`));
    else if (!ALLOWED_FIGURE_SOURCES.has(f.source.body))
      errs.push(at(`"${f.food}" cites "${f.source.body}" — must be ICMR-NIN or USDA (F1)`));
    // The document title lives in `document` (preferred) or `detail` (Source's
    // historical title field) — a food figure MUST name the document (F1).
    if (!(f.source?.document || f.source?.detail || "").trim())
      errs.push(at(`"${f.food}" citation has no document title (F1)`));
    if (!f.unit?.trim()) errs.push(at(`"${f.food}" has no unit`));
  }

  // F8 / spec — at least 6 FAQ pairs.
  if (hub.faqs.length < 6) errs.push(at(`only ${hub.faqs.length} FAQ pairs (<6)`));
  for (const f of hub.faqs) if (!f.q.trim() || !f.a.trim()) errs.push(at("an empty FAQ pair"));

  // ≥1 link to the matching parameter page (the mesh + F9).
  if (hub.parameterLinks.length === 0) errs.push(at("no parameter link (mesh broken)"));

  // Phase 6 — the parameter card reuses cited FoodRows: every pick must resolve to
  // a real food in THIS hub (so the card can never introduce an uncited number),
  // and the note must be figure-free (its numbers would be uncited prose).
  if (hub.parameterSummary) {
    const { picks, note } = hub.parameterSummary;
    if (picks.length < 3 || picks.length > 5)
      errs.push(at(`parameterSummary has ${picks.length} picks, need 3–5`));
    for (const name of picks)
      if (!hub.foods.some((f) => f.food === name))
        errs.push(at(`parameterSummary pick "${name}" is not in the composition table`));
    if (FIGURE_RE.test(note))
      errs.push(at("parameterSummary note carries a figure (must be figure-free)"));
  }

  // Sources section present.
  if (hub.sources.length === 0) errs.push(at("no sources listed"));
  for (const s of hub.sources) {
    if (!s.document.trim()) errs.push(at("a source with no document title"));
    if (!isHttps(s.url)) errs.push(at(`source url is not absolute https: "${s.url}"`));
  }

  // F6 — every image is Wikimedia, licensed and attributed with real alt text.
  for (const img of hub.images) {
    if (!img.alt.trim() || /^image of/i.test(img.alt)) errs.push(at(`image has weak/empty alt: "${img.alt}"`));
    if (!img.credit.trim()) errs.push(at("image has no attribution credit"));
    if (!img.licenceName.trim()) errs.push(at("image has no licence name"));
    if (!isHttps(img.licenceUrl) || !isHttps(img.sourceUrl)) errs.push(at("image licence/source URL not absolute https"));
    if (!/commons\.wikimedia\.org|upload\.wikimedia\.org/.test(img.sourceUrl))
      errs.push(at("image is not from Wikimedia Commons (F6)"));
  }

  // F2/F3/F4 — banned health-claim / hedge / diagnosis phrasing.
  const allText = proseTexts(hub).join("  ");
  for (const [re, label] of BANNED_PHRASES) if (re.test(allText)) errs.push(at(`contains ${label}`));

  // F1 for PROSE — any nutrient figure stated in prose must carry a citation.
  for (const t of proseTexts(hub)) {
    if (FIGURE_RE.test(t) && !CITATION_RE.test(t))
      errs.push(at(`prose figure without a citation: "${t.slice(0, 60)}…"`));
  }

  return errs;
}
