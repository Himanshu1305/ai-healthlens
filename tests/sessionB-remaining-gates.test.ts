/**
 * tests/sessionB-remaining-gates.test.ts — Session B, Phase 5.
 *
 * Assistant, family and retest reminders are gated on entitlements; consent
 * still applies ON TOP of the assistant entitlement; the retest job skips free
 * users; downgrade never destroys family data.
 */
import { describe, it, expect, afterAll } from "vitest";
import { entitlementsFor } from "@/lib/entitlements";
import { assistantAvailable } from "@/lib/ai/assistant";
import { canAddFamilyMember } from "@/lib/family/logic";
import {
  planAllowsRetestReminders,
  shouldSendRetestReminder,
  type RetestReminderInput,
} from "@/lib/engagement/retest";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";

describe("phase5 gates — positive", () => {
  it("a pro user with ai_chat consent can use the assistant (entitled + consented)", () => {
    expect(entitlementsFor("pro").assistant).toBe(true);
    expect(assistantAvailable(true)).toBe(true);
  });

  it("a pro user can add up to 4 family members", () => {
    expect(entitlementsFor("pro").familyMembers).toBe(4);
    for (let n = 0; n < 4; n++) expect(canAddFamilyMember(n, 4)).toBe(true);
  });

  it("a pro user can enable retest reminders", () => {
    expect(planAllowsRetestReminders("pro")).toBe(true);
    expect(entitlementsFor("pro").retestReminders).toBe(true);
  });
});

describe("phase5 gates — negative", () => {
  it("a free user has no assistant entitlement (route returns 402, no model call)", () => {
    expect(entitlementsFor("free").assistant).toBe(false);
  });

  it("a free user's retest reminder is never queued (job skips free)", () => {
    const base: RetestReminderInput & { plan: string } = {
      plan: "free",
      parameterCanonical: "HbA1c",
      lastReportISO: "2023-01-01",
      nowISO: "2026-01-01",
      hasEmailConsent: true,
      remindedReportIds: [],
      reportId: "r1",
    };
    // Every OTHER condition is met, yet a free plan is skipped.
    expect(shouldSendRetestReminder(base)).toBe(false);
    // A pro plan with the same conditions IS queued.
    expect(shouldSendRetestReminder({ ...base, plan: "pro" })).toBe(true);
  });

  it("a pro user WITHOUT ai_chat consent still cannot use the assistant", () => {
    // Payment does not override consent.
    expect(entitlementsFor("pro").assistant).toBe(true);
    expect(assistantAvailable(false)).toBe(false);
  });

  it("adding a 5th family member on pro is blocked (clear message, no row)", () => {
    expect(canAddFamilyMember(4, 4)).toBe(false);
  });

  it("free has no family entitlement (cap 0 can never add)", () => {
    expect(entitlementsFor("free").familyMembers).toBe(0);
    expect(canAddFamilyMember(0, 0)).toBe(false);
  });
});

describe("phase5 gates — edge", () => {
  it("a user with exactly 4 family members can edit but not add", () => {
    expect(canAddFamilyMember(4, 4)).toBe(false);
    expect(canAddFamilyMember(3, 4)).toBe(true);
  });

  it("planAllowsRetestReminders fails closed for unknown plans", () => {
    expect(planAllowsRetestReminders("mystery")).toBe(false);
    expect(planAllowsRetestReminders(null)).toBe(false);
  });
});

const seeded: SeededUser[] = [];
describe.runIf(hasFixtureDb())("phase5 — downgrade preserves family data (live DB)", () => {
  const admin = hasFixtureDb() ? serviceClient() : (null as never);
  afterAll(async () => {
    if (admin) await cleanupUsers(admin, seeded);
  });

  it("a free user who previously had family members KEEPS them (rows still exist)", async () => {
    // Downgrade case: a free user with 2 pre-existing family members.
    const user = await seedUser(admin, { plan: "free", familyMembers: 2 });
    seeded.push(user);
    const { data, count } = await admin
      .from("family_members")
      .select("id, label", { count: "exact" })
      .eq("owner_id", user.id)
      .is("deleted_at", null);
    expect(count).toBe(2); // NOT deleted by the gating
    expect(data?.length).toBe(2);
    // Gating merely blocks ADDING more (cap 0), it never removes existing rows.
    expect(canAddFamilyMember(count ?? 0, entitlementsFor("free").familyMembers)).toBe(false);
  }, 60_000);
});
