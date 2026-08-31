/**
 * Phase 5 — comparison availability (finding E). With one report the link would
 * vanish; we EXPLAIN instead. Comparison is PER-PERSON and must never mix people.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { compareAvailability } from "@/lib/dashboard/compare-availability";
import {
  buildPersonList,
  resolveSelectedPerson,
  filterReportsForPerson,
} from "@/lib/dashboard/person-selector";

const members = [
  { id: "m1", label: "Asha" },
  { id: "m2", label: "Ravi" },
];
const reports = [
  { id: "r0", member_id: null },
  { id: "r1", member_id: null },
  { id: "r2", member_id: "m1" },
  { id: "r3", member_id: "m1" },
  { id: "r4", member_id: "m2" }, // Ravi: only one
];

describe("Phase 5 positive", () => {
  it("two or more reports → comparison available (no explanation)", () => {
    expect(compareAvailability(2)).toEqual({ available: true, explainSingle: false });
    expect(compareAvailability(3)).toEqual({ available: true, explainSingle: false });
  });

  it("exactly one report → explanation shown, link hidden", () => {
    expect(compareAvailability(1)).toEqual({ available: false, explainSingle: true });
  });
});

describe("Phase 5 negative (critical)", () => {
  it("comparison never mixes reports from different people", () => {
    const persons = buildPersonList("Kamlesh", members);
    for (const p of persons) {
      const set = filterReportsForPerson(reports, p);
      const ids = new Set(set.map((r) => r.member_id ?? "self"));
      // Every report in a person's comparison set belongs to exactly that person.
      expect(ids.size).toBeLessThanOrEqual(1);
      if (p.isSelf) expect(set.every((r) => !r.member_id)).toBe(true);
      else expect(set.every((r) => r.member_id === p.id)).toBe(true);
    }
  });

  it("the explanation does NOT appear when comparison is available", () => {
    expect(compareAvailability(2).explainSingle).toBe(false);
    expect(compareAvailability(5).explainSingle).toBe(false);
  });

  it("zero reports shows neither the link nor the single-report explanation", () => {
    // Zero is the person-empty state, not the compare explanation.
    expect(compareAvailability(0)).toEqual({ available: false, explainSingle: false });
  });

  it("the compare page scopes its query by member_id (per-person, not all reports)", () => {
    const src = readFileSync(
      fileURLToPath(new URL("../app/(app)/dashboard/compare/page.tsx", import.meta.url)),
      "utf8",
    );
    // Self → member_id IS NULL; a member → eq member_id. Never an unscoped query.
    expect(src).toContain('.is("member_id", null)');
    expect(src).toContain('.eq("member_id", personId)');
  });
});

describe("Phase 5 edge", () => {
  it("a family member with exactly two reports can compare", () => {
    const persons = buildPersonList("Kamlesh", members);
    const asha = resolveSelectedPerson(persons, "m1");
    expect(compareAvailability(filterReportsForPerson(reports, asha).length).available).toBe(true);
  });

  it("switching person updates comparison availability", () => {
    const persons = buildPersonList("Kamlesh", members);
    const ravi = resolveSelectedPerson(persons, "m2"); // 1 report → explain
    const asha = resolveSelectedPerson(persons, "m1"); // 2 reports → available
    expect(compareAvailability(filterReportsForPerson(reports, ravi).length)).toEqual({
      available: false,
      explainSingle: true,
    });
    expect(compareAvailability(filterReportsForPerson(reports, asha).length).available).toBe(true);
  });
});
