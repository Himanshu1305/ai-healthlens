/**
 * lib/foods/validate-food-page.ts — the individual FOOD PAGE content contract
 * (BIGBATCH G1–G5). Lives in lib/ (NOT content/) on purpose, like validateHub: it
 * spells out banned words ("cures"/"treats") that verify-content's banned-term scan
 * of content/ would otherwise flag. This is the single source of truth for the
 * generation script's validator, scripts/verify-content.ts, and the tests.
 */
import type { FoodPage } from "@/content/foods/food-page-types";

const ALLOWED_FIGURE_SOURCES = new Set(["ICMR-NIN", "USDA"]);

// A nutrient figure stated in PROSE ("2.7 mg", "40 IU", "10%", "18 kcal") must be
// cited. Grams/kcal appear in prose descriptions too, so include them here (the
// table itself carries a structured source per row, checked separately).
const FIGURE_RE = /\d+(?:\.\d+)?\s*(?:mg|µg|mcg|iu|kcal|%)\b/i;
const CITATION_RE = /\[[^\]]+\]/;

/** BIGBATCH G2/G3/G4/G5 — the forbidden phrases for a food page. */
const BANNED_PHRASES: Array<[RegExp, string]> = [
  [/\bwidely considered\b/i, 'the hedge "widely considered" (G3)'],
  [/\bbest\s+(?:food|fruit|vegetable|source|choice)s?\s+(?:for|to)\b/i, 'a "best food/fruit for X" claim (G2)'],
  [/\b(?:eat|add|include|have|take)\b[^.]*\bto\s+(?:fix|treat|raise|lower|boost|increase|reduce|correct|reverse|beat|cure|prevent)\b/i, 'an "eat this to fix/lower Y" instruction (G2)'],
  [/\bwill\s+(?:raise|lower|boost|increase|reduce|fix|correct|reverse|cure|prevent)\b/i, 'a "will raise/lower…" claim (G2)'],
  [/\b(?:cures?|treats?|prevents?|reverses?|beats?)\s+(?:your\s+|a\s+|low\s+|high\s+)?(?:iron|b12|vitamin|calcium|magnesium|an[ae]mia|deficiency|diabetes|cholesterol|disease|cancer)\b/i, "a cure/treat/prevent claim (G2)"],
  [/\bdiagnos(?:e|is|ing)\b/i, "diagnosis language (G4)"],
  [/\byou\s+(?:are|'re)\s+(?:deficient|an[ae]mic|diabetic)\b/i, "a diagnosis of the reader (G4)"],
];

const isHttps = (u: string) => /^https:\/\/\S+$/.test(u);

function proseTexts(p: FoodPage): string[] {
  return [
    p.opening,
    ...(p.vegNotes ? [p.vegNotes] : []),
    ...p.parameterLinks.map((l) => l.fact),
    ...p.faqs.flatMap((f) => [f.q, f.a]),
  ];
}

/** Validate one food page. Returns human-readable violations (empty = valid). */
export function validateFoodPage(page: FoodPage): string[] {
  const errs: string[] = [];
  const at = (s: string) => `${page.slug}: ${s}`;

  // SEO shape.
  if (!page.slug || !/^[a-z0-9-]+$/.test(page.slug)) errs.push(at("invalid slug"));
  if (page.title.length > 70) errs.push(at(`title ${page.title.length} chars > 70`));
  if (page.metaDescription.length < 120 || page.metaDescription.length > 155)
    errs.push(at(`meta description ${page.metaDescription.length} chars, need 120–155`));
  if (!page.h1.trim()) errs.push(at("empty H1"));

  // G1 — the nutrition table: ≥8 nutrients, every figure cited to ICMR-NIN or USDA.
  if (page.nutrients.length < 8) errs.push(at(`only ${page.nutrients.length} nutrients (<8)`));
  for (const n of page.nutrients) {
    if (!Number.isFinite(n.per100g)) errs.push(at(`"${n.nutrient}" has a non-numeric value`));
    if (!n.source?.body?.trim()) errs.push(at(`"${n.nutrient}" figure has no citation body (G1)`));
    else if (!ALLOWED_FIGURE_SOURCES.has(n.source.body))
      errs.push(at(`"${n.nutrient}" cites "${n.source.body}" — must be ICMR-NIN or USDA (G1)`));
    if (!(n.source?.document || n.source?.detail || "").trim())
      errs.push(at(`"${n.nutrient}" citation has no document title (G1)`));
    if (!n.unit?.trim()) errs.push(at(`"${n.nutrient}" has no unit`));
  }

  // ≥5 FAQ pairs.
  if (page.faqs.length < 5) errs.push(at(`only ${page.faqs.length} FAQ pairs (<5)`));
  for (const f of page.faqs) if (!f.q.trim() || !f.a.trim()) errs.push(at("an empty FAQ pair"));

  // ≥1 real parameter link (the mesh). Each carries a cited fact.
  if (page.parameterLinks.length === 0) errs.push(at("no parameter link (mesh broken)"));
  for (const l of page.parameterLinks) {
    if (!/^[a-z0-9-]+$/.test(l.parameterSlug || "")) errs.push(at(`parameter link has a bad slug "${l.parameterSlug}"`));
    if (!l.fact?.trim()) errs.push(at(`parameter link to "${l.parameterSlug}" has no fact`));
  }

  // Sources present + https.
  if (page.sources.length === 0) errs.push(at("no sources listed"));
  for (const s of page.sources) {
    if (!s.document?.trim()) errs.push(at("a source with no document title"));
    if (!isHttps(s.url)) errs.push(at(`source url is not absolute https: "${s.url}"`));
  }

  // G2/G3/G4/G5 — banned health-claim / hedge / diagnosis phrasing.
  const allText = proseTexts(page).join("  ");
  for (const [re, label] of BANNED_PHRASES) if (re.test(allText)) errs.push(at(`contains ${label}`));

  // G1 for PROSE — any nutrient figure in prose must carry a citation.
  for (const t of proseTexts(page)) {
    if (FIGURE_RE.test(t) && !CITATION_RE.test(t))
      errs.push(at(`prose figure without a citation: "${t.slice(0, 60)}…"`));
  }

  return errs;
}
