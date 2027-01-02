/**
 * tests/synthesis-compare.test.ts — free-vs-paid comparison (Phase 5).
 *
 * The gated rows are DERIVED from lib/entitlements.ts. These tests cross-check
 * every derived row against the entitlements source of truth, so the table can
 * never claim a feature the model does not grant.
 */
import { describe, it, expect } from "vitest";
import { buildCompareRows, COMPARE_FAQS, COMPARE_PAGE } from "@/content/compare/data";
import { entitlementsFor, type Entitlements } from "@/lib/entitlements";

const free = entitlementsFor("free");
const pro = entitlementsFor("pro");
const rows = buildCompareRows();

function expectedCell(e: Entitlements, field: keyof Entitlements): string {
  const v = e[field];
  if (field === "maxReports") return v === null ? "Unlimited" : e.reportsPeriod === "month" ? `${v} a month` : `${v} ever`;
  if (field === "familyMembers") return (v as number) > 0 ? `Up to ${v}` : "—";
  return v ? "Yes" : "—";
}

describe("compare rows — derived from entitlements (source of truth)", () => {
  it("every gated row matches entitlementsFor('free'|'pro')", () => {
    for (const r of rows) {
      if (r.field === null) continue;
      expect(r.free, `free cell for ${r.label}`).toBe(expectedCell(free, r.field));
      expect(r.pro, `pro cell for ${r.label}`).toBe(expectedCell(pro, r.field));
    }
  });

  it("the reports row reflects the plan limits (1 a month vs Unlimited)", () => {
    const reports = rows.find((r) => r.field === "maxReports")!;
    expect(reports.free).toBe("1 a month");
    expect(reports.pro).toBe("Unlimited");
  });

  it("always-free rows keep data + safety free on both plans", () => {
    const alwaysFree = rows.filter((r) => r.field === null);
    expect(alwaysFree.length).toBeGreaterThanOrEqual(4);
    for (const r of alwaysFree) {
      expect(r.free === "Yes" || r.free === "Always").toBe(true);
      expect(r.pro === "Yes" || r.pro === "Always").toBe(true);
    }
    // The critical-alerts row is Always/Always (safety never gated).
    const critical = rows.find((r) => r.label === "Critical value alerts")!;
    expect(critical.free).toBe("Always");
    expect(critical.pro).toBe("Always");
  });
});

describe("compare rows — negative (no over-claiming)", () => {
  it("no gated feature is granted on free", () => {
    for (const r of rows) {
      if (r.field === null || r.field === "maxReports") continue;
      // A gated feature that free does not have must render '—' on the free column.
      if (!free[r.field]) expect(r.free).toBe("—");
    }
  });

  it("family profiles shows the real cap on pro, not free", () => {
    const family = rows.find((r) => r.field === "familyMembers")!;
    expect(family.free).toBe("—");
    expect(family.pro).toBe(`Up to ${pro.familyMembers}`);
  });
});

describe("compare page — SEO meta", () => {
  it("meta is 120–155 chars and carries the primary keyword", () => {
    expect(COMPARE_PAGE.metaDescription.length).toBeGreaterThanOrEqual(120);
    expect(COMPARE_PAGE.metaDescription.length).toBeLessThanOrEqual(155);
    for (const tok of COMPARE_PAGE.primaryKeyword.split(" ")) {
      expect(COMPARE_PAGE.h1.toLowerCase()).toContain(tok.toLowerCase());
      expect(COMPARE_PAGE.metaDescription.toLowerCase()).toContain(tok.toLowerCase());
    }
  });

  it("has ≥4 FAQ pairs", () => {
    expect(COMPARE_FAQS.length).toBeGreaterThanOrEqual(4);
    for (const f of COMPARE_FAQS) expect(f.q.trim().endsWith("?")).toBe(true);
  });
});
