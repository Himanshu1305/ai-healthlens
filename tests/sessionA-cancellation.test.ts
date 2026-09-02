/**
 * tests/sessionA-cancellation.test.ts — Session A, Phase 8.
 *
 * Cancelling is at cycle end: access persists until the paid period ends, then a
 * scheduled sweep downgrades to free. Data is NEVER deleted. A free user sees no
 * cancel action; a lifetime buyer has nothing to cancel.
 */
import { describe, it, expect, vi, afterAll } from "vitest";
import {
  cancellationSurface,
  handleCancel,
  type ProfileBilling,
} from "@/lib/payments/cancellation";
import { planDowngradeSweep } from "@/lib/plans/downgrade";
import { planIdFor, FOUNDING_PLAN_IDS, STANDARD_PLAN_IDS } from "@/lib/payments/plans";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";

const FUTURE = "2027-01-01T00:00:00+05:30";
const PAST = "2026-08-01T00:00:00+05:30";
const NOW = new Date("2026-08-27T00:00:00+05:30");

function profile(o: Partial<ProfileBilling> = {}): ProfileBilling {
  return { plan: "pro", subscriptionId: "sub_1", subscriptionStatus: "active", currentPeriodEnd: FUTURE, ...o };
}

describe("phase8 cancellation surface — positive", () => {
  it("an active pro subscription can be cancelled and shows a renewal date", () => {
    const s = cancellationSurface(profile());
    expect(s.canCancel).toBe(true);
    expect(s.renewalDate).toBe(FUTURE);
    expect(s.plan).toBe("pro");
  });

  it("cancelling sets the status and returns the date access ends", async () => {
    const rzp = { cancelSubscription: vi.fn(async () => ({})) };
    const setStatus = vi.fn(async () => {});
    const res = await handleCancel("u1", profile(), { rzp, setStatus });
    expect(res.status).toBe(200);
    expect(res.json.endsOn).toBe(FUTURE);
    expect(rzp.cancelSubscription).toHaveBeenCalledWith("sub_1", { cancelAtCycleEnd: true });
    expect(setStatus).toHaveBeenCalledWith("cancelled");
  });
});

describe("phase8 cancellation — negative", () => {
  it("a free user sees no cancel action", () => {
    expect(cancellationSurface(profile({ plan: "free", subscriptionId: null, subscriptionStatus: null })).canCancel).toBe(false);
  });

  it("a cancelled user is not downgraded early (only after the period ends)", () => {
    const rows = [
      { id: "graced", plan: "pro", subscriptionId: "s", subscriptionStatus: "cancelled", currentPeriodEnd: FUTURE },
    ];
    expect(planDowngradeSweep(rows, NOW).downgrade).toHaveLength(0); // period not over yet
    const past = [{ ...rows[0], currentPeriodEnd: PAST }];
    expect(planDowngradeSweep(past, NOW).downgrade).toEqual(["graced"]); // over → downgrade
  });

  it("handleCancel rejects when there is no active subscription", async () => {
    const rzp = { cancelSubscription: vi.fn(async () => ({})) };
    const setStatus = vi.fn(async () => {});
    const res = await handleCancel("u1", profile({ plan: "free", subscriptionId: null }), { rzp, setStatus });
    expect(res.status).toBe(400);
    expect(rzp.cancelSubscription).not.toHaveBeenCalled();
  });
});

describe("phase8 cancellation — edge", () => {
  it("cancelling a lifetime purchase is not offered (nothing to cancel)", async () => {
    const s = cancellationSurface(profile({ plan: "unlimited", subscriptionId: null, subscriptionStatus: null }));
    expect(s.isLifetime).toBe(true);
    expect(s.canCancel).toBe(false);
    const res = await handleCancel("u1", profile({ plan: "unlimited", subscriptionId: null }), {
      rzp: { cancelSubscription: vi.fn(async () => ({})) },
      setStatus: vi.fn(async () => {}),
    });
    expect(res.status).toBe(400);
    expect(res.json.reason).toBe("lifetime");
  });

  it("cancelling on the last day of a period still keeps access to the end", () => {
    // Period ends today at 23:59 IST; the sweep (run at 00:00 today) does not
    // downgrade because the end instant has not passed.
    const endOfToday = "2026-08-27T23:59:59+05:30";
    const rows = [{ id: "u", plan: "pro", subscriptionId: "s", subscriptionStatus: "cancelled", currentPeriodEnd: endOfToday }];
    expect(planDowngradeSweep(rows, NOW).downgrade).toHaveLength(0);
  });

  it("a user who cancels and resubscribes after 30 Sep gets standard pricing", () => {
    const afterCutoff = new Date("2026-10-05T12:00:00+05:30");
    // The founding plan is NOT reused after the window — resubscribe picks standard.
    // IDs come from plans.ts (C7), so this never drifts from the live values.
    expect(planIdFor("INR", "monthly", afterCutoff)).toBe(STANDARD_PLAN_IDS.INR.monthly);
    expect(planIdFor("INR", "monthly", afterCutoff)).not.toBe(FOUNDING_PLAN_IDS.INR.monthly);
  });
});

// ── Live: cancelling deletes no data ────────────────────────────────────────
const hasDb = hasFixtureDb();
const seeded: SeededUser[] = [];
afterAll(async () => {
  if (hasDb) await cleanupUsers(serviceClient(), seeded);
});

describe.runIf(hasDb)("phase8 cancellation — live (no data deleted)", () => {
  it("setting subscription_status=cancelled leaves reports and family members intact", async () => {
    const admin = serviceClient();
    const user = await seedUser(admin, { plan: "pro", reports: 2, familyMembers: 2 });
    seeded.push(user);
    // Give it a subscription so it looks like a real pro subscriber.
    await admin
      .from("profiles")
      .update({ subscription_id: "sub_live_cancel", subscription_status: "active", subscription_current_period_end: FUTURE })
      .eq("id", user.id);

    // Cancel = a status update only (what handleCancel's setStatus does).
    await admin.from("profiles").update({ subscription_status: "cancelled" }).eq("id", user.id);

    const { count: reports } = await admin
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id);
    const { count: family } = await admin
      .from("family_members")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id);

    expect(reports).toBe(2); // reports untouched by cancellation
    expect(family).toBe(2); // family untouched
    // And the sweep does not downgrade while inside the paid period.
    const sweep = planDowngradeSweep(
      [{ id: user.id, plan: "pro", subscriptionId: "sub_live_cancel", subscriptionStatus: "cancelled", currentPeriodEnd: FUTURE }],
      NOW,
    );
    expect(sweep.downgrade).toHaveLength(0);
  });
});
