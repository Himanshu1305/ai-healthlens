/**
 * tests/sessionB-entitlements.test.ts — Session B, Phase 1.
 *
 * The entitlements model is the single source of truth for the free/pro gating
 * line. Every gate in the app reads from here. Unknown plans must FAIL CLOSED to
 * free. Country detection is header-only (cf-ipcountry), never external.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  entitlementsFor,
  isPaid,
  canUploadReport,
} from "@/lib/entitlements";
import { countryFromRequest, currencyForCountry } from "@/lib/region";
import {
  REPORT_LIMITS,
  PRICE_MINOR,
  LIFETIME_SEAT_CAP,
  formatMinor,
  annualSavingsPercent,
} from "@/lib/pricing";

function reqWith(headers: Record<string, string>): Request {
  return new Request("https://example.com", { headers });
}

describe("sessionB entitlements — positive", () => {
  it("free has maxReports 1 a month (Jan 2027)", () => {
    expect(entitlementsFor("free").maxReports).toBe(1);
    expect(entitlementsFor("free").reportsPeriod).toBe("month");
  });

  it("pro has maxReports null (unlimited)", () => {
    expect(entitlementsFor("pro").maxReports).toBeNull();
  });

  it("pro, unlimited and admin all grant the assistant", () => {
    expect(entitlementsFor("pro").assistant).toBe(true);
    expect(entitlementsFor("unlimited").assistant).toBe(true);
    expect(entitlementsFor("admin").assistant).toBe(true);
  });

  it("canUploadReport('free', 0) is true and ('free', 1) is false", () => {
    expect(canUploadReport("free", 0)).toBe(true);
    expect(canUploadReport("free", 1)).toBe(false);
  });

  it("canUploadReport('pro', 500) is true", () => {
    expect(canUploadReport("pro", 500)).toBe(true);
  });

  it("currencyForCountry('IN') is INR, ('US') is USD", () => {
    expect(currencyForCountry("IN")).toBe("INR");
    expect(currencyForCountry("US")).toBe("USD");
  });

  it("paid plans grant all tools; family cap is 4 for paid", () => {
    for (const p of ["pro", "unlimited", "admin"] as const) {
      const e = entitlementsFor(p);
      expect(e.trendInsights).toBe(true);
      expect(e.comparisonQuestions).toBe(true);
      expect(e.doctorVisitPdf).toBe(true);
      expect(e.retestReminders).toBe(true);
      expect(e.familyMembers).toBe(4);
      expect(isPaid(p)).toBe(true);
    }
  });
});

describe("sessionB entitlements — negative (fail closed)", () => {
  it("canUploadReport('free', 2) is false — the limit is inclusive", () => {
    expect(canUploadReport("free", 2)).toBe(false);
  });

  it("an unknown plan string returns free entitlements (fail closed)", () => {
    const e = entitlementsFor("superadmin");
    expect(e).toEqual(entitlementsFor("free"));
    expect(e.maxReports).toBe(1);
    expect(e.assistant).toBe(false);
    expect(isPaid("superadmin")).toBe(false);
    expect(canUploadReport("superadmin", 1)).toBe(false);
  });

  it("free has zero family members", () => {
    expect(entitlementsFor("free").familyMembers).toBe(0);
  });

  it("currencyForCountry(null) returns USD and never throws", () => {
    expect(currencyForCountry(null)).toBe("USD");
  });

  it("free grants none of the gated tools except the doctor PDF (Jan 2027)", () => {
    const e = entitlementsFor("free");
    expect(e.trendInsights).toBe(false);
    expect(e.comparisonQuestions).toBe(false);
    expect(e.doctorVisitPdf).toBe(true);
    expect(e.assistant).toBe(false);
    expect(e.retestReminders).toBe(false);
    expect(isPaid("free")).toBe(false);
  });
});

describe("sessionB entitlements — edge", () => {
  it("canUploadReport('free', 0) is true", () => {
    expect(canUploadReport("free", 0)).toBe(true);
  });

  it("cf-ipcountry absent returns null and does not throw", () => {
    expect(countryFromRequest(reqWith({}))).toBeNull();
  });

  it("cf-ipcountry 'XX' and 'T1' are treated as unknown (null)", () => {
    expect(countryFromRequest(reqWith({ "cf-ipcountry": "XX" }))).toBeNull();
    expect(countryFromRequest(reqWith({ "cf-ipcountry": "T1" }))).toBeNull();
  });

  it("cf-ipcountry is uppercased and IN → INR, US → USD end to end", () => {
    const inC = countryFromRequest(reqWith({ "cf-ipcountry": "in" }));
    expect(inC).toBe("IN");
    expect(currencyForCountry(inC)).toBe("INR");
    const usC = countryFromRequest(reqWith({ "cf-ipcountry": "US" }));
    expect(currencyForCountry(usC)).toBe("USD");
  });

  it("null/undefined plan resolves to free entitlements", () => {
    expect(entitlementsFor(null).maxReports).toBe(1);
    expect(entitlementsFor(undefined).maxReports).toBe(1);
  });
});

describe("sessionB pricing constants", () => {
  it("REPORT_LIMITS is derived from entitlements", () => {
    expect(REPORT_LIMITS.free).toBe(1);
    expect(REPORT_LIMITS.pro).toBeNull();
    expect(REPORT_LIMITS.unlimited).toBeNull();
    expect(REPORT_LIMITS.admin).toBeNull();
  });

  it("prices are canonical in minor units and format correctly", () => {
    expect(PRICE_MINOR.INR.monthly).toBe(29_900);
    expect(PRICE_MINOR.INR.annual).toBe(249_900);
    expect(PRICE_MINOR.INR.lifetime).toBe(499_900);
    expect(PRICE_MINOR.USD.monthly).toBe(799);
    expect(PRICE_MINOR.USD.annual).toBe(5_900);
    expect(PRICE_MINOR.USD.lifetime).toBe(9_900);
    expect(formatMinor("INR", 29_900)).toBe("₹299");
    expect(formatMinor("INR", 249_900)).toBe("₹2,499");
    expect(formatMinor("INR", 499_900)).toBe("₹4,999");
    expect(formatMinor("USD", 799)).toBe("$7.99");
    expect(formatMinor("USD", 5_900)).toBe("$59");
    expect(formatMinor("USD", 9_900)).toBe("$99");
  });

  it("annual savings is an honest positive percentage", () => {
    expect(annualSavingsPercent("INR")).toBeGreaterThan(0);
    expect(annualSavingsPercent("INR")).toBeLessThan(100);
    // ₹299×12 = ₹3,588 vs ₹2,499 → ~30%.
    expect(annualSavingsPercent("INR")).toBe(30);
  });

  it("the lifetime seat cap is a real 100", () => {
    expect(LIFETIME_SEAT_CAP).toBe(100);
  });

  it("the lifetime_seats migration enforces claimed <= cap and idempotent seed", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/0012_lifetime_seats.sql"),
      "utf8",
    );
    expect(sql).toMatch(/check\s*\(\s*claimed\s*<=\s*cap\s*\)/i);
    expect(sql).toMatch(/on conflict \(id\) do nothing/i);
    expect(sql).toMatch(/for select using \(true\)/i);
  });
});
