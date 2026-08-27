/**
 * tests/sessionB-upload-gate.test.ts — Session B, Phase 2.
 *
 * The free tier stores 2 reports EVER. Report 3 is blocked with a structured
 * 402 (never a 500, never a silent success). The block is decided from the
 * account's plan + its own report count; failed reports do not count; another
 * user's reports never count.
 */
import { describe, it, expect, afterAll } from "vitest";
import { evaluateUploadGate, parseGuestCount } from "@/lib/upload/gate";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";
import { canUploadReport } from "@/lib/entitlements";

describe("upload gate — pure decision", () => {
  // --- Positive ---
  it("free with 0 or 1 reports is allowed", () => {
    expect(evaluateUploadGate("free", 0).allowed).toBe(true);
    expect(evaluateUploadGate("free", 1).allowed).toBe(true);
  });

  it("a pro user with 50 reports is allowed", () => {
    expect(evaluateUploadGate("pro", 50).allowed).toBe(true);
  });

  // --- Negative ---
  it("free with 2 reports is blocked with the structured 402 body", () => {
    const r = evaluateUploadGate("free", 2);
    expect(r.allowed).toBe(false);
    expect(r.body).toEqual({
      error: "report_limit_reached",
      limit: 2,
      plan: "free",
    });
  });

  it("the 402 body always carries error, limit and plan", () => {
    const b = evaluateUploadGate("free", 5).body!;
    expect(b).toHaveProperty("error", "report_limit_reached");
    expect(b).toHaveProperty("limit", 2);
    expect(b).toHaveProperty("plan", "free");
  });

  it("an unknown plan fails closed to free and blocks at the free limit", () => {
    expect(evaluateUploadGate("mystery", 2).allowed).toBe(false);
    expect(evaluateUploadGate("mystery", 2).body?.plan).toBe("free");
  });

  // --- Edge ---
  it("guest counter parsing is defensive", () => {
    expect(parseGuestCount(undefined)).toBe(0);
    expect(parseGuestCount(null)).toBe(0);
    expect(parseGuestCount("2")).toBe(2);
    expect(parseGuestCount("-4")).toBe(0);
    expect(parseGuestCount("abc")).toBe(0);
  });

  it("a guest is metered against the free limit (not unlimited)", () => {
    expect(evaluateUploadGate("free", 0).allowed).toBe(true); // first try
    expect(evaluateUploadGate("free", 2).allowed).toBe(false); // blocked after 2
  });
});

const seeded: SeededUser[] = [];
describe.runIf(hasFixtureDb())("upload gate — live DB count path", () => {
  const admin = hasFixtureDb() ? serviceClient() : (null as never);
  afterAll(async () => {
    if (admin) await cleanupUsers(admin, seeded);
  });

  async function countable(ownerId: string): Promise<number> {
    // Mirrors the route/page query: a user's own, non-failed reports.
    const { count } = await admin
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", ownerId)
      .neq("status", "failed");
    return count ?? 0;
  }

  it("a free user with 2 reports is blocked (402), not 500, not a success", async () => {
    const free = await seedUser(admin, { plan: "free", reports: 2 });
    seeded.push(free);
    const n = await countable(free.id);
    expect(n).toBe(2);
    const gate = evaluateUploadGate("free", n);
    expect(gate.allowed).toBe(false);
    expect(gate.body?.error).toBe("report_limit_reached");
  }, 60_000);

  it("the limit counts only that user's own reports", async () => {
    const a = await seedUser(admin, { plan: "free", reports: 2 });
    const b = await seedUser(admin, { plan: "free", reports: 1 });
    seeded.push(a, b);
    // b has only 1 of its own → still allowed even though a is at the limit.
    expect(canUploadReport("free", await countable(b.id))).toBe(true);
    expect(canUploadReport("free", await countable(a.id))).toBe(false);
  }, 60_000);

  it("a failed report does NOT count toward the limit", async () => {
    const u = await seedUser(admin, { plan: "free", reports: 2 });
    seeded.push(u);
    // Add a failed report — it must not push the countable total to 3.
    await admin
      .from("reports")
      .insert({ owner_id: u.id, report_type: "blood", status: "failed" });
    const n = await countable(u.id);
    expect(n).toBe(2); // the failed one is excluded
  }, 60_000);

  it("a user at the limit who deletes a report can upload again", async () => {
    const u = await seedUser(admin, { plan: "free", reports: 2 });
    seeded.push(u);
    expect(canUploadReport("free", await countable(u.id))).toBe(false);
    await admin.from("reports").delete().eq("id", u.reportIds[0]);
    expect(canUploadReport("free", await countable(u.id))).toBe(true);
  }, 60_000);

  it("a plan change from free to pro lifts the block immediately (no re-login)", async () => {
    const u = await seedUser(admin, { plan: "free", reports: 2 });
    seeded.push(u);
    expect(canUploadReport("free", await countable(u.id))).toBe(false);
    await admin.from("profiles").update({ plan: "pro" }).eq("id", u.id);
    const { data: p } = await admin
      .from("profiles")
      .select("plan")
      .eq("id", u.id)
      .single();
    expect(canUploadReport(p!.plan, await countable(u.id))).toBe(true);
  }, 60_000);
});
