/**
 * tests/lang-bn.test.ts — LANG_EXPAND Task 3. Bengali pages: 15 native pages in
 * Bengali script, Western digits only (no Bengali numerals), no banned phrases.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { langPagesAll, getLangPage } from "@/content/i18n/data";
import { legacySlugs } from "./fixtures/native-legacy";

const LEGACY = legacySlugs("bn");

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/bn/parameters/[slug]/page.tsx"), "utf8");

const EXPECTED_SLUGS = [
  "hemoglobin", "vitamin-d", "hba1c", "tsh", "lipid-profile", "uric-acid",
  "creatinine", "vitamin-b12", "calcium", "platelet-count", "esr", "crp",
  "sgpt-alt", "urea", "thyroid-profile",
];
const BENGALI = /[ঀ-৿]/;          // Bengali script block
const BENGALI_DIGITS = /[০-৯]/;    // ০-৯ — must be ABSENT
const BANNED = ["নিরাময় করে", "ওষুধ", "রোগ নির্ণয়", "সুস্থ করবে"];

describe("LANG_EXPAND Task 3 — Bengali (bn)", () => {
  const pages = langPagesAll("bn");

  it("has at least 44 pages", () => {
    expect(pages.length).toBeGreaterThanOrEqual(44);
    for (const s of EXPECTED_SLUGS) expect(getLangPage("bn", s), s).toBeTruthy();
  });

  it("every H1 is in Bengali script, production", () => {
    for (const p of pages) {
      expect(BENGALI.test(p.h1), `${p.slug} h1 bengali`).toBe(true);
      expect(p.publishEnv).toBe("production");
      expect(p.lang).toBe("bn");
    }
  });

  it("NO Bengali numerals anywhere — Western digits only", () => {
    for (const p of pages) {
      const blob = [p.h1, p.metaDescription, p.intro, p.whatItMeasures, p.rangeFact, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ");
      expect(BENGALI_DIGITS.test(blob), `${p.slug} has Bengali numerals`).toBe(false);
    }
  });

  it("no banned health-claim phrases; ≥5 FAQs; range verbatim", () => {
    for (const p of pages) {
      const blob = [p.h1, p.metaDescription, p.intro, p.whatItMeasures, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ");
      for (const b of BANNED) expect(blob.includes(b), `${p.slug} contains "${b}"`).toBe(false);
      expect(p.faqs.length, `${p.slug} faqs`).toBeGreaterThanOrEqual(5);
      // New and rewritten pages keep the range in its own box, not in prose.
      if (LEGACY.has(p.slug)) expect(p.whatItMeasures.includes(p.rangeFact), `${p.slug} rangeFact verbatim`).toBe(true);
      expect(p.metaDescription.length, `${p.slug} meta`).toBeLessThan(155);
    }
  });

  it("route is data-driven and reciprocal", () => {
    expect(route).toMatch(/const LANG = "bn"/);
    expect(route).toMatch(/"x-default": `\$\{base\}\/parameters\/\$\{p\.enSlug\}\/languages`/);
  });
});
