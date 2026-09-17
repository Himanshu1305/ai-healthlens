/**
 * tests/homepage-redesign.test.ts — HOMEPAGE_REDESIGN (deterministic/structure).
 * Runtime rendering, viewports and animations are covered in
 * e2e/homepage-redesign.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(marketing)/page.tsx");
const hero = read("components/home/HomeHero.tsx");
const tiles = read("components/home/SituationTiles.tsx");

describe("HOMEPAGE_REDESIGN — structure", () => {
  it("metadata title contains 'Understand the report'", () => {
    expect(page).toMatch(/title:\s*"ReadMyReport — Understand the report\. Not just the numbers\."/);
    expect(page).toMatch(/export const metadata: Metadata/);
  });

  it("the hero H1 has the redesigned two-line copy and CTA to /upload", () => {
    expect(hero).toContain("Understand the report.");
    expect(hero).toContain("Not just the numbers.");
    expect(hero).toMatch(/data-testid="hero-cta"[\s\S]*?href="\/upload"|href="\/upload"[\s\S]*?data-testid="hero-cta"/);
  });

  it("has exactly 6 situation tiles wired to the persona context flag", () => {
    const count = (tiles.match(/context:\s*"[a-z]+"/g) ?? []).length;
    expect(count).toBe(6);
    expect(tiles).toMatch(/writePersonaContext/);
  });

  it("has 3 testimonials", () => {
    const block = page.slice(page.indexOf("const TESTIMONIALS"), page.indexOf("const LANGUAGES"));
    expect((block.match(/initials:/g) ?? []).length).toBe(3);
  });

  it("has all 10 language pills (English active + 9 translated)", () => {
    const block = page.slice(page.indexOf("const LANGUAGES"), page.indexOf("const COMPARE_US"));
    expect((block.match(/href:\s*"\/(?:[a-z]{2}\/)?parameters"/g) ?? []).length).toBe(10);
    expect(block).toMatch(/label: "English", href: "\/parameters", active: true/);
    for (const code of ["hi", "te", "kn", "ml", "ta", "bn", "ar", "es", "pt"]) {
      expect(block, code).toContain(`/${code}/parameters`);
    }
  });

  it("the comparison table has 7 rows on each side", () => {
    const us = page.slice(page.indexOf("const COMPARE_US"), page.indexOf("const COMPARE_THEM"));
    const them = page.slice(page.indexOf("const COMPARE_THEM"), page.indexOf("export default"));
    // 7 string entries each (quoted lines ending in a comma).
    expect((us.match(/",\n/g) ?? []).length).toBe(7);
    expect((them.match(/",\n/g) ?? []).length).toBe(7);
  });

  it("the pricing teaser reuses the real currency-aware PricingPlans (no hardcoded INR)", () => {
    expect(page).toMatch(/data-testid="pricing-teaser"/);
    expect(page).toMatch(/<PricingPlans \/>/);
    // No fabricated homepage prices — the numbers come from PricingPlans/currency logic.
    expect(page).not.toMatch(/₹149|₹299\/month/);
  });

  it("uses design-system icons, never emoji (no flag/lock/etc. glyphs)", () => {
    const glyphs = /🔒|🚫|⚖️|📊|⚠️|🔄|👨‍👩‍👧|🎗️|🌍|🇮🇳/u;
    expect(glyphs.test(page)).toBe(false);
    expect(glyphs.test(hero)).toBe(false);
    expect(glyphs.test(tiles)).toBe(false);
  });

  it("the bottom CTA carries the informational-only disclaimer", () => {
    expect(page).toMatch(/data-testid="bottom-cta"/);
    expect(page).toContain("Informational only · Not medical advice · Always confirm decisions with your doctor");
  });
});
