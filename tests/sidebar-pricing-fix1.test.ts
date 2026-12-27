/**
 * tests/sidebar-pricing-fix1.test.ts — SIDEBAR_PRICING Fix 1 (deterministic). The
 * sidebar is restructured to a lean desktop rail (My Reports only in nav), and Ask
 * Meera moves to the top nav for all users. Visual/interactive checks live in
 * e2e/sidebar-pricing.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const sidebar = read("components/AppSidebar.tsx");
const header = read("components/HeaderNav.tsx");

describe("SIDEBAR_PRICING Fix 1 — sidebar restructure", () => {
  it("the desktop rail keeps ONLY My Reports as a nav destination", () => {
    // railNav (rendered in both rail and drawer) is exactly My Reports.
    expect(sidebar).toMatch(/const railNav: SidebarLink\[\] = \[\s*\{ href: "\/dashboard"[\s\S]*?\},\s*\];/);
    expect(sidebar).toContain('testid: "nav-dashboard"');
  });

  it("the 'Analyze a report' CTA is removed from the sidebar (it is in the top nav)", () => {
    expect(sidebar).not.toContain('data-testid="sidebar-cta"');
    expect(sidebar).not.toMatch(/href="\/upload"/);
  });

  it("Parameters / Languages / Ask Meera are NOT in the desktop rail (only the drawer)", () => {
    // They live in generalNav, which the Body renders only when `withBrowse` (the
    // mobile drawer). The desktop rail (<Body iconOnly={collapsed} />, no withBrowse)
    // never renders them.
    expect(sidebar).toMatch(/withBrowse &&\s*\n?\s*generalNav\.map/);
    expect(sidebar).toContain('testid: "drawer-nav-parameters"');
    expect(sidebar).toContain('testid: "drawer-nav-languages"');
    expect(sidebar).toContain('testid: "drawer-nav-ask-meera"');
    // The rail's own nav list is railNav, not generalNav.
    expect(sidebar).toMatch(/\{railNav\.map\(\(l\) => \(/);
  });

  it("Account (Profile, Settings, Billing), Admin (gated) and Sign out remain", () => {
    for (const id of ["nav-profile", "nav-settings", "nav-billing"]) {
      expect(sidebar).toContain(`testid: "${id}"`);
    }
    expect(sidebar).toMatch(/showAdmin &&[\s\S]*?nav-admin/);
    expect(sidebar).toContain('data-testid="sidebar-signout"');
    expect(sidebar).toContain('data-testid="sidebar-collapse-toggle"');
  });

  it("spacing is tightened vs before (gap-2 column, my-1.5 dividers, no Navigation header)", () => {
    expect(sidebar).toMatch(/flex h-full flex-col gap-2/); // was gap-4
    expect(sidebar).toContain("my-1.5 border-t border-hairline"); // was my-2
    expect(sidebar).toContain("pb-1 pt-3"); // section header: 12px top / 4px bottom
    expect(sidebar).not.toContain('t("navigation")'); // no header above the single item
  });

  it("collapse persistence + collapsed rail widths are unchanged", () => {
    expect(sidebar).toMatch(/collapsed \? "w-14" : "w-\[220px\]"/);
    expect(sidebar).toMatch(/data-collapsed=\{collapsed \? "true" : "false"\}/);
  });

  it("EDGE: My Reports still renders as an icon row (with a tooltip when collapsed)", () => {
    // NavRow adds the label as a `title` when iconOnly, and the rail passes
    // iconOnly={collapsed}.
    expect(sidebar).toMatch(/title=\{iconOnly \? link\.label : undefined\}/);
    expect(sidebar).toMatch(/<Body iconOnly=\{collapsed\} \/>/);
  });
});

describe("SIDEBAR_PRICING Fix 1 — Ask Meera in the top nav", () => {
  it("Ask Meera is a secondary text link in the desktop top nav (not the primary CTA style)", () => {
    // From xl up (1280px); below that the header is too narrow, and the link
    // stays in the mobile menu and the signed-in sidebar.
    expect(header).toMatch(/href="\/meera"\s+data-testid="nav-ask-meera"\s+className="hidden text-muted hover:text-ink xl:inline"/);
    // It is NOT styled like the primary CTA (bg-brand button).
    expect(header).not.toMatch(/data-testid="nav-ask-meera"[\s\S]{0,80}bg-brand px/);
  });

  it("Ask Meera is placed between the search icon and the Analyze CTA", () => {
    const iSearch = header.indexOf("<SiteSearch />");
    const iMeera = header.indexOf('data-testid="nav-ask-meera"');
    const iCta = header.indexOf('href="/upload"');
    expect(iSearch).toBeGreaterThan(-1);
    expect(iMeera).toBeGreaterThan(iSearch);
    expect(iMeera).toBeLessThan(iCta);
  });

  it("Ask Meera is visible to ALL users (not gated behind authView)", () => {
    // The desktop link is rendered unconditionally (no authView guard wrapping it),
    // and the mobile menu carries it too.
    expect(header).toContain('data-testid="mobile-nav-ask-meera"');
  });
});
