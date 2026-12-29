/**
 * tests/homepage-orbit.test.ts — the Dec 2026 "health in orbit" homepage.
 * Replaces homepage-layout + homepage-redesign (that layout no longer exists).
 * Guards: every link resolves to a real page, the copy stays educational, prices
 * come from the plan tables, no fake social proof, motion respects reduced-motion.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { SYSTEM_SLUGS } from "@/content/systems/taxonomy";
import { ORBIT_TOPICS } from "@/content/home/orbit";
import { HOME_DICTS } from "@/content/home/i18n";
import { CALCULATORS } from "@/lib/calculators/registry";

const read = (p: string) => readFileSync(p, "utf8");
// The homepage body moved to HomeView (shared with the native homepages).
const PAGE = `${read("app/(marketing)/page.tsx")}\n${read("components/home/HomeView.tsx")}`;
const HERO = read("components/home/HomeHero.tsx");
const STRIP = read("components/home/PricingStrip.tsx");
const CSS = read("app/globals.css");
const SLUGS = new Set(PARAMETER_PAGES.map((p) => p.slug));
const routeExists = (href: string) => {
  const seg = href.replace(/^\//, "").split("?")[0];
  return [`app/${seg}/page.tsx`, `app/(marketing)/${seg}/page.tsx`, `app/(app)/${seg}/page.tsx`].some(existsSync);
};

describe("homepage orbit — every link is real (positive)", () => {
  it("has 7 topics, each mapped to a real body system with 5–7 markers", () => {
    expect(ORBIT_TOPICS.map((t) => t.key)).toEqual(["heart", "diabetes", "kidney", "liver", "thyroid", "anaemia", "bones"]);
    for (const t of ORBIT_TOPICS) {
      expect((SYSTEM_SLUGS as readonly string[]).includes(t.system), t.system).toBe(true);
      expect(t.markers.length).toBeGreaterThanOrEqual(5);
      expect(t.markers.length).toBeLessThanOrEqual(7);
    }
  });

  it("every orbit marker links to an existing parameter guide", () => {
    for (const t of ORBIT_TOPICS) for (const m of t.markers) expect(SLUGS.has(m.slug), `${t.key}:${m.slug}`).toBe(true);
  });

  it("every ticker, question and sample-report link is an existing parameter guide", () => {
    const tick = PAGE.slice(PAGE.indexOf("TICKER_SLUGS = ["), PAGE.indexOf("];", PAGE.indexOf("TICKER_SLUGS = [")));
    const tickerSlugs = [...tick.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
    expect(tickerSlugs.length).toBeGreaterThanOrEqual(25);
    for (const s of tickerSlugs) expect(SLUGS.has(s), s).toBe(true);
    const q = PAGE.slice(PAGE.indexOf("QUESTION_SLUGS = ["), PAGE.indexOf("]", PAGE.indexOf("QUESTION_SLUGS = [")));
    const questionSlugs = [...q.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
    expect(questionSlugs.length).toBe(6);
    for (const s of questionSlugs) expect(SLUGS.has(s), s).toBe(true);
    for (const m of read("components/home/SampleReport.tsx").matchAll(/slug: "([a-z0-9-]+)"/g)) expect(SLUGS.has(m[1]), m[1]).toBe(true);
  });

  it("every 'More you can do' tool links to a real route", () => {
    const more = PAGE.slice(PAGE.indexOf("const MORE"), PAGE.indexOf("const CALC_ORDER"));
    const hrefs = [...more.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs.length).toBe(9);
    for (const h of hrefs) expect(routeExists(h), h).toBe(true);
  });

  it("calculators are listed most-searched first and all exist in the registry", () => {
    const order = PAGE.slice(PAGE.indexOf("CALC_ORDER = ["), PAGE.indexOf("];", PAGE.indexOf("CALC_ORDER = [")));
    const slugs = [...order.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]);
    expect(slugs[0]).toBe("bmi");
    expect(new Set(slugs)).toEqual(new Set(CALCULATORS.map((c) => c.slug)));
  });
});

describe("homepage orbit — hero + language (positive)", () => {
  it("the hero renders exactly one <h1> and its CTA goes to /upload", () => {
    expect((HERO.match(/<h1/g) ?? []).length).toBe(1);
    expect((PAGE.match(/<h1/g) ?? []).length).toBe(0);
    expect(HERO).toMatch(/href="\/upload"/);
  });

  it("the tagline + CTA exist in all 10 site languages", () => {
    expect(Object.keys(HOME_DICTS).sort()).toEqual(["ar", "bn", "en", "es", "hi", "kn", "ml", "pt", "ta", "te"]);
    for (const [code, v] of Object.entries(HOME_DICTS)) {
      expect(v.hero.tagline.every((x) => x.length > 0), code).toBe(true);
      expect(v.hero.cta.length, code).toBeGreaterThan(0);
    }
  });

  it("the header language selector also shows on the homepage, and changes broadcast to every instance", () => {
    expect(read("components/HeaderNav.tsx")).toMatch(/isLanguageSwitchableRoute\(pathname\) \|\| pathname === "\/"/);
    const hook = read("hooks/useLanguagePreference.ts");
    expect(hook).toMatch(/dispatchEvent\(new CustomEvent\(CHANGE_EVENT/);
    expect(hook).toMatch(/addEventListener\(CHANGE_EVENT/);
  });

  it("the auto-advancing tour can be paused and never runs under reduced motion (WCAG 2.2.2)", () => {
    expect(HERO).toContain("t.pauseTour");
    expect(HOME_DICTS.en.hero.pauseTour).toContain("Pause tour");
    expect(HERO).toMatch(/prefers-reduced-motion: reduce/);
    expect(CSS).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\[class\*="home-"\]\s*\{\s*animation: none !important;/);
  });
});

describe("homepage orbit — honesty + pricing (negative)", () => {
  it("shows no fake social proof (testimonials, user counts, 'trusted by', 'every day')", () => {
    const copy = `${PAGE} ${HERO}`.toLowerCase();
    for (const bad of ["testimonial", "trusted by", "every day", "users love", "★"]) expect(copy, bad).not.toContain(bad);
  });

  it("frames markers as samples, never as a risk score or a diagnosis", () => {
    const copy = `${HERO} ${read("content/home/orbit.ts")}`.toLowerCase();
    expect(copy).toContain("sample");
    expect(copy).not.toMatch(/your risk|you have |risk score:/);
  });

  it("the pricing strip reads the plan tables and offers no public currency switch", () => {
    expect(STRIP).toContain("planAmountsForDisplay");
    expect(STRIP).toContain("/api/pricing-context");
    expect(STRIP).not.toMatch(/[₹$]\s?\d/);
    expect(STRIP).not.toMatch(/setCurrency\(\s*["'](INR|USD)["']\s*\)/);
  });

  it("uses no emoji glyphs as icons", () => {
    for (const src of [PAGE, HERO, read("components/home/TopicArt.tsx")]) {
      expect(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(src)).toBe(false);
    }
  });
});

describe("homepage orbit — phone layout (Dec 2026)", () => {
  it("phones get the compact marker grid; the 560px orbit is tablet/desktop only", () => {
    expect(HERO).toMatch(/data-testid="home-orbit-compact"/);
    expect(HERO).toMatch(/grid grid-cols-3 gap-1\.5 sm:hidden/);
    expect(HERO).toMatch(/hidden justify-center sm:flex/);
    expect(CSS).not.toMatch(/max-width: 640px\) \{ \.home-orbit/);
  });
  it("the topic art is rendered twice with distinct SVG ids", () => {
    expect(HERO).toMatch(/uid="home-m"/);
    expect(read("components/home/TopicArt.tsx")).not.toMatch(/id="home-(drop|vessel)"/);
  });
});
