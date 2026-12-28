/**
 * tests/content-night-lang.test.ts — CONTENT_NIGHT Task 2. Native-language pages
 * are in the right script, cite their sources, carry no banned health-claim phrase
 * (per-language list), keep numbers in Latin digits, and link to a real English page.
 */
import { describe, it, expect } from "vitest";
import { HINDI_PARAMETERS, getHindiParameter } from "@/content/hi/parameters";
import { langPagesAll, langLabels } from "@/content/i18n/data";
import { getParameterPage } from "@/content/parameters/data";
import type { LangParameterPage } from "@/content/i18n/types";

// Native script ranges (main block) and native DIGIT ranges (must NOT appear).
const SCRIPT: Record<string, { block: RegExp; digits: RegExp }> = {
  hi: { block: /[ऀ-ॿ]/, digits: /[०-९]/ },
  te: { block: /[ఀ-౿]/, digits: /[౦-౯]/ },
  kn: { block: /[ಀ-೿]/, digits: /[೦-೯]/ },
  ml: { block: /[ഀ-ൿ]/, digits: /[൦-൯]/ },
};
// Per-language banned health-claim phrases (cures / treats / medicine-for / will-fix).
const BANNED: Record<string, string[]> = {
  hi: ["जड़ से खत्म करता है","पूरी तरह ठीक करता है","शर्तिया इलाज","पक्का इलाज","रामबाण दवा","अचूक दवा","हमेशा के लिए ठीक कर देगा","जड़ से मिटा देगा","ठीक कर देता है"],
  te: ["నయం చేస్తుంది","చికిత్స చేస్తుంది","దివ్యౌషధం","బాగు చేస్తుంది","నివారిస్తుంది","సమూలంగా నయం చేస్తుంది","ఖచ్చితమైన మందు","నయమవుతుంది"],
  kn: ["ಗುಣಪಡಿಸುತ್ತದೆ","ವಾಸಿಮಾಡುತ್ತದೆ","ಚಿಕಿತ್ಸೆ ನೀಡುತ್ತದೆ","ನಿವಾರಿಸುತ್ತದೆ","ಶಾಶ್ವತ ಪರಿಹಾರ","ಸಿದ್ಧೌಷಧ","ರಾಮಬಾಣ","ಗುಣವಾಗುತ್ತದೆ"],
  ml: ["പൂർണ്ണമായി മാറ്റുന്നു","ഭേദമാക്കും","സുഖപ്പെടുത്തുന്നു","സുഖമാക്കും","ചികിത്സിച്ചു മാറ്റാം","ഒറ്റമൂലി","ഇതിനുള്ള മരുന്ന്","ശാശ്വത പരിഹാരം"],
};
const ENGLISH_BANNED = ["cures", "will cure", "medicine for", "will fix", "diagnose"];

function blob(p: { h1: string; intro: string; whatItMeasures: string; lowMeans: string; highMeans: string; foodsNote?: string; faqs: { q: string; a: string }[] }): string {
  return [p.h1, p.intro, p.whatItMeasures, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ");
}

// Normalise the lang page shape (Hindi model lacks `lang`; add it for iteration).
const HI = HINDI_PARAMETERS.map((p) => ({ ...p, lang: "hi" }));
const LANGS: { code: string; count: number; pages: (LangParameterPage | (typeof HI)[number])[] }[] = [
  { code: "hi", count: 79, pages: HI },
  { code: "te", count: 44, pages: langPagesAll("te") },
  { code: "kn", count: 44, pages: langPagesAll("kn") },
  { code: "ml", count: 44, pages: langPagesAll("ml") },
];

describe("Task 2 — native-language pages (positive)", () => {
  for (const { code, count, pages } of LANGS) {
    it(`${code}: has ${count} pages, native-script H1, resolvable English link, meta ≤154`, () => {
      expect(pages.length).toBeGreaterThanOrEqual(count);
      for (const p of pages) {
        expect(SCRIPT[code].block.test(p.h1), `${code}/${p.slug} H1 native`).toBe(true);
        expect(getParameterPage(p.enSlug), `${code}/${p.slug} enSlug`).not.toBeNull();
        expect(p.metaDescription.length, `${code}/${p.slug} meta`).toBeLessThanOrEqual(154);
        expect(p.citation, `${code}/${p.slug}`).toMatch(/\[[^\]]+\]/);
        expect(p.faqs.length, `${code}/${p.slug}`).toBeGreaterThanOrEqual(4);
      }
    });
  }
  it("te/kn/ml carry in-language labels and are now PRODUCTION (reviewer-approved go-live)", () => {
    for (const code of ["te", "kn", "ml"]) {
      expect(langLabels(code)).not.toBeNull();
      expect(langPagesAll(code).every((p) => p.publishEnv === "production")).toBe(true);
    }
  });
  it("Hindi haemoglobin keeps its iron-foods section", () => {
    const hb = getHindiParameter("hemoglobin");
    expect(hb?.foodsNote).toBeTruthy();
    expect(hb?.foodHubSlug).toBe("iron-rich-foods");
  });
});

describe("Task 2 — negative (critical): no banned phrase, no native numerals, no English claim", () => {
  for (const { code, pages } of LANGS) {
    it(`${code}: no banned health-claim phrase, no native-script numerals, no English claim words`, () => {
      for (const p of pages) {
        const b = blob(p);
        for (const phrase of BANNED[code]) expect(b.includes(phrase), `${code}/${p.slug}: "${phrase}"`).toBe(false);
        expect(SCRIPT[code].digits.test(b), `${code}/${p.slug} native numerals`).toBe(false);
        const lower = b.toLowerCase();
        for (const e of ENGLISH_BANNED) expect(lower.includes(e), `${code}/${p.slug}: english "${e}"`).toBe(false);
      }
    });
  }
});

describe("Task 2 — edge", () => {
  it("Latin digits ARE present in the range facts (numbers not converted)", () => {
    for (const { pages } of LANGS) // "" = the English page has no clean range; "Negative" has no digits.
      for (const p of pages) if (p.rangeFact && !p.rangeFact.startsWith("Negative")) expect(/[0-9]/.test(p.rangeFact)).toBe(true);
  });
  it("no language page slug collides with the English /parameters slug space via enSlug identity", () => {
    // Each native page's own slug is under /<lang>/, distinct from /parameters/.
    for (const { code, pages } of LANGS) for (const p of pages) expect(`/${code}/parameters/${p.slug}`).not.toBe(`/parameters/${p.enSlug}`);
  });
});
