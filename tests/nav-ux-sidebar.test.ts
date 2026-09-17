/**
 * tests/nav-ux-sidebar.test.ts — NAV_UX Fix 1 (deterministic checks). A persistent
 * left sidebar for signed-in users; the authenticated cluster moves out of the top
 * nav. Visual / RTL / interactive checks live in e2e/nav-ux-sidebar.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const sidebar = read("components/AppSidebar.tsx");
const shell = read("components/AppShell.tsx");
const ctx = read("components/sidebar/SidebarContext.tsx");
const header = read("components/HeaderNav.tsx");

describe("NAV_UX Fix 1 — sidebar structure + gating", () => {
  it("renders nothing for signed-out users or on /share/[token]", () => {
    expect(sidebar).toMatch(/pathname\.startsWith\("\/share\/"\)/);
    expect(sidebar).toMatch(/if \(view !== "signed-in" \|\| onShare\) return null/);
  });

  it("carries the required destinations with stable testids", () => {
    // SIDEBAR_PRICING Fix 1 — the rail keeps My Reports + Account; Ask Meera moved
    // to the top nav (and the mobile drawer's general section as drawer-nav-ask-meera).
    for (const id of ["nav-dashboard", "nav-profile", "nav-settings", "nav-billing"]) {
      expect(sidebar, id).toContain(`testid: "${id}"`);
    }
    // and the structural testids for the rail + drawer + controls (the "Analyze a
    // report" CTA was removed from the sidebar — it lives in the top nav).
    for (const id of ["app-sidebar", "sidebar-drawer", "sidebar-backdrop", "sidebar-collapse-toggle", "sidebar-logo", "sidebar-signout"]) {
      expect(sidebar, id).toContain(`data-testid="${id}"`);
    }
    expect(sidebar).not.toContain('data-testid="sidebar-cta"');
  });

  it("the Admin item is gated on the readable plan cookie (fails closed)", () => {
    expect(sidebar).toMatch(/adminLinkVisible\(plan\)/);
    expect(sidebar).toMatch(/showAdmin &&[\s\S]*?nav-admin/);
  });

  it("desktop rail is 220px expanded / 56px collapsed with a smooth transition", () => {
    expect(sidebar).toMatch(/collapsed \? "w-14" : "w-\[220px\]"/);
    expect(sidebar).toMatch(/transition-\[width\] duration-200/);
  });

  it("EDGE: nav rows are RTL-safe (no directional ml-/mr- utilities that break /ar)", () => {
    // Layout uses logical flex + gap, not left/right margins, so dir=rtl mirrors it.
    expect(sidebar).not.toMatch(/className="[^"]*\bml-[0-9]/);
    expect(sidebar).not.toMatch(/className="[^"]*\bmr-[0-9]/);
  });
});

describe("NAV_UX Fix 1 — content shift (AppShell)", () => {
  it("shifts content right only when signed-in and not on /share (desktop only)", () => {
    expect(shell).toMatch(/view === "signed-in" && !pathname\.startsWith\("\/share\/"\)/);
    expect(shell).toMatch(/collapsed[\s\S]*?"md:ml-14"[\s\S]*?"md:ml-\[220px\]"/);
    expect(shell).toMatch(/transition-\[margin\] duration-200/);
  });
});

describe("NAV_UX Fix 1 — collapse persistence (verify:pii safe)", () => {
  it("persists under rmr_sidebar_collapsed as the boolean string ONLY (never a user id)", () => {
    expect(ctx).toMatch(/SIDEBAR_COLLAPSED_KEY = "rmr_sidebar_collapsed"/);
    // The only value ever written is "true"/"false".
    expect(ctx).toMatch(/setItem\(SIDEBAR_COLLAPSED_KEY, next \? "true" : "false"\)/);
    expect(ctx).toMatch(/getItem\(SIDEBAR_COLLAPSED_KEY\) === "true"/);
    // There is exactly ONE write to the key, and it is the boolean form above —
    // so no identifier-shaped value can ever be persisted here.
    expect(ctx.split("setItem(SIDEBAR_COLLAPSED_KEY").length - 1).toBe(1);
  });

  it("defaults to expanded (collapsed=false) on first render", () => {
    expect(ctx).toMatch(/useState\(false\)/);
  });
});

describe("NAV_UX Fix 1 — top nav cleanup", () => {
  it("signed-in users do not get the AuthNav cluster in the desktop top nav", () => {
    expect(header).toMatch(/authView !== "signed-in" && <AuthNav \/>/);
  });

  it("exactly one mobile hamburger per auth state (signed-in → sidebar drawer)", () => {
    expect(header).toMatch(/authView === "signed-in" \?[\s\S]*?data-testid="sidebar-hamburger"/);
    expect(header).toMatch(/data-testid="nav-hamburger"/); // signed-out / loading
    // The signed-in authenticated cluster (Dashboard) is gone from the legacy mobile
    // menu. Ask Meera, by contrast, is a general nav item now visible to ALL users
    // (SIDEBAR_PRICING Fix 1/2), so it IS present in the legacy mobile menu.
    expect(header).not.toContain('data-testid="mobile-nav-dashboard"');
    expect(header).toContain('data-testid="mobile-nav-ask-meera"');
  });
});
