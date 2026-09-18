/**
 * tests/overnight2-nav.test.ts — OVERNIGHT2 Task 7: the Explore dropdown exposes the
 * four canonical destinations (All articles → /learn, Parameters → /parameters,
 * Foods → /foods, Glossary → /glossary) on both viewports. Interactive open/close and
 * visibility live in e2e/overnight2-nav-journey.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const nav = read("components/HeaderNav.tsx");
const en = JSON.parse(read("locales/en.json")) as { nav: Record<string, string> };

const CANONICAL: Array<[string, string]> = [
  ["explore-all-articles", "/learn"],
  // Parameters left Explore (it has its own mega menu); Patterns + Conditions joined.
  ["explore-patterns", "/patterns"],
  ["explore-conditions", "/conditions"],
  ["explore-foods", "/foods"],
  ["explore-glossary", "/glossary"],
];

describe("OVERNIGHT2 Task 7 — positive", () => {
  it("the Explore menu defines all four canonical destinations with the right href", () => {
    for (const [testid, href] of CANONICAL) {
      const re = new RegExp(`href:\\s*"${href.replace("/", "\\/")}"[^}]*testid:\\s*"${testid}"`);
      expect(re.test(nav), testid).toBe(true);
    }
  });

  it("both the desktop dropdown and the mobile list render the item testid", () => {
    // desktop: data-testid={l.testid}; mobile: data-testid={`mobile-${l.testid}`}
    expect(nav).toMatch(/data-testid=\{l\.testid\}/);
    expect(nav).toMatch(/data-testid=\{l\.testid \? `mobile-\$\{l\.testid\}` : undefined\}/);
  });

  it("the Glossary label exists in i18n", () => {
    expect(en.nav.glossary).toMatch(/glossar/i);
  });
});

describe("OVERNIGHT2 Task 7 — negative", () => {
  it("each canonical destination appears exactly once in the Explore menu", () => {
    for (const [testid] of CANONICAL) {
      const count = (nav.match(new RegExp(`testid:\\s*"${testid}"`, "g")) ?? []).length;
      expect(count, testid).toBe(1);
    }
  });
});
