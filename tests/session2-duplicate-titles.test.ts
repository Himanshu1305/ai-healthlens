/**
 * tests/session2-duplicate-titles.test.ts — Session 2 Task 8B duplicate-content
 * check: no two published pages (parameters, patterns, conditions) share a title
 * or a meta description.
 */
import { describe, it, expect } from "vitest";
import { publishedParameterPages } from "@/content/parameters/data";
import { publishedPatternPages, patternTitle, patternMeta } from "@/content/patterns/data";
import { publishedConditionPages, conditionTitle, conditionMeta } from "@/content/conditions/data";

function dupes(values: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) (seen.has(v) ? dup : seen).add(v);
  return [...dup];
}

describe("Task 8B — no duplicate titles or meta descriptions", () => {
  it("parameter page titles are unique", () => {
    const titles = publishedParameterPages().map((p) => p.title);
    expect(dupes(titles)).toEqual([]);
  });

  it("parameter meta descriptions are unique", () => {
    const metas = publishedParameterPages().map((p) => p.metaDescription);
    expect(dupes(metas)).toEqual([]);
  });

  it("pattern titles and metas are unique", () => {
    expect(dupes(publishedPatternPages().map(patternTitle))).toEqual([]);
    expect(dupes(publishedPatternPages().map(patternMeta))).toEqual([]);
  });

  it("condition titles and metas are unique", () => {
    expect(dupes(publishedConditionPages().map(conditionTitle))).toEqual([]);
    expect(dupes(publishedConditionPages().map(conditionMeta))).toEqual([]);
  });

  it("no title collides ACROSS the three new/param page types", () => {
    const all = [
      ...publishedParameterPages().map((p) => p.title),
      ...publishedPatternPages().map(patternTitle),
      ...publishedConditionPages().map(conditionTitle),
    ];
    expect(dupes(all)).toEqual([]);
  });
});
