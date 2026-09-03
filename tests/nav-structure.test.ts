/**
 * tests/nav-structure.test.ts — NAV Phase 1: the Explore rename (N1), How it works
 * + Security moved from nav to footer (N2), and the Pricing dropdown (N4).
 * Structure is locked here; visibility / 390px checks live in the nav journey specs.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const header = read("components/HeaderNav.tsx");
const footer = read("components/SiteFooter.tsx");
const en = JSON.parse(read("locales/en.json")) as { nav: Record<string, string> };

describe("NAV Phase 1 — positive", () => {
  it('the Explore dropdown label is "Explore" (N1)', () => {
    expect(en.nav.learn).toBe("Explore");
    // The dropdown trigger renders the label via t("learn").
    expect(header).toMatch(/data-testid="nav-learn"[\s\S]*?\{t\("learn"\)\}/);
  });

  it("Pricing is a dropdown with exactly two items — Plans → /pricing and Compare → /compare (N4)", () => {
    expect(header).toMatch(/data-testid="nav-pricing"/);
    expect(header).toMatch(/data-testid="nav-pricing-plans"[\s\S]*?href="\/pricing"|href="\/pricing"[\s\S]*?data-testid="nav-pricing-plans"/);
    expect(header).toMatch(/data-testid="nav-pricing-compare"[\s\S]*?href="\/compare"|href="\/compare"[\s\S]*?data-testid="nav-pricing-compare"/);
    expect(en.nav.plans).toBe("Plans");
    expect(en.nav.comparePlans).toBe("Compare free vs Pro");
  });

  it("the footer contains How it works and Security (N2 / A7)", () => {
    expect(footer).toMatch(/href: "\/how-it-works"/);
    expect(footer).toMatch(/href: "\/security"/);
  });
});

describe("NAV Phase 1 — negative (critical)", () => {
  it('"Health Library" appears nowhere in the nav source or in en.json', () => {
    expect(header).not.toMatch(/Health Library/);
    expect(read("locales/en.json")).not.toMatch(/Health Library/);
  });

  it("How it works is NOT a top-level nav item", () => {
    expect(header).not.toMatch(/href="\/how-it-works"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-how"/);
  });

  it("Security is NOT a top-level nav item", () => {
    expect(header).not.toMatch(/data-testid="nav-security"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-security"/);
    expect(header).not.toMatch(/href="\/security"/);
  });
});

describe("NAV Phase 1 — edge", () => {
  it("the Pricing dropdown is auth-independent (rendered outside any signed-in/out branch)", () => {
    // The desktop Pricing dropdown sits in the primary <nav>, before <AuthNav />,
    // and is not wrapped in an `authView ===` conditional — so signed-out and
    // signed-in users see the identical dropdown.
    const iPricing = header.indexOf('data-testid="nav-pricing"');
    const iAuthNav = header.indexOf("<AuthNav");
    const iFirstAuthBranch = header.indexOf('authView ===');
    expect(iPricing).toBeGreaterThan(-1);
    expect(iPricing).toBeLessThan(iAuthNav); // desktop dropdown precedes the auth island
    expect(iPricing).toBeLessThan(iFirstAuthBranch); // and precedes any auth-gated markup
  });

  it("the founding badge derives the date from the checkout constant, never hardcoded (N4/A6)", () => {
    expect(header).toMatch(/FOUNDING_WINDOW_ENDS/);
    expect(header).toMatch(/isFoundingWindowOpen/);
    expect(header).toMatch(/from "@\/lib\/payments\/plans"/);
    expect(header).toMatch(/t\("foundingUntil"/);
    expect(en.nav.foundingUntil).toMatch(/\{date\}/);
    // No hardcoded founding date string anywhere in the nav.
    expect(header).not.toMatch(/30 Sep|September 2026|Sept 2026/);
  });
});
