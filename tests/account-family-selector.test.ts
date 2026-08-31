/**
 * Phase 4 — family person selector (finding D). A DROPDOWN, not tabs. These test
 * the pure model: the person list, selection resolution, per-person filtering,
 * the hidden-when-no-family rule, and the S4 heading (name outside the dropdown).
 */
import { describe, it, expect } from "vitest";
import {
  buildPersonList,
  resolveSelectedPerson,
  filterReportsForPerson,
  shouldShowSelector,
  personHeading,
  SELF_ID,
} from "@/lib/dashboard/person-selector";

const members = [
  { id: "m1", label: "Asha" },
  { id: "m2", label: "Ravi" },
  { id: "m3", label: "Priya" },
];

const reports = [
  { id: "r0", member_id: null }, // account holder's own
  { id: "r1", member_id: "m1" }, // Asha
  { id: "r2", member_id: "m2" }, // Ravi
  { id: "r3", member_id: null }, // extracted name matched nobody → holder
];

describe("Phase 4 positive", () => {
  it("a user with 3 family members gets a selector with 4 options", () => {
    const persons = buildPersonList("Kamlesh", members);
    expect(persons).toHaveLength(4);
    expect(persons[0]).toEqual({ id: SELF_ID, name: "Kamlesh", isSelf: true });
    expect(persons.map((p) => p.name)).toEqual(["Kamlesh", "Asha", "Ravi", "Priya"]);
  });

  it("selecting a person filters the list to that person", () => {
    const persons = buildPersonList("Kamlesh", members);
    const asha = resolveSelectedPerson(persons, "m1");
    expect(filterReportsForPerson(reports, asha).map((r) => r.id)).toEqual(["r1"]);
  });

  it("the selected person's name renders as a heading (S4, outside the dropdown)", () => {
    const persons = buildPersonList("Kamlesh", members);
    expect(personHeading(resolveSelectedPerson(persons, "m2"))).toBe("Ravi's reports");
    expect(personHeading(resolveSelectedPerson(persons, null))).toBe("Your reports");
  });
});

describe("Phase 4 negative (critical)", () => {
  it("a user with NO family members sees no selector", () => {
    expect(shouldShowSelector([])).toBe(false);
    expect(shouldShowSelector(members)).toBe(true);
  });

  it("a report is NEVER hidden because its name matched nobody — it stays under the holder", () => {
    const persons = buildPersonList("Kamlesh", members);
    const self = resolveSelectedPerson(persons, SELF_ID);
    const held = filterReportsForPerson(reports, self).map((r) => r.id);
    // Both null-member reports (own + unmatched) remain visible under the holder.
    expect(held).toEqual(["r0", "r3"]);
    // And no report vanishes from EVERY view: union across all persons == all.
    const seen = new Set<string>();
    for (const p of persons) filterReportsForPerson(reports, p).forEach((r) => seen.add(r.id));
    expect(seen.size).toBe(reports.length);
  });

  it("the selected name is available outside the dropdown for every member", () => {
    const persons = buildPersonList("Kamlesh", members);
    for (const p of persons.filter((x) => !x.isSelf)) {
      expect(personHeading(p)).toContain(p.name);
    }
  });
});

describe("Phase 4 edge", () => {
  it("a family member with zero reports yields an empty list (person-named empty state)", () => {
    const persons = buildPersonList("Kamlesh", members);
    const priya = resolveSelectedPerson(persons, "m3");
    expect(filterReportsForPerson(reports, priya)).toEqual([]);
    expect(personHeading(priya)).toBe("Priya's reports");
  });

  it("a report with a null patient_name (null member_id) appears under the account holder", () => {
    const persons = buildPersonList("Kamlesh", members);
    const self = persons[0];
    expect(filterReportsForPerson([{ id: "x", member_id: null }], self)).toHaveLength(1);
  });

  it("an unknown / removed-member param falls back to the account holder (sensible default)", () => {
    const persons = buildPersonList("Kamlesh", members);
    expect(resolveSelectedPerson(persons, "does-not-exist").isSelf).toBe(true);
    expect(resolveSelectedPerson(persons, undefined).isSelf).toBe(true);
  });

  it("the account holder's name falls back to 'You' when none is set (never blank)", () => {
    expect(buildPersonList("", members)[0].name).toBe("You");
    expect(buildPersonList(null, [])[0].name).toBe("You");
  });
});
