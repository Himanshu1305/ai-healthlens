/**
 * FIXES4 Phase 3 — the Dashboard link in the nav (finding F). ACCOUNT added the
 * Pro tag + Admin link but not a Dashboard link, so /dashboard was reachable only
 * by typing the URL. These guard that it is present for signed-in users (desktop
 * account menu + mobile menu), absent for signed-out, and not duplicated. The
 * click + reload are covered by e2e/fixes4-nav-journey.spec.ts.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

const authNav = read("components/AuthNav.tsx");
const headerNav = read("components/HeaderNav.tsx");
// NAV_UX Fix 1 — the authenticated destinations (Dashboard/My Reports, Ask Meera,
// Profile, Settings, Admin) moved out of the top nav into the persistent sidebar,
// whose mobile slide-over drawer is the signed-in mobile menu.
const sidebar = read("components/AppSidebar.tsx");

describe("FIXES4 P3 positive: Dashboard link present for signed-in users", () => {
  it("the desktop account menu links to /dashboard", () => {
    expect(authNav).toContain('data-testid="nav-dashboard"');
    expect(authNav).toMatch(/href="\/dashboard"[\s\S]*?data-testid="nav-dashboard"/);
  });

  it("the sidebar (and its mobile drawer) links to /dashboard (My Reports)", () => {
    // The sidebar renders one nav-dashboard row, used by both the desktop rail
    // and the mobile drawer.
    expect(sidebar).toContain('testid: "nav-dashboard"');
    expect(sidebar).toMatch(/href: "\/dashboard"[\s\S]*?testid: "nav-dashboard"/);
  });
});

describe("FIXES4 P3 negative", () => {
  it("the Dashboard link lives in the signed-in branch, not the signed-out one", () => {
    // The signed-out return renders only the Sign in link; the dashboard link
    // appears AFTER that early return (i.e. only for a signed-in user).
    const signedOutIdx = authNav.indexOf('data-testid="nav-signin"');
    const dashIdx = authNav.indexOf('data-testid="nav-dashboard"');
    expect(signedOutIdx).toBeGreaterThan(-1);
    expect(dashIdx).toBeGreaterThan(signedOutIdx);
  });

  it("the Dashboard link is not duplicated in the account menu", () => {
    const count = authNav.split('data-testid="nav-dashboard"').length - 1;
    expect(count).toBe(1);
  });
});

describe("FIXES4 P3 edge", () => {
  it("the sidebar nav rows keep a 44px touch target (min-h-11)", () => {
    // The shared NavRow (desktop rail + mobile drawer) carries the min-h-11 target.
    expect(sidebar).toMatch(/min-h-11/);
  });
});
