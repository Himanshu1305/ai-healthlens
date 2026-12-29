/**
 * tests/wider-pages.test.ts — overnight item 3. Long-read pages share
 * ReadingLayout (72ch column + sidebar at ≥ lg), hubs use the full width.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const LONG_READS = [
  "app/parameters/[slug]/page.tsx",
  "components/CalculatorPageShell.tsx",
  "app/calculators/a1c/page.tsx",
  "app/calculators/egfr/page.tsx",
  "app/calculators/cholesterol-ratio/page.tsx",
  "app/blog/_components/BlogArticleView.tsx",
  "app/learn/[category]/[slug]/page.tsx",
  "app/learn/reading-your-report/page.tsx",
  "app/learn/reading-your-report/[slug]/page.tsx",
  "app/learn/reading-your-report/formats/page.tsx",
  "app/learn/reading-your-report/formats/[slug]/page.tsx",
  "app/how-it-works/page.tsx",
  "app/privacy-first/page.tsx",
  "app/(marketing)/security/page.tsx",
  "app/about/page.tsx",
  "app/pregnancy/page.tsx",
  "app/(marketing)/annual-blood-test-review/page.tsx",
  "app/(marketing)/meera/page.tsx",
  "app/analyze/page.tsx",
];

const HUBS = [
  "app/calculators/page.tsx",
  "app/systems/page.tsx",
  "app/systems/[slug]/page.tsx",
  "app/learn/page.tsx",
  "app/learn/[category]/page.tsx",
  "app/blog/page.tsx",
  "app/glossary/page.tsx",
  "app/compare/page.tsx",
  "app/understand/page.tsx",
  "app/(marketing)/parents-health/page.tsx",
];

describe("wider pages", () => {
  it.each(LONG_READS)("%s uses the reading layout", (file) => {
    expect(read(file)).toContain("<ReadingLayout");
  });

  it.each(HUBS)("%s fills the width", (file) => {
    expect(read(file)).toContain("max-w-[1400px]");
    expect(read(file)).not.toContain("max-w-3xl");
  });

  it("the reading column is capped at 72ch and the sidebar is desktop-only", () => {
    expect(read("components/ReadingLayout.tsx")).toContain("max-w-[72ch]");
    expect(read("components/ReadingSidebar.tsx")).toContain('"hidden lg:block print:hidden"');
  });

  it("every locale translates the sidebar strings", () => {
    const en = JSON.parse(read("locales/en.json")).readingSidebar as Record<string, string>;
    for (const code of ["hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"]) {
      const other = JSON.parse(read(`locales/${code}.json`)).readingSidebar as Record<string, string>;
      expect(Object.keys(other), code).toEqual(Object.keys(en));
      for (const key of Object.keys(en)) expect(other[key], `${code}.${key}`).not.toBe(en[key]);
    }
  });
});
