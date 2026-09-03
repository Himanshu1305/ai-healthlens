/**
 * tests/nav-meera-svg.test.ts — NAV Phase 5: the two original /meera SVG
 * illustrations. Both are vector (.svg), scalable (viewBox), and carry meaningful
 * alt text. Visibility / 390px reflow is asserted in e2e/nav-meera-journey.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const meera = read("app/(marketing)/meera/page.tsx");
const en = JSON.parse(read("locales/en.json")) as { meera: Record<string, string> };

describe("NAV Phase 5 — positive", () => {
  it("the hero and bottom illustrations render as <img> with a .svg src", () => {
    expect(meera).toMatch(/data-testid="meera-hero-illustration"/);
    expect(meera).toMatch(/src="\/meera-hero\.svg"/);
    expect(meera).toMatch(/data-testid="meera-bottom-illustration"/);
    expect(meera).toMatch(/src="\/meera-conversation\.svg"/);
  });

  it("both illustrations have non-empty alt text", () => {
    expect(meera).toMatch(/alt=\{t\("heroImageAlt"\)\}/);
    expect(meera).toMatch(/alt=\{t\("bottomImageAlt"\)\}/);
    expect(en.meera.heroImageAlt.trim().length).toBeGreaterThan(10);
    expect(en.meera.bottomImageAlt.trim().length).toBeGreaterThan(10);
  });

  it("both SVG files exist, are real vector art (viewBox), and are original", () => {
    for (const f of ["public/meera-hero.svg", "public/meera-conversation.svg"]) {
      expect(existsSync(join(root, f)), f).toBe(true);
      const svg = read(f);
      expect(svg, f).toMatch(/<svg[\s\S]*viewBox=/);
      expect(svg, f).toMatch(/ReadMyReport illustration/); // original, authored here
    }
  });
});

describe("NAV Phase 5 — negative", () => {
  it("neither illustration is a raster image", () => {
    expect(meera).not.toMatch(/src="\/meera-[a-z-]+\.(png|jpg|jpeg|webp|gif)"/);
  });
  it("no illustration has an empty alt", () => {
    expect(meera).not.toMatch(/data-testid="meera-(hero|bottom)-illustration"[\s\S]{0,120}?alt=""/);
  });
});

describe("NAV Phase 5 — edge", () => {
  it("the bottom illustration is full-width so it reflows on narrow screens", () => {
    expect(meera).toMatch(/data-testid="meera-bottom-illustration"[\s\S]*?w-full|w-full[\s\S]*?data-testid="meera-bottom-illustration"/);
  });
  it("the SVGs use the site palette (brand green), not an off-brand colour", () => {
    // Consistency with the live --brand token (#1f6b4a), so they don't clash with
    // the page's brand-coloured buttons and callout.
    for (const f of ["public/meera-hero.svg", "public/meera-conversation.svg"]) {
      expect(read(f), f).toMatch(/#1f6b4a/i);
    }
  });
});
