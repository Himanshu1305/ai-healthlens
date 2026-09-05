/**
 * tests/overnight2-font-preload.test.ts — OVERNIGHT2 Task 18. The founder's console
 * warned that a preloaded font woff2 was "not used within a few seconds". next/font
 * preloads every family by default; the serif/display face (Fraunces, headings only)
 * is the one that isn't painted immediately on body-heavy pages. It now sets
 * preload:false, so only the body font (Source Sans) is eagerly preloaded. The
 * runtime "no font-preload warning" check lives in e2e/overnight2-font-preload.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const layout = readFileSync(join(root, "app/layout.tsx"), "utf8");

/** Extract the option block of a next/font call by its variable name. */
function fontBlock(variable: string): string {
  const idx = layout.indexOf(variable);
  expect(idx, variable).toBeGreaterThan(0);
  // grab a window around the variable line to inspect its sibling options.
  const start = layout.lastIndexOf("({", idx);
  const end = layout.indexOf("});", idx);
  return layout.slice(start, end);
}

describe("OVERNIGHT2 Task 18", () => {
  it("the serif/display font (Fraunces) opts out of eager preload", () => {
    expect(fontBlock("--font-fraunces")).toMatch(/preload:\s*false/);
  });

  it("the body font (Source Sans) keeps its default preload (used immediately)", () => {
    expect(fontBlock("--font-source-sans")).not.toMatch(/preload:\s*false/);
  });
});
