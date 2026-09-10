/**
 * tests/session3-pattern-ui.test.ts — Session 3 Task 2. The pattern page route
 * renders the patient-first structure in order, gates the food card and lifestyle
 * section on their fields, and keeps cannotDetermine after food/lifestyle.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const src = readFileSync(join(root, "app/patterns/[slug]/page.tsx"), "utf8");

const idx = (s: string) => {
  const i = src.indexOf(s);
  expect(i, `"${s}" present`).toBeGreaterThan(-1);
  return i;
};

describe("Task 2 — pattern page patient-first structure", () => {
  it("renders comfortNote first, then meaning, common causes, what doctors look at", () => {
    const comfort = idx('data-testid="pattern-comfort-note"');
    const meaning = idx('data-testid="pattern-meaning"');
    const causes = idx('data-testid="pattern-common-causes"');
    const lookAt = idx('data-testid="pattern-look-at"');
    expect(comfort).toBeLessThan(meaning);
    expect(meaning).toBeLessThan(causes);
    expect(causes).toBeLessThan(lookAt);
  });

  it("cannotDetermine comes AFTER the food and lifestyle sections", () => {
    const lookAt = idx('data-testid="pattern-look-at"');
    const food = idx("<FoodSummaryCard");
    const lifestyle = idx('data-testid="pattern-lifestyle"');
    const cannot = idx('data-testid="pattern-cannot-determine"');
    expect(lookAt).toBeLessThan(food);
    expect(food).toBeLessThan(lifestyle);
    expect(lifestyle).toBeLessThan(cannot);
  });

  it("the food card is gated on a resolved food hub; lifestyle on the note", () => {
    expect(src).toMatch(/food &&\s*\(\s*<div/);
    expect(src).toMatch(/p\.lifestyleNote &&/);
  });

  it("the comfort note uses a calm tint, never a warning/critical colour", () => {
    const block = src.slice(
      idx('data-testid="pattern-comfort-note"') - 200,
      idx('data-testid="pattern-comfort-note"') + 200,
    );
    expect(block).toMatch(/bg-brand\/5/);
    expect(block).not.toMatch(/status-critical|status-warn|bg-red|text-red/);
  });

  it("common causes render each with its citation", () => {
    expect(src).toContain('data-testid="pattern-common-cause"');
    expect(src).toContain("[{c.source.body}]");
  });
});
