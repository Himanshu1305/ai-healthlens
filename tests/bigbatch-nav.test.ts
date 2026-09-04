/**
 * tests/bigbatch-nav.test.ts — BIGBATCH Phase 1: the mega-menu hover-intent fix
 * (a short close DELAY, since the menu closes on JS onMouseLeave) and the top
 * "All parameters" link. Visibility / hover-path behaviour lives in
 * e2e/bigbatch-nav-journey.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const mega = read("components/ParametersMegaMenu.tsx");
const accordion = read("components/ParametersAccordion.tsx");
const en = JSON.parse(read("locales/en.json")) as { nav: Record<string, string> };

describe("BIGBATCH Phase 1 — positive", () => {
  it('the mega menu has a top "All parameters" link → /parameters', () => {
    expect(mega).toMatch(/data-testid="mega-all-parameters"[\s\S]*?href="\/parameters"|href="\/parameters"[\s\S]*?data-testid="mega-all-parameters"/);
    expect(en.nav.allParameters).toMatch(/all parameters/i);
  });

  it('the mobile accordion also exposes the "All parameters" link (both viewports)', () => {
    expect(accordion).toMatch(/data-testid="mega-all-parameters"[\s\S]*?href="\/parameters"|href="\/parameters"[\s\S]*?data-testid="mega-all-parameters"/);
  });

  it("the menu closes on a DELAY (onMouseLeave schedules a timed close, not an immediate one)", () => {
    expect(mega).toMatch(/onMouseLeave=\{scheduleClose\}/);
    expect(mega).toMatch(/onMouseEnter=\{openMenu\}/);
    expect(mega).toMatch(/closeTimer\.current = setTimeout\(\(\) => setOpen\(false\), \d+\)/);
    // Re-entering cancels the pending close (hover-intent).
    expect(mega).toMatch(/const openMenu = \(\) => \{[\s\S]*?cancelClose\(\)/);
  });
});

describe("BIGBATCH Phase 1 — negative (critical)", () => {
  it("the close delay does not exceed 300ms (a slow menu is worse than a closing one)", () => {
    const m = mega.match(/setTimeout\(\(\) => setOpen\(false\), (\d+)\)/);
    expect(m, "close-delay setTimeout present").not.toBeNull();
    const ms = Number(m![1]);
    expect(ms).toBeGreaterThan(0);
    expect(ms).toBeLessThanOrEqual(300);
  });

  it("mouseLeave does NOT close the menu immediately (no bare setOpen(false) on leave)", () => {
    expect(mega).not.toMatch(/onMouseLeave=\{\(\) => setOpen\(false\)\}/);
  });
});

describe("BIGBATCH Phase 1 — edge", () => {
  it('the "All parameters" link does not appear twice in the mega menu', () => {
    const count = (mega.match(/data-testid="mega-all-parameters"/g) ?? []).length;
    expect(count).toBe(1);
  });

  it("Escape still closes the menu and returns focus to the trigger (keyboard preserved)", () => {
    expect(mega).toMatch(/e\.key === "Escape"/);
    expect(mega).toMatch(/triggerRef\.current\?\.focus\(\)/);
    expect(mega).toMatch(/ArrowDown/);
  });

  it("the pending close is cleared on unmount (no stray timer)", () => {
    expect(mega).toMatch(/return \(\) => \{[\s\S]*?cancelClose\(\);[\s\S]*?\};/);
  });
});
