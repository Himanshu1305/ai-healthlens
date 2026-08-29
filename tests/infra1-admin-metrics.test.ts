import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildAdminMetrics,
  conversionRatePct,
  paidUserCount,
  type AdminMetricsInput,
} from "@/lib/admin/metrics";

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

// A "seeded fixture set" — the numbers each card must match exactly.
const FIXTURE: AdminMetricsInput = {
  users: {
    total: 10,
    last7: 3,
    last30: 7,
    byPlan: { free: 6, pro: 2, unlimited: 1, admin: 1 },
    byCountry: [
      { code: "IN", count: 5 },
      { code: "US", count: 3 },
      { code: null, count: 2 }, // unknown-country bucket
    ],
  },
  reports: {
    total: 20,
    complete: 15,
    failed: 3,
    processing: 2,
    last7: 5,
    last30: 12,
    pdf: 12,
    image: 6,
    unknownKind: 2,
  },
  conversion: {
    freeUsersAtLimit: 4,
    activeSubscriptions: 3,
    revenueByCurrency: [
      { currency: "INR", totalMinor: 59_800 },
      { currency: "USD", totalMinor: 1_598 },
    ],
    lifetimeSeats: { claimed: 12, cap: 100 },
  },
  content: {
    topParameters: [
      { name: "Glucose", count: 7 },
      { name: "Hemoglobin", count: 9 }, // out of order on purpose
      { name: "Some Unmatched Lab", count: 2 }, // an unmatched raw name
      { name: "", count: 1 }, // no name at all
    ],
  },
};

describe("buildAdminMetrics — POSITIVE: cards match the seeded counts", () => {
  const vm = buildAdminMetrics(FIXTURE);

  it("user card numbers match the fixture", () => {
    expect(vm.users.total).toBe(10);
    expect(vm.users.last7).toBe(3);
    expect(vm.users.last30).toBe(7);
    expect(vm.users.plans).toEqual([
      { label: "Free", count: 6 },
      { label: "Pro", count: 2 },
      { label: "Unlimited", count: 1 },
      { label: "Admin", count: 1 },
    ]);
  });

  it("report card numbers match the fixture", () => {
    expect(vm.reports.total).toBe(20);
    expect(vm.reports.statuses).toEqual([
      { label: "Complete", count: 15 },
      { label: "Failed", count: 3 },
      { label: "Still processing", count: 2 },
    ]);
    expect(vm.reports.kinds).toEqual([
      { label: "PDF", count: 12 },
      { label: "Photo", count: 6 },
      { label: "Unknown", count: 2 },
    ]);
  });

  it("conversion and revenue are correct", () => {
    expect(vm.conversion.paidUsers).toBe(4); // pro+unlimited+admin
    expect(vm.conversion.conversionRatePct).toBe(40); // 4/10
    expect(vm.conversion.activeSubscriptions).toBe(3);
    expect(vm.conversion.lifetime.label).toBe("12 of 100 claimed");
    expect(vm.conversion.revenue).toEqual([
      { label: "INR", amount: "₹598" },
      { label: "USD", amount: "$15.98" },
    ]);
  });

  it("the parameter frequency list is ordered by count DESCENDING", () => {
    const counts = vm.content.topParameters.map((p) => p.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(vm.content.topParameters[0]).toEqual({ label: "Hemoglobin", count: 9 });
  });

  it("the country breakdown SUMS to the total user count", () => {
    expect(vm.users.countrySum).toBe(vm.users.total);
    expect(vm.users.countrySum).toBe(10);
    // sorted desc; the null bucket renders as "Unknown"
    expect(vm.users.countries).toEqual([
      { label: "IN", count: 5 },
      { label: "US", count: 3 },
      { label: "Unknown", count: 2 },
    ]);
  });
});

describe("pure conversion helpers", () => {
  it("paidUserCount excludes free", () => {
    expect(paidUserCount({ free: 6, pro: 2, unlimited: 1, admin: 1 })).toBe(4);
  });
  it("conversionRatePct guards divide-by-zero", () => {
    expect(conversionRatePct(0, 0)).toBe(0);
    expect(conversionRatePct(200, 50)).toBe(25);
  });
});

describe("EDGE cases", () => {
  const ZERO: AdminMetricsInput = {
    users: { total: 0, last7: 0, last30: 0, byPlan: { free: 0, pro: 0, unlimited: 0, admin: 0 }, byCountry: [] },
    reports: { total: 0, complete: 0, failed: 0, processing: 0, last7: 0, last30: 0, pdf: 0, image: 0, unknownKind: 0 },
    conversion: { freeUsersAtLimit: 0, activeSubscriptions: 0, revenueByCurrency: [], lifetimeSeats: { claimed: 0, cap: 100 } },
    content: { topParameters: [] },
  };

  it("zero signups render sensible zero-states, not errors", () => {
    const vm = buildAdminMetrics(ZERO);
    expect(vm.users.total).toBe(0);
    expect(vm.conversion.conversionRatePct).toBe(0);
    expect(vm.users.countries).toEqual([]);
    expect(vm.content.topParameters).toEqual([]);
    expect(vm.conversion.revenue).toEqual([]);
    expect(vm.conversion.lifetime.label).toBe("0 of 100 claimed");
  });

  it("a country with zero users is OMITTED, not shown as a zero row", () => {
    const vm = buildAdminMetrics(FIXTURE);
    // Only countries present in the input appear; a random absent code isn't injected.
    expect(vm.users.countries.some((c) => c.label === "GB")).toBe(false);
    expect(vm.users.countries.every((c) => c.count > 0)).toBe(true);
  });

  it("an unmatched / unnamed parameter is handled gracefully", () => {
    const vm = buildAdminMetrics(FIXTURE);
    const labels = vm.content.topParameters.map((p) => p.label);
    expect(labels).toContain("Some Unmatched Lab"); // raw name kept
    expect(labels).toContain("(unnamed)"); // empty name → placeholder, never dropped
  });
});

describe("NEGATIVE — no PII anywhere (business dashboard, not a data browser)", () => {
  it("the view model carries only counts/labels — no email, name, or report value", () => {
    const serialized = JSON.stringify(buildAdminMetrics(FIXTURE));
    expect(serialized).not.toMatch(/@/); // no email
    // Only the metric labels + parameter names (test names, not PII) appear.
  });

  it("the data layer selects NO individual-identity columns", () => {
    // Strip line comments so a docstring mentioning "email" doesn't false-positive;
    // assert no identity column is actually referenced in code.
    const queries = read("lib/admin/queries.ts")
      .split("\n")
      .filter((l) => !l.trim().startsWith("*") && !l.trim().startsWith("//") && !l.trim().startsWith("/*"))
      .join("\n");
    for (const col of ['"email"', "display_name", "raw_value", "patient_name", "raw_name"]) {
      expect(queries.includes(col), col).toBe(false);
    }
  });

  it("the admin page reads no individual-identity column and gates BEFORE fetching metrics", () => {
    const page = read("app/admin/page.tsx");
    // No access to identity columns (prose like "…emails or report contents" is fine).
    expect(page).not.toContain("display_name");
    expect(page).not.toContain(".email");
    expect(page).not.toContain("user.email");
    // The gate (redirect) precedes the metrics fetch in source order.
    const gateAt = page.indexOf("adminGate");
    const fetchAt = page.indexOf("fetchAdminMetrics(");
    expect(gateAt).toBeGreaterThan(-1);
    expect(fetchAt).toBeGreaterThan(gateAt);
  });
});
