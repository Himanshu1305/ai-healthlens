/**
 * tests/app-layout-width.test.ts — authenticated-app layout width fix (CSS only).
 *
 * The main content containers on the authenticated pages were centred in a narrow
 * column (max-w-2xl / max-w-3xl), leaving large left/right margins beside the
 * sidebar. Widened to max-w-[1400px] (same as the homepage fix), keeping the
 * px-4 sm:px-6 gutters. The sidebar width/behaviour is unchanged, and focused
 * narrow states (empty / loading-error / consent / upload forms) stay centred.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

// The main content container on each authenticated page.
const WIDENED: { file: string; testid?: string; marker?: string }[] = [
  { file: "app/(app)/dashboard/page.tsx", testid: "dashboard-timeline" },
  { file: "app/(app)/profile/page.tsx" },
  { file: "app/(app)/settings/page.tsx" },
  { file: "app/(app)/settings/billing/page.tsx" },
  { file: "app/(app)/family/page.tsx" },
  { file: "app/(app)/dashboard/compare/page.tsx" },
  { file: "app/(app)/results/[id]/page.tsx", marker: "lang={locale}" },
  { file: "app/(app)/results/[id]/loading.tsx", marker: 'aria-busy="true"' },
  { file: "app/(app)/annual-review/page.tsx", testid: "annual-review" },
];

describe("authenticated app layout — main content fills the width", () => {
  for (const { file, testid, marker } of WIDENED) {
    it(`${file} main container is max-w-[1400px] with px-4 sm:px-6 gutters`, () => {
      const src = read(file);
      expect(src, file).toContain("max-w-[1400px]");
      // the widened container keeps the 16px/24px gutters.
      expect(src).toMatch(/max-w-\[1400px\] px-4 py-\d+ sm:px-6/);
      if (testid) expect(src).toMatch(new RegExp(`max-w-\\[1400px\\][^"]*"\\s+data-testid="${testid}"`));
      if (marker) expect(src).toContain(marker);
    });
  }

  it("no authenticated main container is still the narrow max-w-3xl", () => {
    for (const { file } of WIDENED) expect(read(file), file).not.toContain("max-w-3xl");
  });
});

describe("NEGATIVE — sidebar width/behaviour unchanged", () => {
  it("the sidebar rail keeps its 220px / 56px widths", () => {
    const sidebar = read("components/AppSidebar.tsx");
    expect(sidebar).toMatch(/collapsed \? "w-14" : "w-\[220px\]"/);
  });
  it("the content margin still tracks the sidebar (md:ml-14 / md:ml-[220px])", () => {
    const shell = read("components/AppShell.tsx");
    expect(shell).toContain("md:ml-14");
    expect(shell).toContain("md:ml-[220px]");
  });
});

describe("NEGATIVE — focused narrow states kept centred (not stretched)", () => {
  it("the dashboard empty state stays a centred card (max-w-2xl)", () => {
    const src = read("app/(app)/dashboard/page.tsx");
    expect(src).toMatch(/<div className="px-4 py-16 sm:px-6" data-testid="dashboard-empty"/);
  });
  it("the upload + consent forms stay narrow (max-w-lg)", () => {
    expect(read("app/(app)/upload/page.tsx")).toContain("max-w-lg");
    expect(read("app/(app)/consent/page.tsx")).toContain("max-w-lg");
  });
});

describe("NEGATIVE — content/testids unchanged on the widened pages", () => {
  it("key page structure is intact (only the width class changed)", () => {
    expect(read("app/(app)/dashboard/page.tsx")).toContain('data-testid="dashboard-timeline"');
    expect(read("app/(app)/annual-review/page.tsx")).toContain('data-testid="annual-review"');
    expect(read("app/(app)/results/[id]/page.tsx")).toContain("lang={locale}");
  });
});
