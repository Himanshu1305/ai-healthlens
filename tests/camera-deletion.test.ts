/**
 * tests/camera-deletion.test.ts — Phase 6: deletion confirmation + the authority
 * attestation for someone else's data, and a LIVE re-run of the account-deletion
 * orphan audit (Phase 6.2 negative: the existing cascade still leaves zero
 * personal-data orphans).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSb, type SupabaseClient } from "@supabase/supabase-js";
import { canDeleteReport, deleteReport } from "@/lib/settings/reports";
import {
  decideAttestation,
  validateAttestation,
  recordThirdPartyConsent,
  hasThirdPartyConsent,
  revokeThirdPartyConsentsForMember,
} from "@/lib/consent/third-party";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// --- Pure ---------------------------------------------------------------------
describe("deletion — ownership + attestation (pure)", () => {
  it("only the owner may delete a report", () => {
    expect(canDeleteReport("u1", "u1")).toBe(true);
    expect(canDeleteReport("u1", "u2")).toBe(false);
    expect(canDeleteReport(null, "u1")).toBe(false);
  });
  it("deleting a family member's report needs permission + signature", () => {
    const req = decideAttestation({ isForSelf: false, memberIsMinor: false });
    expect(req.required).toBe(true);
    expect(validateAttestation({ permissionGranted: false, minorGuardianConfirmed: false, signature: "X" }, req)).toBe(false);
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "" }, req)).toBe(false);
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "Amit" }, req)).toBe(true);
  });
  it("deleting one's own report needs no attestation", () => {
    const req = decideAttestation({ isForSelf: true, memberIsMinor: false });
    expect(req.required).toBe(false);
  });
});

// --- Live-DB ------------------------------------------------------------------
describe.runIf(hasDb)("deletion — report cascade + consent + orphan audit (live DB)", () => {
  let admin: SupabaseClient;

  beforeAll(() => {
    admin = createSb(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  });

  async function makeUser(): Promise<string> {
    const { data, error } = await admin.auth.admin.createUser({
      email: `camera-del-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
      password: "Camera-Del-9!x",
      email_confirm: true,
    });
    if (error) throw error;
    return data.user!.id;
  }

  it("deleting a report removes only that report's rows (not another's)", async () => {
    const uid = await makeUser();
    try {
      const mk = async () => {
        const { data } = await admin.from("reports").insert({ owner_id: uid, report_type: "blood", status: "complete" }).select("id").single();
        const id = data!.id as string;
        await admin.from("report_parameters").insert({ report_id: id, raw_name: "Hb", value: 13, canonical_value: 13, flag: "normal", quality_flags: [] });
        await admin.from("analyses").insert({ report_id: id, output: {}, language: "en", model: "seed", prompt_version: "v3" });
        return id;
      };
      const a = await mk();
      const b = await mk();
      const res = await deleteReport(admin, uid, a);
      expect(res).toBe("deleted");
      // a is gone, b untouched.
      expect((await admin.from("reports").select("id").eq("id", a)).data).toHaveLength(0);
      expect((await admin.from("report_parameters").select("id").eq("report_id", a)).data).toHaveLength(0);
      expect((await admin.from("reports").select("id").eq("id", b)).data).toHaveLength(1);
      expect((await admin.from("report_parameters").select("id").eq("report_id", b)).data).toHaveLength(1);
    } finally {
      await admin.auth.admin.deleteUser(uid);
    }
  });

  it("another user cannot delete your report", async () => {
    const owner = await makeUser();
    const other = await makeUser();
    try {
      const { data } = await admin.from("reports").insert({ owner_id: owner, report_type: "blood", status: "complete" }).select("id").single();
      const res = await deleteReport(admin, other, data!.id);
      expect(res).toBe("forbidden");
      expect((await admin.from("reports").select("id").eq("id", data!.id)).data).toHaveLength(1);
    } finally {
      await admin.auth.admin.deleteUser(owner);
      await admin.auth.admin.deleteUser(other);
    }
  });

  it("revokes the upload consent when the member's last report is deleted", async () => {
    const uid = await makeUser();
    try {
      const { data: m } = await admin.from("family_members").insert({ owner_id: uid, label: "Dad", year_of_birth: 1965 }).select("id").single();
      const memberId = m!.id as string;
      const { data: r } = await admin.from("reports").insert({ owner_id: uid, member_id: memberId, report_type: "blood", status: "complete" }).select("id").single();
      await recordThirdPartyConsent(admin, { userId: uid, memberId, purpose: "third_party_upload", signature: "Amit" });
      expect(await hasThirdPartyConsent(admin, uid, memberId, "third_party_upload")).toBe(true);

      // Simulate the action's post-delete step: no reports left → revoke upload consent.
      await deleteReport(admin, uid, r!.id);
      const { count } = await admin.from("reports").select("id", { count: "exact", head: true }).eq("owner_id", uid).eq("member_id", memberId);
      expect(count).toBe(0);
      await revokeThirdPartyConsentsForMember(admin, uid, memberId, ["third_party_upload"]);
      expect(await hasThirdPartyConsent(admin, uid, memberId, "third_party_upload")).toBe(false);
    } finally {
      await admin.auth.admin.deleteUser(uid);
    }
  });

  it("account deletion cascade leaves ZERO personal-data orphans (audit re-run)", async () => {
    const uid = await makeUser();
    // Full personal-data footprint.
    const { data: mem } = await admin.from("family_members").insert({ owner_id: uid, label: "Ria", year_of_birth: 2015, minor_consent_confirmed_at: new Date().toISOString() }).select("id").single();
    const memberId = mem!.id as string;
    const { data: rep } = await admin.from("reports").insert({ owner_id: uid, member_id: memberId, report_type: "blood", status: "complete", patient_name: "v1:x:y:z" }).select("id").single();
    const reportId = rep!.id as string;
    await admin.from("report_parameters").insert({ report_id: reportId, raw_name: "Hb", value: 13, canonical_value: 13, flag: "normal", quality_flags: [] });
    await admin.from("analyses").insert({ report_id: reportId, output: {}, language: "en", model: "seed", prompt_version: "v3" });
    await recordThirdPartyConsent(admin, { userId: uid, memberId, purpose: "third_party_upload", signature: "Amit" });

    // Delete the auth user → cascades.
    const { error } = await admin.auth.admin.deleteUser(uid);
    expect(error).toBeNull();

    const orphans = {
      profiles: (await admin.from("profiles").select("id").eq("id", uid)).data?.length ?? 0,
      reports: (await admin.from("reports").select("id").eq("owner_id", uid)).data?.length ?? 0,
      report_parameters: (await admin.from("report_parameters").select("id").eq("report_id", reportId)).data?.length ?? 0,
      analyses: (await admin.from("analyses").select("id").eq("report_id", reportId)).data?.length ?? 0,
      family_members: (await admin.from("family_members").select("id").eq("owner_id", uid)).data?.length ?? 0,
      user_consents: (await admin.from("user_consents").select("id").eq("user_id", uid)).data?.length ?? 0,
    };
    // Paste-worthy: every table reports zero orphans.
    console.log("[orphan-audit] after account deletion:", JSON.stringify(orphans));
    for (const [table, count] of Object.entries(orphans)) {
      expect(count, `${table} should have 0 orphans`).toBe(0);
    }
  });
});
