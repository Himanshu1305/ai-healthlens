/**
 * tests/sessionB-grandfather.test.ts — Session B, Phase 1B.
 *
 * Changing the free limit (1 → 2) and introducing gating must NOT hide or delete
 * reports that already exist. The limit governs NEW uploads only. A NULL plan
 * resolves to free entitlements and never crashes; the backfill is idempotent
 * and dry-run by default.
 */
import { describe, it, expect, afterAll } from "vitest";
import { entitlementsFor, canUploadReport } from "@/lib/entitlements";
import { planNullPlanBackfill } from "@/lib/plans/backfill-null";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";

describe("phase1B grandfathering — pure", () => {
  it("a NULL plan resolves to free entitlements (not a crash)", () => {
    expect(entitlementsFor(null).maxReports).toBe(2);
    expect(entitlementsFor(undefined).assistant).toBe(false);
  });

  it("a free user over the limit cannot upload more, but the limit is upload-only", () => {
    // 5 existing reports → cannot upload a 6th.
    expect(canUploadReport("free", 5)).toBe(false);
    // Exactly 2 → at the limit.
    expect(canUploadReport("free", 2)).toBe(false);
    // A user with 0 reports (even NULL plan → free) can upload.
    expect(canUploadReport(null, 0)).toBe(true);
  });

  it("the backfill targets only NULL plans and is idempotent", () => {
    const first = planNullPlanBackfill([
      { id: "a", plan: null },
      { id: "b", plan: "free" },
      { id: "c", plan: undefined },
      { id: "d", plan: "pro" },
    ]);
    expect(first.toUpdate.sort()).toEqual(["a", "c"]);
    expect(first.unchanged).toBe(2);
    // After the backfill, those rows are 'free' — a second run finds nothing.
    const second = planNullPlanBackfill([
      { id: "a", plan: "free" },
      { id: "b", plan: "free" },
      { id: "c", plan: "free" },
      { id: "d", plan: "pro" },
    ]);
    expect(second.toUpdate).toEqual([]);
    expect(second.unchanged).toBe(4);
  });

  it("the backfill never modifies a non-NULL plan", () => {
    const plan = planNullPlanBackfill([
      { id: "x", plan: "pro" },
      { id: "y", plan: "unlimited" },
      { id: "z", plan: "admin" },
    ]);
    expect(plan.toUpdate).toEqual([]);
  });
});

const seeded: SeededUser[] = [];
describe.runIf(hasFixtureDb())("phase1B grandfathering — live DB", () => {
  const admin = hasFixtureDb() ? serviceClient() : (null as never);
  afterAll(async () => {
    if (admin) await cleanupUsers(admin, seeded);
  });

  it("a free user with 5 existing reports can still view all 5 (grandfathered)", async () => {
    const user = await seedUser(admin, { plan: "free", reports: 5 });
    seeded.push(user);
    // The reports listing is NOT filtered by the plan limit — all rows are visible.
    const { data, count } = await admin
      .from("reports")
      .select("id", { count: "exact" })
      .eq("owner_id", user.id);
    expect(count).toBe(5);
    expect(data?.length).toBe(5);
    // ...but they cannot upload a 6th.
    expect(canUploadReport("free", count!)).toBe(false);
  }, 60_000);

  it("a user with exactly 2 reports is at the limit but retains full access", async () => {
    const user = await seedUser(admin, { plan: "free", reports: 2 });
    seeded.push(user);
    const { count } = await admin
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id);
    expect(count).toBe(2);
    expect(canUploadReport("free", count!)).toBe(false); // at limit
  }, 60_000);
});
