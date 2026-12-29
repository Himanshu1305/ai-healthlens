/**
 * tests/sidebar-pricing-fix2.test.ts — SIDEBAR_PRICING Fix 2 (deterministic). Ask
 * Meera in the top nav + the state-aware access nudge on /meera. Runtime state
 * behaviour lives in e2e/sidebar-pricing-meera.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const access = read("components/MeeraAccess.tsx");
const page = read("app/(marketing)/meera/page.tsx");
const header = read("components/HeaderNav.tsx");
const sidebar = read("components/AppSidebar.tsx");

describe("SIDEBAR_PRICING Fix 2 — Meera access nudge (state-aware)", () => {
  it("resolves the visitor state from the readable cookies (same pattern as the header)", () => {
    expect(access).toMatch(/useSignedIn\(\)/);
    expect(access).toMatch(/usePlan\(\)/);
    expect(access).toMatch(/isPaid\(plan\)/);
  });

  it("Pro/paid users get a direct-entry callout (no upgrade nudge)", () => {
    // 29 Dec 2026: during the Friends & Family beta, free accounts get Pro too (hasProAccess).
    expect(access).toMatch(/view === "signed-in" && planReady && hasProAccess\(plan\)/);
    expect(access).toContain('data-testid="meera-pro-direct"');
    expect(access).toMatch(/href="\/upload"[\s\S]*?meera-direct-cta|meera-direct-cta[\s\S]*?href="\/upload"/);
  });

  it("signed-out users get a sign-up prompt (never a broken/silent state)", () => {
    expect(access).toMatch(/view === "signed-out"/);
    expect(access).toContain('data-testid="meera-signup-prompt"');
    expect(access).toMatch(/href="\/signup"/);
    expect(access).toMatch(/Sign up free to get started/);
  });

  it("free (and loading/SSR) users keep the static Pro upsell (children)", () => {
    // The default branch renders {children} — the indexed static upsell — so free
    // users see the approved upgrade nudge and crawlers get the SSR content. The
    // wrapper uses space-y-3 (D4: no mt-* in components).
    expect(access).toMatch(/return \(\s*<div className="space-y-3">\s*\{children\}/);
  });

  it("the /meera page wraps its static upsell in MeeraAccess and stays server-rendered", () => {
    expect(page).toContain("MeeraAccess");
    expect(page).toMatch(/<MeeraAccess>[\s\S]*?data-testid="meera-upsell"[\s\S]*?<\/MeeraAccess>/);
    // Still a server component (public, indexed).
    expect(page.trimStart().startsWith('"use client"')).toBe(false);
  });

  it("does NOT use the copy the /meera tests forbid ('Meera is a Pro feature')", () => {
    expect(access).not.toMatch(/Meera is a Pro feature/);
  });
});

describe("SIDEBAR_PRICING Fix 2 — Ask Meera appears once (nav, not sidebar rail)", () => {
  it("Ask Meera is in the top nav and NOT a desktop-rail nav item", () => {
    expect(header).toContain('data-testid="nav-ask-meera"');
    // The desktop rail list is railNav (My Reports only) — the array literal has no
    // ask-meera; Ask Meera is only in the mobile drawer's generalNav.
    const railBlock = sidebar.slice(
      sidebar.indexOf("const railNav"),
      sidebar.indexOf("const accountNav"),
    );
    expect(railBlock).not.toMatch(/ask-meera/);
    expect(railBlock).toContain('testid: "nav-dashboard"');
    // Ask Meera lives in generalNav (drawer only).
    expect(sidebar).toContain('testid: "drawer-nav-ask-meera"');
    // and generalNav is rendered only when withBrowse (the mobile drawer).
    expect(sidebar).toMatch(/withBrowse &&\s*\n?\s*generalNav\.map/);
  });
});
