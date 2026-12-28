import { describe, it, expect } from "vitest";
import { homepageSource } from "./_homepage";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const locale = JSON.parse(read("locales/en.json"));

// Marketing boundary (T5) — never claim to diagnose/screen-for/detect-disease.
const BANNED_MARKETING = [
  "diagnose",
  "detect disease",
  "screen for",
  "know what's wrong",
  "ai doctor",
  "cure",
];

describe("Phase 6 — report-analyzer intent (positive)", () => {
  it("the homepage links /privacy-first in the trust strip (the Day-5 gap)", () => {
    const src = homepageSource();
    expect(src).toContain('data-testid="privacy-first-link"');
    expect(src).toContain("/privacy-first");
  });

  it("the homepage drives the analyze intent via the hero + bottom CTA to /upload", () => {
    // HOMEPAGE_REDESIGN — the standalone analyze-section became the hero CTA + the
    // full-width bottom CTA, both to /upload.
    const hero = read("components/home/HomeHero.tsx");
    const src = homepageSource();
    expect(hero).toContain('data-testid="hero-cta"');
    expect(hero).toMatch(/href="\/upload"/);
    // Dec 2026 orbit homepage — the bottom CTA lives in the pricing strip.
    const strip = read("components/home/PricingStrip.tsx");
    expect(src).toContain("<PricingStrip");
    expect(strip).toContain('data-testid="bottom-cta-button"');
    expect(strip).toMatch(/href="\/upload"/);
    // the en.landing analyze copy stays natural (no banned marketing — checked below).
    expect(locale.landing.analyzeTitle.toLowerCase()).toContain("analyse your lab report");
  });

  it("the /analyze landing page exists, is indexable, and is structured", () => {
    const src = read("app/analyze/page.tsx");
    expect(src).not.toContain("noindex");
    expect(src).toContain('data-testid="analyze-cta"');
    expect(src).toContain('data-testid="analyze-privacy-link"');
    // FAQ block with ≥4 pairs.
    const a = locale.analyze;
    expect([a.faq1Q, a.faq2Q, a.faq3Q, a.faq4Q].every(Boolean)).toBe(true);
  });

  it("panel pillar pages carry an analyse CTA to /upload", () => {
    const src = read("app/parameters/panels/[slug]/page.tsx");
    expect(src).toContain('data-testid="panel-analyze"');
    expect(src).toContain('data-testid="panel-analyze-cta"');
    expect(locale.panels.analyzeTitle.toLowerCase()).toContain("analyse your");
  });
});

describe("Phase 6 — no regression / no banned marketing (negative)", () => {
  it("the original hero H1 copy is unchanged", () => {
    expect(locale.landing.heroTitle).toBe(
      "Your lab report shouldn't require a medical degree to understand.",
    );
  });

  it("the new analyzer copy introduces no banned marketing terms", () => {
    const text = (
      JSON.stringify(locale.analyze) +
      " " +
      JSON.stringify({
        t: locale.landing.analyzeTitle,
        b: locale.landing.analyzeBody,
        c: locale.landing.analyzeCta,
        p: locale.landing.privacyFirstLink,
      }) +
      " " +
      JSON.stringify({ t: locale.panels.analyzeTitle, b: locale.panels.analyzeBody })
    ).toLowerCase();
    for (const term of BANNED_MARKETING)
      expect(text.includes(term), term).toBe(false);
  });

  it("the analyzer landing frames itself as informational, not a diagnosis", () => {
    expect(locale.analyze.faq3A.toLowerCase()).toContain("informational");
    expect(locale.analyze.lede.toLowerCase()).toContain("not a diagnosis");
  });
});

describe("Phase 6 — discoverability (edge)", () => {
  it("/analyze is in the search index static pages + llms builder", () => {
    expect(read("scripts/build-search-index.ts")).toContain('"/analyze"');
    expect(read("scripts/build-llms.ts")).toContain("/analyze");
  });
  it("/analyze is in the sitemap", () => {
    expect(read("app/sitemap.ts")).toContain("/analyze");
  });
});
