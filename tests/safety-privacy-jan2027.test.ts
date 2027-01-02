import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { criticalLimitFor, unitGroup, CRITICAL_LIMITS } from "@/lib/pipeline/critical-limits";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import { uploadConsentOk, parseGuestConsent } from "@/lib/consent/upload-gate";
import { removeReportFiles, removeAccountFiles, removePaths } from "@/lib/storage/intake-files";
import { entitlementsFor, reportCountSince, effectiveEntitlementsFor } from "@/lib/entitlements";

vi.mock("@/lib/consent/write", () => ({
  hasCompletedOnboardingConsent: async (_s: unknown, id: string) => id === "consented",
}));

describe("danger limits ('get help now')", () => {
  it("recognises the units real reports use", () => {
    expect(unitGroup("mmol/L")).toBe("mmol_l");
    expect(unitGroup("mEq/L")).toBe("mmol_l");
    expect(unitGroup("gm/dL")).toBe("g_dl");
    expect(unitGroup("X 10³/μL")).toBe("k_per_ul");
    expect(unitGroup("10^9/l")).toBe("k_per_ul");
    expect(unitGroup("/cumm")).toBe("per_ul");
    expect(unitGroup("Lakhs/cumm")).toBe("lakh_per_ul");
    expect(unitGroup("furlongs")).toBeNull();
  });
  it("applies only in a matching unit", () => {
    expect(criticalLimitFor("potassium", "mmol/L")).toEqual({ low: 2.8, high: 6.2 });
    expect(criticalLimitFor("platelet_count", "cells/cumm")).toEqual({ low: 40000, high: 1000000 });
    expect(criticalLimitFor("hemoglobin", "g/L")).toBeNull(); // unknown unit → never compared
    expect(criticalLimitFor("tsh", "mIU/L")).toBeNull();
  });
  it("turns a dangerous value critical but never changes normal/high/low", () => {
    const k = criticalLimitFor("potassium", "mmol/L")!;
    expect(flagFromBounds(6.8, 3.5, 5.1, k.low!, k.high!)).toBe("critical_high");
    expect(flagFromBounds(5.6, 3.5, 5.1, k.low!, k.high!)).toBe("high");
    expect(flagFromBounds(4.2, 3.5, 5.1, k.low!, k.high!)).toBe("normal");
  });
  it("every limit cites a source", () => {
    for (const l of CRITICAL_LIMITS) expect(l.source.length, l.canonicalName).toBeGreaterThan(10);
  });
  it("ships OFF until a doctor approves", () => {
    const sql = readFileSync("supabase/migrations/0044_intake_sweep_critical_limits.sql", "utf8");
    expect(sql).toMatch(/\('critical_limits', false/);
    expect(readFileSync("supabase/functions/_shared/pipeline.ts", "utf8")).toMatch(/flagOn\(supabase, "critical_limits", false\)/);
  });
});

describe("consent is checked on the server", () => {
  it("an account needs its recorded consent", async () => {
    expect(await uploadConsentOk({} as never, "consented", false)).toBe(true);
    expect(await uploadConsentOk({} as never, "not-consented", true)).toBe(false);
  });
  it("a guest needs the explicit tick", async () => {
    expect(await uploadConsentOk({} as never, null, parseGuestConsent("true"))).toBe(true);
    expect(await uploadConsentOk({} as never, null, parseGuestConsent(null))).toBe(false);
    expect(await uploadConsentOk({} as never, null, parseGuestConsent("yes"))).toBe(false);
  });
  it("both upload routes call the gate", () => {
    for (const f of ["app/api/reports/route.ts", "app/api/reports/manual/route.ts"]) {
      expect(readFileSync(f, "utf8"), f).toMatch(/uploadConsentOk\(/);
    }
  });
});

function fakeStorage(tree: Record<string, Array<{ name: string; id?: string | null }>>) {
  const removed: string[] = [];
  return {
    removed,
    storage: {
      from: () => ({
        list: async (folder: string) => ({ data: tree[folder] ?? [], error: null }),
        remove: async (paths: string[]) => {
          removed.push(...paths);
          return { data: paths.map((name) => ({ name })), error: null };
        },
      }),
    },
  };
}

describe("uploaded files are removed", () => {
  it("a report's files", async () => {
    const s = fakeStorage({ "u1/r1": [{ name: "page-01.jpg", id: "a" }, { name: "page-02.jpg", id: "b" }] });
    expect(await removeReportFiles(s as never, "u1", "r1")).toBe(2);
    expect(s.removed).toEqual(["u1/r1/page-01.jpg", "u1/r1/page-02.jpg"]);
  });
  it("a guest report's files live under anon/", async () => {
    const s = fakeStorage({ "anon/r9": [{ name: "scan.pdf", id: "a" }] });
    await removeReportFiles(s as never, null, "r9");
    expect(s.removed).toEqual(["anon/r9/scan.pdf"]);
  });
  it("every report folder of an account", async () => {
    const s = fakeStorage({
      u2: [{ name: "r1", id: null }, { name: "r2", id: null }],
      "u2/r1": [{ name: "a.jpg", id: "x" }],
      "u2/r2": [{ name: "b.pdf", id: "y" }],
    });
    expect(await removeAccountFiles(s as never, "u2")).toBe(2);
    expect(s.removed.sort()).toEqual(["u2/r1/a.jpg", "u2/r2/b.pdf"]);
  });
  it("the sweep removes in batches", async () => {
    const s = fakeStorage({});
    const paths = Array.from({ length: 250 }, (_, i) => `anon/r/${i}.jpg`);
    expect(await removePaths(s as never, paths)).toBe(250);
  });
  it("report and account deletion, and a failed report, remove files", () => {
    expect(readFileSync("lib/settings/reports.ts", "utf8")).toMatch(/removeReportFiles\(/);
    expect(readFileSync("lib/settings/account.ts", "utf8")).toMatch(/removeAccountFiles\(/);
    expect(readFileSync("supabase/functions/_shared/pipeline.ts", "utf8")).toMatch(/removeReportFiles\(supabase/);
  });
});

describe("free plan after the beta (Jan 2027)", () => {
  const FEB = new Date("2027-02-14T10:00:00Z");
  it("1 report a calendar month plus the doctor PDF", () => {
    const e = effectiveEntitlementsFor("free", FEB);
    expect(e.maxReports).toBe(1);
    expect(e.doctorVisitPdf).toBe(true);
    expect(e.assistant).toBe(false);
  });
  it("counts from the 1st of the month; paid plans count nothing", () => {
    expect(reportCountSince("free", FEB)).toBe("2027-02-01T00:00:00.000Z");
    expect(reportCountSince("pro", FEB)).toBeNull();
    expect(entitlementsFor("pro").maxReports).toBeNull();
  });
});
