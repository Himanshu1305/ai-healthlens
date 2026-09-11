/**
 * tests/session4-hindi-patterns.test.ts — Session 4 Task 7. The 10 Hindi pattern
 * pages: Devanagari content, Q1 = "क्या मुझे चिंता करनी चाहिए?", cited common
 * causes, no banned Hindi phrases, no Devanagari numerals, resolvable links.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { HINDI_PATTERN_PAGES, getHindiPatternPage } from "@/content/hi/patterns";
import { getPatternPage } from "@/content/patterns/data";
import sitemap from "@/app/sitemap";

const root = fileURLToPath(new URL("..", import.meta.url));
const DEVANAGARI = /[ऀ-ॿ]/;
const DEVANAGARI_DIGITS = /[०-९]/;
const BANNED = ["ठीक करता है", "इलाज", "दवाई", "निदान"];

const EXPECTED = [
  "low-hemoglobin-low-mcv", "low-hemoglobin-high-mcv", "high-tsh-normal-ft4", "high-tsh-low-ft4",
  "high-hba1c-high-triglycerides-low-hdl", "high-alt-high-ggt", "high-ldl-high-triglycerides-low-hdl",
  "low-hemoglobin-high-rdw", "high-wbc-high-neutrophils", "normal-creatinine-low-egfr",
];

describe("Task 7 — Hindi pattern pages (top 10)", () => {
  it("all 10 expected patterns exist, each mirroring a real English pattern", () => {
    expect(HINDI_PATTERN_PAGES.length).toBe(10);
    for (const slug of EXPECTED) {
      expect(getHindiPatternPage(slug), slug).toBeTruthy();
      expect(getPatternPage(slug), `english ${slug}`).toBeTruthy();
    }
  });

  it("every page has a Devanagari H1 and Q1 is the standard worry question", () => {
    for (const p of HINDI_PATTERN_PAGES) {
      expect(DEVANAGARI.test(p.h1), p.slug).toBe(true);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      expect(p.faqs[0].q).toBe("क्या मुझे चिंता करनी चाहिए?");
      expect(p.commonCauses.length, p.slug).toBeGreaterThanOrEqual(2);
      for (const c of p.commonCauses) expect(c.sourceBody.trim().length, p.slug).toBeGreaterThan(0);
    }
  });

  it("negative: no banned Hindi phrase, no Devanagari numerals in any content field", () => {
    for (const p of HINDI_PATTERN_PAGES) {
      const blob = [
        p.h1, p.metaDescription, p.comfortNote, p.whyTogether, p.cannotDetermine,
        ...p.commonCauses.map((c) => c.cause),
        ...p.faqs.flatMap((f) => [f.q, f.a]),
      ].join(" ");
      for (const b of BANNED) expect(blob.includes(b), `${p.slug}: "${b}"`).toBe(false);
      expect(DEVANAGARI_DIGITS.test(blob), `${p.slug} devanagari numerals`).toBe(false);
      expect(blob).not.toMatch(/diagnose|cure/i);
    }
  });

  it("the route exists, sets lang=hi, links back to English, and is in the sitemap", () => {
    const route = readFileSync(join(root, "app/hi/patterns/[slug]/page.tsx"), "utf8");
    expect(route).toContain('lang="hi"');
    expect(route).toContain('inLanguage: "hi"');
    expect(route).toContain('data-testid="hi-pattern-english-link"');
    const urls = sitemap().map((e) => e.url);
    for (const slug of EXPECTED) {
      expect(urls.some((u) => u.endsWith(`/hi/patterns/${slug}`)), slug).toBe(true);
    }
    expect(urls.some((u) => u.endsWith("/hi/patterns"))).toBe(true);
  });
});
