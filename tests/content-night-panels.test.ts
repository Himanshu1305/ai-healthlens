/**
 * tests/content-night-panels.test.ts — CONTENT_NIGHT Task 4. Panel landing pages
 * (/understand/*-test) group ≥4 member landings, have a unique H1, and carry no
 * diagnosis language.
 */
import { describe, it, expect } from "vitest";
import { publishedUnderstandPages, getUnderstandPage, conditionMembers, type UnderstandCondition } from "@/content/understand/data";

const PANELS = ["cbc-test", "lipid-profile-test", "liver-function-test", "kidney-function-test", "thyroid-profile-test"];
const BANNED = ["you have", "diagnose", "diagnosis of", "cure", "widely considered"];

describe("Task 4 — panel landing pages (positive)", () => {
  it("all five panel pages exist as conditions with ≥4 member landings", () => {
    for (const slug of PANELS) {
      const p = getUnderstandPage(slug);
      expect(p, slug).not.toBeNull();
      expect(p!.kind).toBe("condition");
      expect(conditionMembers(p as UnderstandCondition).length, slug).toBeGreaterThanOrEqual(4);
      expect((p as UnderstandCondition).faqs.length, slug).toBeGreaterThanOrEqual(4);
    }
  });
});

describe("Task 4 — negative", () => {
  it("no panel H1 duplicates any other understand page H1", () => {
    const h1s = publishedUnderstandPages().map((p) => p.h1);
    const dupes = h1s.filter((h, i) => h1s.indexOf(h) !== i);
    expect(dupes).toEqual([]);
  });
  it("no diagnosis / health-claim language on any panel page", () => {
    for (const slug of PANELS) {
      const p = getUnderstandPage(slug) as UnderstandCondition;
      const blob = [p.intro, ...p.faqs.flatMap((f) => [f.q, f.a])].join(" ").toLowerCase();
      for (const b of BANNED) expect(blob.includes(b), `${slug}: "${b}"`).toBe(false);
    }
  });
});

describe("Task 4 — edge", () => {
  it("every member landing a panel references actually exists (no dead link)", () => {
    for (const slug of PANELS) {
      const p = getUnderstandPage(slug) as UnderstandCondition;
      const resolved = conditionMembers(p).length;
      expect(resolved, `${slug}: all members resolve`).toBe(p.memberLandingSlugs.length);
    }
  });
});
