/**
 * tests/overnight-nav.test.ts — OVERNIGHT Phase 3: nav additions + /compare
 * promotion. Structure is locked here; the visibility / no-390px-scroll checks
 * live in e2e/overnight-nav-journey.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const header = read("components/HeaderNav.tsx");
const authNav = read("components/AuthNav.tsx");
const footer = read("components/SiteFooter.tsx");
const compare = read("app/compare/page.tsx");

describe("Phase 3 — positive: nav additions (SUPERSEDED by NAV N2/N4)", () => {
  // NAV.md N2 removed How it works + Security from the nav (→ footer); N4 folded
  // Compare into a Pricing dropdown. These assertions are realigned to that final
  // decision; the OVERNIGHT structure they replaced is in git history.
  it("How it works and Security are NOT top-level nav items — they live in the footer", () => {
    expect(header).not.toMatch(/data-testid="nav-security"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-security"/);
    expect(header).not.toMatch(/href="\/how-it-works"/);
    // …but both remain reachable from the footer (A7).
    expect(footer).toMatch(/href: "\/how-it-works"/);
    expect(footer).toMatch(/href: "\/security"/);
    // Privacy is not a nav item either.
    expect(header).not.toMatch(/data-testid="nav-privacy"/);
  });
  it("Why us stays in the desktop nav, before the Pricing dropdown", () => {
    const iWhy = header.indexOf('data-testid="nav-why"');
    const iPricing = header.indexOf('data-testid="nav-pricing"');
    expect(iWhy).toBeGreaterThan(-1);
    expect(iPricing).toBeGreaterThan(iWhy);
  });
  it("Pricing is a dropdown with Plans → /pricing and Compare → /compare (N4)", () => {
    expect(header).toMatch(/data-testid="nav-pricing-plans"[\s\S]*?href="\/pricing"|href="\/pricing"[\s\S]*?data-testid="nav-pricing-plans"/);
    expect(header).toMatch(/data-testid="nav-pricing-compare"[\s\S]*?href="\/compare"|href="\/compare"[\s\S]*?data-testid="nav-pricing-compare"/);
    expect(footer).toMatch(/href: "\/compare"/);
  });
  it("Ask Meera is in the authenticated nav (signed-in only) → /meera", () => {
    expect(authNav).toMatch(/data-testid="nav-ask-meera"[\s\S]*?href="\/meera"|href="\/meera"[\s\S]*?data-testid="nav-ask-meera"/);
  });
  it("the mobile menu carries Why us, Plans and Compare, but NOT Security/Privacy", () => {
    expect(header).toMatch(/data-testid="mobile-nav-why"/);
    expect(header).toMatch(/data-testid="mobile-nav-plans"/);
    expect(header).toMatch(/data-testid="mobile-nav-compare"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-security"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-privacy"/);
  });
  it("Ask Meera sits after My Reports in the sidebar (NAV_UX Fix 1 moved it there)", () => {
    // The authenticated cluster moved from the mobile menu to the sidebar; Ask
    // Meera follows the My Reports (Dashboard) row in the sidebar nav order.
    const sidebar = read("components/AppSidebar.tsx");
    expect(sidebar).toMatch(/nav-dashboard[\s\S]*?nav-ask-meera/);
  });
});

describe("Phase 3 — negative / edge", () => {
  it("a signed-OUT user sees Why us and the Pricing dropdown but Ask Meera is gated to signed-in", () => {
    // nav-why + the Pricing dropdown are unconditional (auth-independent) in the nav.
    expect(header).toMatch(/data-testid="nav-why"/);
    expect(header).toMatch(/data-testid="nav-pricing"/);
    // AuthNav only renders the Ask Meera link inside its signed-in branch — the
    // signed-out branch renders just the Sign in link.
    const signedOutBranch = authNav.slice(authNav.indexOf('view === "signed-out"'), authNav.indexOf('view === "signed-out"') + 400);
    expect(signedOutBranch).not.toMatch(/nav-ask-meera/);
  });
  it("the mobile nav still collapses behind the hamburger (no overflow by construction)", () => {
    expect(header).toMatch(/data-testid="nav-hamburger"/);
    expect(header).toMatch(/data-testid="mobile-menu"/);
  });
});

describe("Phase 3 — /compare embeddable section", () => {
  it("the comparison table is a real, static <table> with NO JS dependency", () => {
    expect(compare).toMatch(/<table[\s\S]*?data-testid="compare-table"/);
    // A server component (no "use client") → the table is static HTML in the SSR
    // output, so it renders when an email deep-links to it.
    expect(compare).not.toMatch(/^"use client"/m);
  });
  it("the section has a stable anchor id for email deep-linking", () => {
    expect(compare).toMatch(/id="compare-plans"/);
  });
});
