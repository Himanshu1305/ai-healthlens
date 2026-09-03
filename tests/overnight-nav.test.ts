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

describe("Phase 3 — positive: nav additions", () => {
  it("Security and Why us are in the main desktop nav, after How it works, before Pricing", () => {
    // RANGES C8: Privacy moved to the footer; Why us (the ChatGPT/Gemini page) is
    // now in the nav.
    const iHow = header.indexOf('href="/how-it-works"');
    const iSecurity = header.indexOf('data-testid="nav-security"');
    const iWhy = header.indexOf('data-testid="nav-why"');
    const iPricing = header.indexOf('href="/pricing"');
    expect(iHow).toBeGreaterThan(-1);
    expect(iSecurity).toBeGreaterThan(iHow);
    expect(iWhy).toBeGreaterThan(iSecurity);
    expect(iPricing).toBeGreaterThan(iWhy);
    // Privacy is no longer a nav item.
    expect(header).not.toMatch(/data-testid="nav-privacy"/);
  });
  it("Compare is a main nav item (desktop) and stays in the footer", () => {
    expect(header).toMatch(/data-testid="nav-compare"[\s\S]*?href="\/compare"|href="\/compare"[\s\S]*?data-testid="nav-compare"/);
    expect(footer).toMatch(/href: "\/compare"/);
  });
  it("Ask Meera is in the authenticated nav (signed-in only) → /meera", () => {
    expect(authNav).toMatch(/data-testid="nav-ask-meera"[\s\S]*?href="\/meera"|href="\/meera"[\s\S]*?data-testid="nav-ask-meera"/);
  });
  it("the mobile menu carries Security, Why us, Compare and Ask Meera (below Dashboard)", () => {
    expect(header).toMatch(/data-testid="mobile-nav-security"/);
    expect(header).toMatch(/data-testid="mobile-nav-why"/);
    expect(header).toMatch(/data-testid="mobile-nav-compare"/);
    expect(header).not.toMatch(/data-testid="mobile-nav-privacy"/);
    // Ask Meera sits immediately after Dashboard in the mobile authenticated list.
    expect(header).toMatch(/mobile-nav-dashboard[\s\S]*?mobile-nav-ask-meera/);
  });
});

describe("Phase 3 — negative / edge", () => {
  it("a signed-OUT user sees Security and Why us but Ask Meera is gated to signed-in", () => {
    // nav-security/nav-why are unconditional links in the desktop nav.
    expect(header).toMatch(/data-testid="nav-security"/);
    expect(header).toMatch(/data-testid="nav-why"/);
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
