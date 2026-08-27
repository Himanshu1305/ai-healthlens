/**
 * tests/batch2-phase1.test.ts — Batch 2, Phase 1: founder admin unlimited access.
 *
 * The `unlimited` (and internal `admin`) plan must BYPASS the monthly
 * report-count limit so the founder account can upload freely for testing. The
 * bypass condition lives in lib/pricing.ts; the plan CHECK constraint (widened
 * by scripts/allow-admin-plan.sql) must accept 'unlimited'/'admin' and reject
 * anything else. Live-DB assertions self-gate on credentials (describe.runIf).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  REPORT_LIMITS,
  planBypassesReportLimit,
  isWithinReportLimit,
} from "@/lib/pricing";

const FOUNDER_ID = "9780446f-dc46-4345-886e-e0f11cf42eef";
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

function admin(): SupabaseClient {
  return createSbClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

const SQL = readFileSync(
  join(process.cwd(), "scripts/allow-admin-plan.sql"),
  "utf8",
);

describe("batch2 phase1: report-limit bypass logic (pure)", () => {
  // --- Positive ---
  it("plan 'unlimited' bypasses the report count limit", () => {
    expect(planBypassesReportLimit("unlimited")).toBe(true);
    expect(REPORT_LIMITS.unlimited).toBeNull();
    // Even after many reports this month, an unlimited user may submit another.
    expect(isWithinReportLimit("unlimited", 9999)).toBe(true);
  });

  it("plan 'admin' also bypasses the report count limit", () => {
    expect(planBypassesReportLimit("admin")).toBe(true);
    expect(isWithinReportLimit("admin", 9999)).toBe(true);
  });

  it("'unlimited' and 'admin' are valid plan values in the constraint SQL", () => {
    // The widened CHECK explicitly lists both.
    expect(SQL).toMatch(/plan in \([^)]*'unlimited'[^)]*\)/);
    expect(SQL).toMatch(/plan in \([^)]*'admin'[^)]*\)/);
  });

  // --- Negative ---
  // Session B changed the commercial model: the free tier is now 2 reports EVER
  // (was 1/month) and pro is UNLIMITED reports (was 10/month) — "report 3 and
  // beyond" is what Pro unlocks. Limits are derived from lib/entitlements.ts.
  it("plan 'free' is still subject to the report count limit (now 2)", () => {
    expect(planBypassesReportLimit("free")).toBe(false);
    expect(REPORT_LIMITS.free).toBe(2);
    // The 1st and 2nd reports are allowed; a 3rd is not.
    expect(isWithinReportLimit("free", 0)).toBe(true);
    expect(isWithinReportLimit("free", 1)).toBe(true);
    expect(isWithinReportLimit("free", 2)).toBe(false);
  });

  it("plan 'pro' now bypasses the report count limit (unlimited reports)", () => {
    expect(planBypassesReportLimit("pro")).toBe(true);
    expect(REPORT_LIMITS.pro).toBeNull();
    expect(isWithinReportLimit("pro", 9)).toBe(true);
    expect(isWithinReportLimit("pro", 10)).toBe(true);
  });

  it("an invalid plan value 'superadmin' is rejected by the constraint and never bypasses", () => {
    // The constraint SQL does NOT permit 'superadmin'.
    expect(SQL).not.toMatch(/'superadmin'/);
    // Session B: an unknown plan FAILS CLOSED to *free* entitlements — it never
    // bypasses the limit, and it is held to the free cap (2 reports ever), never
    // more. So it may store its first free reports but not exceed the free cap.
    expect(planBypassesReportLimit("superadmin")).toBe(false);
    expect(isWithinReportLimit("superadmin", 0)).toBe(true); // free's first report
    expect(isWithinReportLimit("superadmin", 2)).toBe(false); // held to the free cap
  });

  // --- Edge ---
  it("the allow-admin-plan.sql script is idempotent (drop-if-exists then add)", () => {
    expect(SQL).toMatch(/drop constraint if exists profiles_plan_check/i);
    expect(SQL).toMatch(/add constraint\s+profiles_plan_check/i);
  });

  it("a null/undefined plan is treated as 'free' (fails closed, not a crash)", () => {
    expect(planBypassesReportLimit(null)).toBe(false);
    expect(planBypassesReportLimit(undefined)).toBe(false);
    expect(isWithinReportLimit(undefined, 0)).toBe(true); // free's first report
    expect(isWithinReportLimit(undefined, 1)).toBe(true); // free's second report
    expect(isWithinReportLimit(undefined, 2)).toBe(false); // at the free limit
  });
});

describe.runIf(hasDb)("batch2 phase1: founder plan + constraint (live DB)", () => {
  // --- Positive: the founder profile row exists with plan 'unlimited'. ---
  it("the founder profile row exists with plan 'unlimited'", async () => {
    const sb = admin();
    const { data, error } = await sb
      .from("profiles")
      .select("id, plan")
      .eq("id", FOUNDER_ID)
      .single();
    expect(error).toBeNull();
    expect(data?.plan).toBe("unlimited");
  });

  // --- Positive: 'admin' is accepted by the widened constraint (round-trip). ---
  it("the widened constraint accepts 'admin' and 'unlimited' plan values", async () => {
    const sb = admin();
    // Round-trip the founder row through both valid values, then restore.
    for (const plan of ["admin", "unlimited"] as const) {
      const { error } = await sb
        .from("profiles")
        .update({ plan })
        .eq("id", FOUNDER_ID);
      expect(error).toBeNull();
    }
    // Restore to 'unlimited' (the founder's real plan).
    await sb.from("profiles").update({ plan: "unlimited" }).eq("id", FOUNDER_ID);
    const { data } = await sb
      .from("profiles")
      .select("plan")
      .eq("id", FOUNDER_ID)
      .single();
    expect(data?.plan).toBe("unlimited");
  });

  // --- Negative: an invalid plan value is rejected by the CHECK constraint. ---
  it("an invalid plan value like 'superadmin' is rejected by the constraint", async () => {
    const sb = admin();
    const { error } = await sb
      .from("profiles")
      .update({ plan: "superadmin" })
      .eq("id", FOUNDER_ID);
    expect(error).not.toBeNull(); // profiles_plan_check violation
    // The founder row is unchanged (still 'unlimited').
    const { data } = await sb
      .from("profiles")
      .select("plan")
      .eq("id", FOUNDER_ID)
      .single();
    expect(data?.plan).toBe("unlimited");
  });

  // --- Edge: setting 'unlimited' when already 'unlimited' is a no-op, no error. ---
  it("updating the plan to 'unlimited' when already 'unlimited' does not error", async () => {
    const sb = admin();
    const { error } = await sb
      .from("profiles")
      .update({ plan: "unlimited" })
      .eq("id", FOUNDER_ID);
    expect(error).toBeNull();
  });

  // --- Edge: updating a non-existent profile changes 0 rows (not a crash). ---
  it("updating a non-existent profile row returns 0 rows changed, not an error", async () => {
    const sb = admin();
    const missingId = "00000000-0000-0000-0000-000000000000";
    const { data, error } = await sb
      .from("profiles")
      .update({ plan: "unlimited" })
      .eq("id", missingId)
      .select("id");
    expect(error).toBeNull();
    expect(data ?? []).toHaveLength(0);
  });
});
