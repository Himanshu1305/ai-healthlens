import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";

const ROUTE: Record<string, string> = {
  "/analyze": "app/analyze/page.tsx",
  "/calculators/biological-age": "app/calculators/biological-age/page.tsx",
  "/parents-health": "app/(marketing)/parents-health/page.tsx",
  "/calculators": "app/calculators/page.tsx",
  "/dashboard/compare": "app/(app)/dashboard/compare/page.tsx",
  "/dashboard/questions": "app/(app)/dashboard/questions/page.tsx",
  "/meera": "app/(marketing)/meera/page.tsx",
  "/foods": "app/foods/page.tsx",
  "/parameters": "app/parameters/page.tsx",
  "/annual-blood-test-review": "app/(marketing)/annual-blood-test-review/page.tsx",
  "/pregnancy": "app/pregnancy/page.tsx",
  "/languages": "app/languages/page.tsx",
};

describe("homepage feature grid", () => {
  it("has 12 cards, each linking to a page that exists", () => {
    const src = readFileSync("components/home/FeatureGrid.tsx", "utf8");
    const hrefs = [...src.matchAll(/href: "([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toHaveLength(12);
    for (const h of hrefs) {
      const f = ROUTE[h];
      expect(f, h).toBeDefined();
      expect(existsSync(f!), `${h} -> ${f}`).toBe(true);
    }
  });
  it("sits right after the hero on the homepage", () => {
    const page = readFileSync("app/(marketing)/page.tsx", "utf8");
    expect(page.indexOf("<FeatureGrid />")).toBeGreaterThan(page.indexOf("<HomeHero />"));
    expect(page.indexOf("<FeatureGrid />")).toBeLessThan(page.indexOf("privacy-trust-strip"));
  });
});
