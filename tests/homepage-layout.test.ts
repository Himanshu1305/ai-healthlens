/**
 * tests/homepage-layout.test.ts — HOMEPAGE layout fixes (CSS only).
 * FIX 1: sections + hero + stats + the site header widen from max-w-5xl (1024px)
 * to max-w-[1400px] so content fills the viewport with small gutters.
 * FIX 2: desktop vertical padding is reduced (sm:py-8 sections, sm:pt-10/pb-10
 * hero); MOBILE padding is unchanged. No content/copy changes.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(marketing)/page.tsx");
const hero = read("components/home/HomeHero.tsx");
const stats = read("components/home/StatsBar.tsx");
const header = read("components/SiteHeader.tsx");

describe("FIX 1 — containers widened, small gutters kept", () => {
  it("no homepage container still uses the narrow max-w-5xl", () => {
    for (const [name, src] of [["page", page], ["hero", hero], ["stats", stats], ["header", header]] as const) {
      expect(src, name).not.toContain("max-w-5xl");
    }
  });

  it("sections + hero are full-width (w-full, no mx-auto max-w-[1400px] on section tags); stats + header keep max-w-[1400px]", () => {
    // HOMEPAGE edge-to-edge — no section tag (page or hero) is capped or centred.
    for (const [name, src] of [["page", page], ["hero", hero]] as const) {
      const sections = src.match(/<section className="[^"]*"/g) ?? [];
      expect(sections.length, name).toBeGreaterThan(0);
      for (const s of sections) {
        expect(s, name).not.toMatch(/mx-auto|max-w-\[1400px\]/);
      }
    }
    // 6 page sections: w-full + alternating background + hairline divider.
    expect((page.match(/<section className="w-full bg-(?:surface|paper) border-b border-hairline"/g) ?? []).length).toBe(6);
    expect(page).not.toContain("max-w-[1400px]");
    // Hero: full-width surface section.
    expect(hero).toContain('<section className="w-full border-b border-hairline bg-surface">');
    expect(hero).not.toContain("max-w-[1400px]");
    expect(stats).toContain("max-w-[1400px]");
    expect(header).toContain("max-w-[1400px]");
  });

  it("padding lives on the inner divs with 24px gutters (px-6); header keeps px-4 sm:px-6", () => {
    // 6 section inner divs + the bottom-CTA inner div carry px-6, uncapped.
    expect((page.match(/<div className="px-6 py-1[26][^"]*"/g) ?? []).length).toBe(7);
    expect(page).not.toMatch(/<div className="[^"]*max-w-\[1400px\]/);
    expect(hero).toMatch(/<div className="grid gap-12 px-6 /);
    expect(header).toMatch(/px-4 py-4 sm:px-6/);
  });
});

describe("FIX 2 — desktop vertical padding reduced, mobile unchanged", () => {
  it("hero uses 40px top/bottom on desktop (sm:pt-10 sm:pb-10), mobile pt-14/pb-8 kept", () => {
    expect(hero).toMatch(/px-6 pb-8 pt-14 sm:pb-10 sm:pt-10/);
    expect(hero).not.toContain("sm:pt-20");
  });

  it("other sections reduce to 32px top/bottom on desktop (sm:py-8), mobile py kept", () => {
    // Every section that had py-12/py-16 now also carries sm:py-8.
    // (Now on the inner divs: px-6 py-12 sm:py-8 / px-6 py-16 … sm:py-8.)
    const py12 = (page.match(/px-6 py-12 sm:py-8/g) ?? []).length;
    const py16 = (page.match(/px-6 py-16[^"]*sm:py-8/g) ?? []).length;
    expect(py12 + py16).toBe(7);
    expect(stats).toMatch(/py-12 sm:px-6 sm:py-8/);
    // mobile values (py-12 / py-16) are still present (unchanged).
    expect(page).toContain("py-12");
    expect(page).toContain("py-16");
  });
});

describe("NEGATIVE — no content or copy changed", () => {
  it("the hero copy, situation heading and CTAs are unchanged", () => {
    expect(hero).toContain("Understand the report.");
    expect(hero).toContain("Not just the numbers.");
    expect(hero).toMatch(/data-testid="hero-cta"/);
    expect(page).toContain("What brings you here?");
    expect(page).toContain("Start with one report — free");
    expect(page).toContain("Why not just ask a generic AI chatbot?");
  });

  it("the section/content counts are unchanged (7 sections, 3 testimonials, 10 languages)", () => {
    expect((page.match(/<section /g) ?? []).length).toBe(7); // trust, situation, testimonials, languages, comparison, pricing, bottom-cta
    const langs = page.slice(page.indexOf("const LANGUAGES"), page.indexOf("const COMPARE_US"));
    expect((langs.match(/href:\s*"\/(?:[a-z]{2}\/)?parameters"/g) ?? []).length).toBe(10);
    const t = page.slice(page.indexOf("const TESTIMONIALS"), page.indexOf("const LANGUAGES"));
    expect((t.match(/initials:/g) ?? []).length).toBe(3);
  });
});
