/**
 * tests/growth-hindi.test.ts — GROWTH Tasks 6-7. The Hindi parameter pages are in
 * Devanagari, cited to the same sources as the English pages, carry no health
 * claim / diagnosis / medicine, and link to their English counterpart. Iterates
 * every HINDI_PARAMETERS entry, so it validates both Task 6 (haemoglobin) and
 * Task 7 (the four more pages).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { HINDI_PARAMETERS, getHindiParameter } from "@/content/hi/parameters";
import { getParameterPage } from "@/content/parameters/data";
import { expectedRangeFact } from "@/scripts/native-lib";

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/hi/parameters/[slug]/page.tsx"), "utf8");

const DEVANAGARI = /[ऀ-ॿ]/;
// Banned Hindi phrases (health-claim / diagnosis / medicine) — Task 6 negative test.
const BANNED_HI = ["ठीक करता है", "ठीक कर देता", "इलाज", "दवाई", "दवा दें"];

describe("GROWTH Tasks 6-7 — Hindi parameter pages", () => {
  it("every page has a Devanagari H1 and 120–155 char meta", () => {
    for (const p of HINDI_PARAMETERS) {
      expect(DEVANAGARI.test(p.h1), `${p.slug} h1 devanagari`).toBe(true);
      expect(p.metaDescription.length, `${p.slug} meta`).toBeGreaterThanOrEqual(120);
      expect(p.metaDescription.length, `${p.slug} meta`).toBeLessThanOrEqual(155);
    }
  });

  it("each links to a real published English parameter (hreflang counterpart)", () => {
    for (const p of HINDI_PARAMETERS) {
      expect(getParameterPage(p.enSlug), `${p.slug} → ${p.enSlug}`).not.toBeNull();
    }
  });

  it("each carries the cited range and ≥4 Hindi FAQs", () => {
    for (const p of HINDI_PARAMETERS) {
      // "" only where the English page has no clean range to copy.
      expect(p.rangeFact, p.slug).toBe(p.rangeFact.trim());
      if (!p.rangeFact) expect(expectedRangeFact(p), p.slug).toBe("");
      expect(p.citation, p.slug).toMatch(/\[[^\]]+\]/);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      for (const f of p.faqs) {
        expect(DEVANAGARI.test(f.q), `${p.slug} faq q devanagari`).toBe(true);
      }
    }
  });

  it("no banned health-claim / diagnosis / medicine phrasing (any language)", () => {
    for (const p of HINDI_PARAMETERS) {
      const blob = [
        p.intro, p.whatItMeasures, p.lowMeans, p.highMeans, p.foodsNote ?? "",
        ...p.faqs.flatMap((f) => [f.q, f.a]),
      ].join(" ");
      for (const b of BANNED_HI) expect(blob.includes(b), `${p.slug}: "${b}"`).toBe(false);
      // English boundary terms too.
      for (const b of ["diagnose", "cure", "you have anaemia"]) {
        expect(blob.toLowerCase().includes(b), `${p.slug}: "${b}"`).toBe(false);
      }
    }
  });

  it("haemoglobin page exists with an iron-foods section linking the English hub", () => {
    const hb = getHindiParameter("hemoglobin");
    expect(hb).not.toBeNull();
    expect(hb!.foodsNote, "foods note").toBeTruthy();
    expect(hb!.foodHubSlug).toBe("iron-rich-foods");
  });

  it("the route emits inLanguage 'hi' JSON-LD and hreflang alternates", () => {
    expect(route).toMatch(/inLanguage:\s*"hi"/);
    expect(route).toMatch(/languages:\s*\{[^}]*hi:/);
    expect(route).toMatch(/lang="hi"/);
  });
});
