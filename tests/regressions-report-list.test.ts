/**
 * tests/regressions-report-list.test.ts — REGRESSIONS finding D: the report list
 * on the Dashboard.
 *
 * FIXES5 moved the list to the Dashboard and off Profile. Archaeology found the
 * Dashboard code renders it correctly for a self-user (owner_id query → visible
 * reports → person filter that KEEPS null-member_id reports) and the nav links to
 * it; no code defect was reproducible, and the founder's account is now empty. So
 * the valuable deliverable is the regression the prior test lacked: it only
 * checked the `data-testid="report-cards"` STRING existed in the source, never
 * that the list is non-empty when reports exist. These tests lock the filtering
 * that decides whether a user with reports sees them or an empty list.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  buildPersonList,
  resolveSelectedPerson,
  filterReportsForPerson,
  shouldShowSelector,
} from "@/lib/dashboard/person-selector";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

const rep = (over: Record<string, unknown> = {}) => ({ id: "r", status: "complete", member_id: null, ...over });

describe("finding D — positive: a user with reports sees them on the Dashboard", () => {
  it("a single-user account (self, no family) keeps ALL its own reports — count preserved", () => {
    const persons = buildPersonList("Himanshu", []);
    const self = resolveSelectedPerson(persons, undefined);
    const reports = [rep({ id: "a" }), rep({ id: "b" })];
    const shown = filterReportsForPerson(reports, self);
    expect(shown).toHaveLength(2); // NOT filtered to empty — the crux of finding D
    expect(shown.map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("the Dashboard fetches the user's reports and renders them in report-cards", () => {
    const dash = read("app/(app)/dashboard/page.tsx");
    expect(dash).toMatch(/\.eq\("owner_id", user\.id\)/);
    expect(dash).toContain('data-testid="report-cards"');
    // The list is rendered from the person-filtered reports, not a constant.
    expect(dash).toMatch(/filterReportsForPerson\(allReports, selectedPerson\)/);
  });
});

describe("finding D — negative (critical)", () => {
  it("the report list is NOT on Profile (FIXES5's decision stands)", () => {
    const profile = read("app/(app)/profile/page.tsx");
    expect(profile).not.toContain('data-testid="report-cards"');
    expect(profile).not.toMatch(/from\(["']reports["']\)/);
  });

  it("the person selector never filters a single-user account to nothing", () => {
    const self = resolveSelectedPerson(buildPersonList("A", []), undefined);
    // Every own report (null member_id) survives; none is dropped.
    const reports = Array.from({ length: 5 }, (_, i) => rep({ id: `r${i}` }));
    expect(filterReportsForPerson(reports, self)).toHaveLength(5);
    // A single-user account hides the selector entirely (no accidental filter).
    expect(shouldShowSelector([])).toBe(false);
  });

  it("resolveSelectedPerson ALWAYS returns a person — never an empty/undefined selection", () => {
    const persons = buildPersonList("A", [{ id: "m1", label: "Mum" }]);
    expect(resolveSelectedPerson(persons, undefined).id).toBe("self");
    expect(resolveSelectedPerson(persons, "does-not-exist").id).toBe("self"); // stale/removed → self
    expect(resolveSelectedPerson(persons, "m1").id).toBe("m1");
  });

  it("a user with reports never falls into the empty state (empty is only length 0)", () => {
    const dash = read("app/(app)/dashboard/page.tsx");
    // The empty state is guarded strictly on allReports.length === 0.
    expect(dash).toMatch(/if \(allReports\.length === 0\)/);
  });
});

describe("finding D — edge", () => {
  it("a family member selected sees only that person's reports; self sees the unmatched", () => {
    const persons = buildPersonList("A", [{ id: "m1", label: "Mum" }]);
    const reports = [rep({ id: "own", member_id: null }), rep({ id: "mum", member_id: "m1" })];
    expect(filterReportsForPerson(reports, resolveSelectedPerson(persons, "self")).map((r) => r.id)).toEqual(["own"]);
    expect(filterReportsForPerson(reports, resolveSelectedPerson(persons, "m1")).map((r) => r.id)).toEqual(["mum"]);
  });

  it("a still-processing report is NOT filtered out by the selector (status is not a filter)", () => {
    const self = resolveSelectedPerson(buildPersonList("A", []), undefined);
    const reports = [rep({ id: "q", status: "queued" }), rep({ id: "c", status: "complete" })];
    expect(filterReportsForPerson(reports, self)).toHaveLength(2);
  });

  it("zero reports shows the empty state, not a broken list", () => {
    const self = resolveSelectedPerson(buildPersonList("A", []), undefined);
    expect(filterReportsForPerson([], self)).toHaveLength(0);
  });
});
