/**
 * tests/nav-mega-menu.test.ts — NAV Phase 2: the Parameters mega menu (desktop) and
 * accordion (mobile). The data contract (every parameter under its correct panel) is
 * verified against the real getNavPanels() + the panel assignments in data.ts;
 * behaviour flags (desktop-only, Escape/outside-click close, keyboard) are checked in
 * the component source. Visibility / no-390px-scroll live in the nav journey specs.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { getNavPanels } from "@/lib/nav-panels";
import { PANELS, getParameterPage, publishedParametersByPanel } from "@/content/parameters/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const mega = read("components/ParametersMegaMenu.tsx");
const accordion = read("components/ParametersAccordion.tsx");
const header = read("components/HeaderNav.tsx");

describe("NAV Phase 2 — positive: the menu data", () => {
  const panels = getNavPanels();

  it("every non-empty panel from PANELS appears, in order", () => {
    const expected = PANELS.filter((p) => publishedParametersByPanel(p.key).length > 0).map((p) => p.key);
    expect(panels.map((p) => p.key)).toEqual(expected);
    expect(panels.length).toBeGreaterThan(0);
  });

  it("every parameter carries a real /parameters/<slug> target and a label", () => {
    for (const panel of panels) {
      for (const pr of panel.params) {
        expect(pr.slug, `${panel.key}:${pr.slug}`).toMatch(/^[a-z0-9-]+$/);
        expect(pr.label.trim().length).toBeGreaterThan(0);
        expect(getParameterPage(pr.slug), pr.slug).not.toBeNull();
      }
    }
  });

  it("the mega menu links each parameter to /parameters/<slug> and has a View-all link", () => {
    expect(mega).toMatch(/href=\{`\/parameters\/\$\{pr\.slug\}`\}/);
    expect(mega).toMatch(/data-testid="mega-param-link"/);
    expect(mega).toMatch(/data-testid="mega-view-all"[\s\S]*?href="\/parameters"|href="\/parameters"[\s\S]*?data-testid="mega-view-all"/);
    expect(accordion).toMatch(/href=\{`\/parameters\/\$\{pr\.slug\}`\}/);
  });
});

describe("NAV Phase 2 — negative (critical)", () => {
  const panels = getNavPanels();

  it("NO parameter appears under the wrong panel (cross-checked against data.ts)", () => {
    for (const panel of panels) {
      for (const pr of panel.params) {
        const page = getParameterPage(pr.slug)!;
        expect(page.panels.includes(panel.key as never), `${pr.slug} not in panel ${panel.key}`).toBe(true);
      }
    }
  });

  it("the desktop mega menu is desktop-only (hidden at 390px) and the accordion is the mobile pattern", () => {
    // The mega menu root is hidden below lg; the accordion carries no such gate.
    expect(mega).toMatch(/className="relative hidden lg:block"/);
    // HeaderNav renders the accordion inside the lg:hidden mobile panel, and the
    // mega menu in the hidden lg:flex desktop nav.
    expect(header).toMatch(/<ParametersMegaMenu panels=\{navPanels\}/);
    expect(header).toMatch(/<ParametersAccordion[\s\S]*?panels=\{navPanels\}/);
  });

  it("the mega menu closes on Escape (returning focus to the trigger) and on outside click (A3)", () => {
    expect(mega).toMatch(/e\.key === "Escape"/);
    expect(mega).toMatch(/triggerRef\.current\?\.focus\(\)/);
    expect(mega).toMatch(/addEventListener\("mousedown"/);
    expect(mega).toMatch(/!containerRef\.current\.contains/);
  });

  it("the mobile accordion uses tap, never hover, and stops propagation so a toggle does not close the menu", () => {
    expect(accordion).not.toMatch(/onMouseEnter|onMouseLeave|:hover(?!:)/);
    expect(accordion).toMatch(/onClick=\{\(e\) => \{[\s\S]*?stop\(e\)/);
    expect(accordion).toMatch(/e\.stopPropagation\(\)/);
  });
});

describe("NAV Phase 2 — edge", () => {
  const panels = getNavPanels();

  it("a panel with a single parameter still renders (builder keeps any panel with ≥1)", () => {
    for (const panel of panels) expect(panel.params.length).toBeGreaterThanOrEqual(1);
  });

  it("long parameter names wrap rather than overflow (no truncate / nowrap on the link)", () => {
    expect(mega).not.toMatch(/mega-param-link[\s\S]{0,200}?(truncate|whitespace-nowrap)/);
    expect(accordion).not.toMatch(/mobile-param-link[\s\S]{0,200}?(truncate|whitespace-nowrap)/);
  });

  it("scales to the full parameter set from build-time data (no runtime fetch), and the param column scrolls", () => {
    const total = panels.reduce((n, p) => n + p.params.length, 0);
    expect(total).toBeGreaterThan(100); // ~151 memberships
    expect(mega).not.toMatch(/fetch\(|useEffect\([^)]*fetch/); // no client fetch
    expect(mega).toMatch(/data-testid="mega-params"[\s\S]*?overflow-y-auto/);
  });

  it("every menu row is a ≥44px touch target (A2) and a keyboard user can move between panels", () => {
    // Panel + parameter rows use min-h-11 (44px).
    expect(mega).toMatch(/mega-panel-\$\{p\.slug\}[\s\S]*?min-h-11/);
    expect(mega).toMatch(/mega-param-link[\s\S]*?min-h-11/);
    expect(accordion).toMatch(/mobile-nav-parameters[\s\S]*?min-h-11/);
    expect(accordion).toMatch(/mobile-param-link[\s\S]*?min-h-11/);
    // Arrow-key navigation between panels.
    expect(mega).toMatch(/ArrowDown/);
    expect(mega).toMatch(/ArrowUp/);
  });
});
