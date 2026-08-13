import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSb, type SupabaseClient } from "@supabase/supabase-js";
import { groupReportsByYear } from "@/lib/dashboard/timeline";
import { isMinor, validateFamilyMember, addFamilyMember } from "@/lib/family/logic";
import { isDeleteConfirmed, deleteAccount } from "@/lib/settings/account";
import { isValidEmail, addToWaitlist } from "@/lib/billing/waitlist";
import { setConsent, recordConsents } from "@/lib/consent/write";

const YEAR = 2026;
const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

describe("family logic (pure)", () => {
  it("isMinor boundaries", () => {
    expect(isMinor(YEAR - 10, YEAR)).toBe(true);
    expect(isMinor(YEAR, YEAR)).toBe(true); // age 0
    expect(isMinor(YEAR - 18, YEAR)).toBe(false); // exactly 18
    expect(isMinor(YEAR - 40, YEAR)).toBe(false);
  });
  it("validateFamilyMember", () => {
    expect(validateFamilyMember({ label: "", knownConditions: [], minorConsent: false }, YEAR)).toEqual({ ok: false, error: "label" });
    expect(validateFamilyMember({ label: "Ria", yearOfBirth: YEAR - 10, knownConditions: [], minorConsent: false }, YEAR)).toEqual({ ok: false, error: "minor_consent" });
    expect(validateFamilyMember({ label: "Ria", yearOfBirth: YEAR - 10, knownConditions: [], minorConsent: true }, YEAR)).toEqual({ ok: true });
    expect(validateFamilyMember({ label: "Dad", yearOfBirth: 1975, knownConditions: [], minorConsent: false }, YEAR)).toEqual({ ok: true });
  });
});

describe("account confirmation (pure)", () => {
  it("only exact DELETE confirms", () => {
    expect(isDeleteConfirmed("DELETE")).toBe(true);
    expect(isDeleteConfirmed("delete")).toBe(false);
    expect(isDeleteConfirmed("DELETE ")).toBe(false);
    expect(isDeleteConfirmed("")).toBe(false);
  });
});

describe("waitlist email (pure)", () => {
  it("validates format", () => {
    expect(isValidEmail("a@b.com")).toBe(true);
    expect(isValidEmail("nope")).toBe(false);
    expect(isValidEmail("a@b")).toBe(false);
  });
});

describe("dashboard timeline (pure)", () => {
  it("groups by year, newest first", () => {
    const groups = groupReportsByYear([
      { id: "1", created_at: "2024-03-01T00:00:00Z", report_type: "blood", status: "complete" },
      { id: "2", created_at: "2025-06-01T00:00:00Z", report_type: "blood", status: "complete" },
      { id: "3", created_at: "2025-01-01T00:00:00Z", report_type: "blood", status: "complete" },
    ]);
    expect(groups.map((g) => g.year)).toEqual([2025, 2024]);
    expect(groups[0].reports).toHaveLength(2);
    expect(groups[1].reports).toHaveLength(1);
  });
});

describe.runIf(hasDb)("app pages (live DB)", () => {
  let admin: SupabaseClient;
  let uid = "";

  beforeAll(async () => {
    admin = createSb(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await admin.auth.admin.createUser({
      email: `p5-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
      password: "Phase5-Test-Pw-9!x",
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
  });

  afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  it("addFamilyMember saves a row (with minor consent for a minor)", async () => {
    const id = await addFamilyMember(
      admin,
      uid,
      { label: "Ria", yearOfBirth: YEAR - 10, sex: "female", knownConditions: ["asthma"], minorConsent: true },
      YEAR,
    );
    const { data } = await admin.from("family_members").select("*").eq("id", id).maybeSingle();
    expect(data?.label).toBe("Ria");
    expect(data?.minor_consent_confirmed_at).toBeTruthy();
    expect(data?.is_minor).toBe(true);
  });

  it("setConsent withdrawal updates granted=false + revoked_at, idempotently", async () => {
    await recordConsents(admin, uid, { analysis: true, longitudinal_storage: true, email: true });
    await setConsent(admin, uid, "email", false);
    await setConsent(admin, uid, "email", false); // idempotent
    const { data } = await admin
      .from("user_consents")
      .select("granted, revoked_at, consent_versions(purpose)")
      .eq("user_id", uid);
    const emailRow = (data ?? []).find((r) => {
      const cv = (r as { consent_versions?: { purpose?: string } | { purpose?: string }[] }).consent_versions;
      const purpose = Array.isArray(cv) ? cv[0]?.purpose : cv?.purpose;
      return purpose === "email";
    }) as { granted: boolean; revoked_at: string | null } | undefined;
    expect(emailRow?.granted).toBe(false);
    expect(emailRow?.revoked_at).toBeTruthy();
    // no duplicates
    expect((data ?? []).length).toBe(3);
  });

  it("addToWaitlist is idempotent on (email, plan)", async () => {
    const email = `wl-${Date.now()}@example.com`;
    await addToWaitlist(admin, email, "pro", uid);
    await addToWaitlist(admin, email, "pro", uid);
    const { data } = await admin.from("waitlist").select("id").eq("email", email).eq("plan", "pro");
    expect((data ?? []).length).toBe(1);
    await admin.from("waitlist").delete().eq("email", email);
  });

  it("account deletion cascades to all user data", async () => {
    const { data: created } = await admin.auth.admin.createUser({
      email: `p5-del-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
      password: "Del-Test-Pw-9!x",
      email_confirm: true,
    });
    const delUid = created.user!.id;
    await admin.from("reports").insert({ owner_id: delUid, report_type: "blood", status: "queued" });
    await recordConsents(admin, delUid, { analysis: true, longitudinal_storage: false, email: false });

    await deleteAccount(admin, delUid);

    const [{ count: profiles }, { count: reports }, { count: consents }] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("id", delUid),
      admin.from("reports").select("id", { count: "exact", head: true }).eq("owner_id", delUid),
      admin.from("user_consents").select("id", { count: "exact", head: true }).eq("user_id", delUid),
    ]);
    expect(profiles).toBe(0);
    expect(reports).toBe(0);
    expect(consents).toBe(0);
  });
});
