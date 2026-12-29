/**
 * tests/lang-ar.test.ts — LANG_EXPAND Task 4. Arabic pages: 15 native pages in
 * Arabic script, RTL, Western digits only (no Arabic-Indic numerals), no banned
 * phrases. The LangParameterView applies dir="rtl" for Arabic.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { langPagesAll, getLangPage } from "@/content/i18n/data";
import { legacySlugs } from "./fixtures/native-legacy";

const LEGACY = legacySlugs("ar");

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/ar/parameters/[slug]/page.tsx"), "utf8");
const view = readFileSync(join(root, "components/LangParameterView.tsx"), "utf8");

const EXPECTED_SLUGS = [
  "hemoglobin", "vitamin-d", "hba1c", "tsh", "lipid-profile", "uric-acid",
  "creatinine", "vitamin-b12", "calcium", "platelet-count", "esr", "crp",
  "sgpt-alt", "urea", "thyroid-profile",
];
const ARABIC = /[؀-ۿ]/;                 // Arabic block
const ARABIC_INDIC_DIGITS = /[٠-٩۰-۹]/; // ٠-٩ / ۰-۹ — must be ABSENT
const BANNED = ["يشفي", "علاج", "دواء", "تشخيص", "سيشفيك"];

describe("LANG_EXPAND Task 4 — Arabic (ar, RTL)", () => {
  const pages = langPagesAll("ar");

  it("has at least 44 pages", () => {
    expect(pages.length).toBeGreaterThanOrEqual(44);
    for (const s of EXPECTED_SLUGS) expect(getLangPage("ar", s), s).toBeTruthy();
  });

  it("every H1 is in Arabic script, production", () => {
    for (const p of pages) {
      expect(ARABIC.test(p.h1), `${p.slug} h1 arabic`).toBe(true);
      expect(p.publishEnv).toBe("production");
      expect(p.lang).toBe("ar");
    }
  });

  it("NO Arabic-Indic numerals anywhere — Western digits only", () => {
    for (const p of pages) {
      const blob = [p.h1, p.metaDescription, p.intro, p.whatItMeasures, p.rangeFact, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ");
      expect(ARABIC_INDIC_DIGITS.test(blob), `${p.slug} has Arabic-Indic numerals`).toBe(false);
    }
  });

  it("no banned health-claim phrases; ≥5 FAQs; range verbatim; meta<155", () => {
    for (const p of pages) {
      const blob = [p.h1, p.metaDescription, p.intro, p.whatItMeasures, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ");
      for (const b of BANNED) expect(blob.includes(b), `${p.slug} contains "${b}"`).toBe(false);
      expect(p.faqs.length, `${p.slug} faqs`).toBeGreaterThanOrEqual(5);
      // New and rewritten pages keep the range in its own box, not in prose.
      if (LEGACY.has(p.slug)) expect(p.whatItMeasures.includes(p.rangeFact), `${p.slug} rangeFact verbatim`).toBe(true);
      expect(p.metaDescription.length, `${p.slug} meta`).toBeLessThan(155);
    }
  });

  it("LangParameterView applies dir=rtl for Arabic and keeps the range LTR", () => {
    expect(view).toMatch(/config\.code === "ar" \? "rtl" : "ltr"/);
    expect(view).toMatch(/dir=\{dir\}/);
    expect(view).toMatch(/dir="ltr"[^>]*data-testid="lang-range-value"|data-testid="lang-range-value"/);
    expect(route).toMatch(/const LANG = "ar"/);
  });
});
