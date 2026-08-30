/**
 * tests/redesign-tabs.test.ts — PHASE 5. Tabs for the SECONDARY sections only.
 * The component is .tsx (vitest can't render it — lesson #10), so the interaction
 * (switch panels, keyboard, gating) is in e2e/redesign-tabs.spec.ts. Here we pin
 * the structural guarantees at the source level: correct ARIA, 44px targets, the
 * three secondary tabs, and — critically — that PARAMETERS are never tabbed.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("PHASE 5 — Tabs component ARIA + affordances", () => {
  const src = read("components/Tabs.tsx");

  it("uses the correct ARIA roles and relationships", () => {
    expect(src).toContain('role="tablist"');
    expect(src).toContain('role="tab"');
    expect(src).toContain('role="tabpanel"');
    expect(src).toContain("aria-selected");
    expect(src).toContain("aria-controls");
    expect(src).toContain("aria-labelledby");
  });

  it("is keyboard navigable (arrow / home / end) with a roving tabindex", () => {
    expect(src).toContain("ArrowRight");
    expect(src).toContain("ArrowLeft");
    expect(src).toMatch(/tabIndex=\{selected \? 0 : -1\}/);
  });

  it("tab targets are at least 44px (min-h-11)", () => {
    expect(src).toContain("min-h-11");
  });
});

describe("PHASE 5 — tabs are used for the secondary sections, NEVER for parameters", () => {
  const page = read("app/(app)/results/[id]/page.tsx");

  it("renders exactly the two secondary tabs (finding 10 — merged doctor tabs)", () => {
    // The separate "Questions for your doctor" tab is merged into "For your
    // doctor", so there is no longer a `questions` tab id.
    expect(page).not.toMatch(/id:\s*"questions"/);
    expect(page).toMatch(/id:\s*"doctor"/);
    expect(page).toMatch(/id:\s*"overall"/);
  });

  it("the parameters are rendered ABOVE the Tabs and never inside a tab panel", () => {
    const tabsAt = page.indexOf("<Tabs");
    expect(tabsAt).toBeGreaterThan(-1);
    const beforeTabs = page.slice(0, tabsAt);
    const fromTabs = page.slice(tabsAt);
    // ParameterCard is used in the sections above the Tabs…
    expect(beforeTabs).toContain("<ParameterCard");
    // …and never inside the Tabs block (a reader must never tap a tab to find a
    // parameter is out of range).
    expect(fromTabs).not.toContain("<ParameterCard");
    expect(fromTabs).not.toContain("PanelGroup");
  });

  it("the doctor PDF (which was 'almost not visible') is one of the tabs", () => {
    expect(page).toContain("DoctorSummaryButton");
    // It sits inside the Tabs block.
    const fromTabs = page.slice(page.indexOf("<Tabs"));
    expect(fromTabs).toContain("DoctorSummaryButton");
  });
});
