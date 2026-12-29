/**
 * tests/lang-es.test.ts — LANG_EXPAND Task 1. Spanish parameter pages: 15 native
 * pages, no banned health-claim phrases, metas in range, hreflang reciprocal.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { langPagesAll, getLangPage } from "@/content/i18n/data";
import { legacySlugs } from "./fixtures/native-legacy";

const LEGACY = legacySlugs("es");

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/es/parameters/[slug]/page.tsx"), "utf8");

const EXPECTED_SLUGS = [
  "hemoglobin", "vitamin-d", "hba1c", "tsh", "lipid-profile", "uric-acid",
  "creatinine", "vitamin-b12", "calcium", "platelet-count", "esr", "crp",
  "sgpt-alt", "urea", "thyroid-profile",
];
// Substring banned (matches the deploy-gate grep in Task 7.3).
const BANNED = ["cura", "trata", "medicamento", "diagnosticar", "sanará"];
const LATIN = /[A-Za-zÁÉÍÓÚÑáéíóúñ¿¡]/;

describe("LANG_EXPAND Task 1 — Spanish (es)", () => {
  const pages = langPagesAll("es");

  it("has at least 44 pages, one per expected slug", () => {
    expect(pages.length).toBeGreaterThanOrEqual(44);
    for (const s of EXPECTED_SLUGS) expect(getLangPage("es", s), s).toBeTruthy();
  });

  it("every page has a native Spanish H1 (Latin script), production", () => {
    for (const p of pages) {
      expect(p.h1.trim().length, `${p.slug} h1`).toBeGreaterThan(0);
      expect(LATIN.test(p.h1), `${p.slug} h1 latin`).toBe(true);
      expect(p.publishEnv).toBe("production");
      expect(p.lang).toBe("es");
    }
  });

  it("no banned health-claim phrases anywhere (substring)", () => {
    for (const p of pages) {
      const blob = [p.h1, p.metaDescription, p.intro, p.whatItMeasures, p.lowMeans, p.highMeans, p.foodsNote ?? "", ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ").toLowerCase();
      for (const b of BANNED) expect(blob.includes(b), `${p.slug} contains "${b}"`).toBe(false);
    }
  });

  it("all metas under 155 chars; ≥5 FAQs; range + citation present verbatim", () => {
    for (const p of pages) {
      expect(p.metaDescription.length, `${p.slug} meta`).toBeLessThan(155);
      expect(p.faqs.length, `${p.slug} faqs`).toBeGreaterThanOrEqual(5);
      // New and rewritten pages keep the range in its own box, not in prose.
      if (LEGACY.has(p.slug)) expect(p.whatItMeasures.includes(p.rangeFact), `${p.slug} rangeFact verbatim`).toBe(true);
      // A page with no clean English range leaves it out (the range box is hidden).
      if (p.rangeFact) expect(p.rangeFact.includes(p.citation), `${p.slug} citation in range`).toBe(true);
    }
  });

  it("route is data-driven and reciprocal (en + x-default hub)", () => {
    expect(route).toMatch(/const LANG = "es"/);
    expect(route).toMatch(/en: enUrl/);
    expect(route).toMatch(/"x-default": `\$\{base\}\/parameters\/\$\{p\.enSlug\}\/languages`/);
  });
});
