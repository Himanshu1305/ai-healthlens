/**
 * tests/sessionA-existing-users.test.ts — Session A, Phase 2B.
 *
 * Payments are new; users are not. The downgrade sweep must protect manual grants
 * (the founder's `unlimited`, any `admin`, and any `pro` set by hand with no
 * subscription) and must never treat a NULL plan as paid. Getting this wrong is
 * the easiest way to lock the founder out.
 */
import { describe, it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { planDowngradeSweep, type SweepRow } from "@/lib/plans/downgrade";
import { entitlementsFor } from "@/lib/entitlements";

const PAST = "2026-08-01T00:00:00+05:30"; // before "now" in these tests
const FUTURE = "2027-01-01T00:00:00+05:30";
const NOW = new Date("2026-08-27T00:00:00+05:30");

function row(o: Partial<SweepRow> & { id: string }): SweepRow {
  return {
    plan: null,
    subscriptionId: null,
    subscriptionStatus: null,
    currentPeriodEnd: null,
    ...o,
  };
}

describe("phase2B downgrade sweep — positive", () => {
  it("the founder's unlimited plan survives a downgrade sweep", () => {
    const r = planDowngradeSweep([row({ id: "founder", plan: "unlimited" })], NOW);
    expect(r.downgrade).toHaveLength(0);
    expect(r.decisions[0].action).toBe("skip_manual_grant");
  });

  it("a free user with no subscription is untouched by the sweep", () => {
    const r = planDowngradeSweep([row({ id: "free", plan: "free" })], NOW);
    expect(r.downgrade).toHaveLength(0);
    expect(r.decisions[0].action).toBe("skip_free");
  });

  it("a cancelled subscription whose paid period has ended IS downgraded", () => {
    const r = planDowngradeSweep(
      [row({ id: "lapsed", plan: "pro", subscriptionId: "sub_1", subscriptionStatus: "cancelled", currentPeriodEnd: PAST })],
      NOW,
    );
    expect(r.downgrade).toEqual(["lapsed"]);
  });
});

describe("phase2B downgrade sweep — negative", () => {
  it("does NOT downgrade a plan that has no subscription_id (manual grants protected)", () => {
    const rows = [
      row({ id: "u", plan: "unlimited" }),
      row({ id: "a", plan: "admin" }),
      row({ id: "p", plan: "pro" }), // manual pro, no subscription
    ];
    const r = planDowngradeSweep(rows, NOW);
    expect(r.downgrade).toHaveLength(0);
  });

  it("a NULL plan is not treated as paid (never downgraded, never upgraded)", () => {
    const r = planDowngradeSweep([row({ id: "n", plan: null })], NOW);
    expect(r.downgrade).toHaveLength(0);
    expect(r.decisions[0].action).toBe("skip_free");
    // And entitlements fail closed to free for a NULL plan.
    expect(entitlementsFor(null).maxReports).toBe(1);
    expect(entitlementsFor(null).assistant).toBe(false);
  });

  it("an active subscription is not downgraded, nor is a cancelled one still in its period", () => {
    const rows = [
      row({ id: "active", plan: "pro", subscriptionId: "sub_a", subscriptionStatus: "active", currentPeriodEnd: FUTURE }),
      row({ id: "graced", plan: "pro", subscriptionId: "sub_b", subscriptionStatus: "cancelled", currentPeriodEnd: FUTURE }),
    ];
    const r = planDowngradeSweep(rows, NOW);
    expect(r.downgrade).toHaveLength(0);
    expect(r.decisions.find((d) => d.id === "active")!.action).toBe("skip_active");
    expect(r.decisions.find((d) => d.id === "graced")!.action).toBe("skip_not_due");
  });
});

describe("phase2B downgrade sweep — edge", () => {
  it("a pro plan with a null subscription_id is left alone and flagged for review", () => {
    // Documented behaviour: treat as a manual grant, leave alone, log for review.
    const r = planDowngradeSweep([row({ id: "manualpro", plan: "pro" })], NOW);
    expect(r.downgrade).toHaveLength(0);
    expect(r.review).toEqual(["manualpro"]);
    expect(r.decisions[0].action).toBe("review_manual_pro");
  });

  it("the sweep is idempotent (a second pass over the same rows is stable)", () => {
    const rows = [
      row({ id: "lapsed", plan: "pro", subscriptionId: "s", subscriptionStatus: "cancelled", currentPeriodEnd: PAST }),
      row({ id: "founder", plan: "unlimited" }),
    ];
    const a = planDowngradeSweep(rows, NOW);
    const b = planDowngradeSweep(rows, NOW);
    expect(a.downgrade).toEqual(b.downgrade);
    expect(a.decisions).toEqual(b.decisions);
  });
});

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

describe.runIf(hasDb)("phase2B downgrade sweep — live (real profiles are safe)", () => {
  it("no current profile would be downgraded (the founder's unlimited is protected)", async () => {
    const sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await sb
      .from("profiles")
      .select("id, plan, subscription_id, subscription_status, subscription_current_period_end");
    expect(error).toBeNull();
    const rows: SweepRow[] = (data ?? []).map((r) => ({
      id: r.id as string,
      plan: r.plan as string | null,
      subscriptionId: r.subscription_id as string | null,
      subscriptionStatus: r.subscription_status as string | null,
      currentPeriodEnd: r.subscription_current_period_end as string | null,
    }));
    const result = planDowngradeSweep(rows);
    // Nobody currently has a lapsed paid subscription; the founder is unlimited.
    expect(result.downgrade).toHaveLength(0);
  });
});
