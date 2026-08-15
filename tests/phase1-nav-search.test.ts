import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  filterEntries,
  groupResults,
  MIN_QUERY_LEN,
  type SearchEntry,
} from "@/lib/search/filter";

const INDEX: SearchEntry[] = JSON.parse(
  readFileSync(join(process.cwd(), "public", "search-index.json"), "utf8"),
);

const titles = (q: string, limit = 8) =>
  filterEntries(INDEX, q, limit).map((r) => r.title);

describe("search index", () => {
  it("is generated with ≥50 entries", () => {
    expect(INDEX.length).toBeGreaterThanOrEqual(50);
  });
  it("every entry has an absolute slug and a type", () => {
    for (const e of INDEX) {
      expect(e.slug.startsWith("/")).toBe(true);
      expect(["parameter", "panel", "article", "page"]).toContain(e.type);
    }
  });
});

describe("search — positive", () => {
  it("'Hb' returns Hemoglobin", () => {
    expect(titles("Hb")).toContain("Hemoglobin");
  });
  it("'sugar' returns Fasting Glucose or HbA1c", () => {
    const r = titles("sugar");
    expect(r.includes("Fasting Glucose") || r.includes("HbA1c")).toBe(true);
  });
  it("'SGPT' returns ALT (SGPT)", () => {
    expect(titles("SGPT")).toContain("ALT (SGPT)");
  });
  it("groups results by type", () => {
    const groups = groupResults(filterEntries(INDEX, "cholesterol", 8));
    expect(groups.length).toBeGreaterThan(0);
    expect(groups.every((g) => g.items.length > 0)).toBe(true);
  });
});

describe("search — negative & edge", () => {
  it("gibberish returns nothing (empty state, no crash)", () => {
    expect(filterEntries(INDEX, "zzzqqq")).toEqual([]);
  });
  it("a single character does not fire (min 2 chars)", () => {
    expect(filterEntries(INDEX, "H")).toEqual([]);
    expect(MIN_QUERY_LEN).toBe(2);
  });
  it("special/regex characters are treated literally (no throw, no injection)", () => {
    expect(() => filterEntries(INDEX, "(.*)+[")).not.toThrow();
    expect(filterEntries(INDEX, "<script>alert(1)</script>")).toEqual([]);
  });
  it("caps results at the requested limit", () => {
    expect(filterEntries(INDEX, "a", 8).length).toBeLessThanOrEqual(8);
  });
});
