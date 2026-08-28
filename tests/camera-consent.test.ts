/**
 * tests/camera-consent.test.ts — Phase 5: third-party upload consent.
 *
 * Pure decision/validation logic + the live-DB recording path (per-member,
 * idempotent, with the typed signature). Onboarding consent recording must still
 * be idempotent under the re-keyed unique index.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSb, type SupabaseClient } from "@supabase/supabase-js";
import {
  decideAttestation,
  validateAttestation,
  recordThirdPartyConsent,
  hasThirdPartyConsent,
  revokeThirdPartyConsentsForMember,
} from "@/lib/consent/third-party";
import { recordConsents } from "@/lib/consent/write";

const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

// --- Pure decision + validation ----------------------------------------------
describe("third-party attestation — decide (pure)", () => {
  it("is not required for the account holder's own report", () => {
    expect(decideAttestation({ isForSelf: true, memberIsMinor: false })).toEqual({
      required: false,
      showMinorCheckbox: false,
    });
  });
  it("is required for a family member", () => {
    expect(decideAttestation({ isForSelf: false, memberIsMinor: false })).toEqual({
      required: true,
      showMinorCheckbox: false,
    });
  });
  it("shows the minor checkbox ONLY for a minor member", () => {
    expect(decideAttestation({ isForSelf: false, memberIsMinor: true }).showMinorCheckbox).toBe(true);
    expect(decideAttestation({ isForSelf: false, memberIsMinor: false }).showMinorCheckbox).toBe(false);
  });
});

describe("third-party attestation — validate (pure)", () => {
  const adult = decideAttestation({ isForSelf: false, memberIsMinor: false });
  const minor = decideAttestation({ isForSelf: false, memberIsMinor: true });

  it("for self is always valid (no attestation)", () => {
    const self = decideAttestation({ isForSelf: true, memberIsMinor: false });
    expect(validateAttestation({ permissionGranted: false, minorGuardianConfirmed: false, signature: "" }, self)).toBe(true);
  });
  it("requires the permission checkbox", () => {
    expect(validateAttestation({ permissionGranted: false, minorGuardianConfirmed: false, signature: "Amit Rao" }, adult)).toBe(false);
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "Amit Rao" }, adult)).toBe(true);
  });
  it("requires a non-empty signature", () => {
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "" }, adult)).toBe(false);
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "   " }, adult)).toBe(false);
  });
  it("requires the minor-guardian checkbox for a minor", () => {
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: false, signature: "Amit Rao" }, minor)).toBe(false);
    expect(validateAttestation({ permissionGranted: true, minorGuardianConfirmed: true, signature: "Amit Rao" }, minor)).toBe(true);
  });
  it("neither checkbox is treated as granted by default (both default false)", () => {
    expect(validateAttestation({ permissionGranted: false, minorGuardianConfirmed: false, signature: "Amit Rao" }, adult)).toBe(false);
  });
});

// --- Live-DB recording -------------------------------------------------------
describe.runIf(hasDb)("third-party consent recording (live DB)", () => {
  let admin: SupabaseClient;
  let uid = "";
  let adultMember = "";
  let minorMember = "";

  beforeAll(async () => {
    admin = createSb(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await admin.auth.admin.createUser({
      email: `camera-consent-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`,
      password: "Camera-Consent-9!x",
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
    const { data: m1 } = await admin
      .from("family_members")
      .insert({ owner_id: uid, label: "Dad", year_of_birth: 1965, sex: "male" })
      .select("id")
      .single();
    adultMember = m1!.id;
    const { data: m2 } = await admin
      .from("family_members")
      .insert({ owner_id: uid, label: "Ria", year_of_birth: 2015, sex: "female", minor_consent_confirmed_at: new Date().toISOString() })
      .select("id")
      .single();
    minorMember = m2!.id;
  });

  afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  it("records a consent row with purpose, member, signature, timestamp + audit", async () => {
    await recordThirdPartyConsent(admin, {
      userId: uid,
      memberId: adultMember,
      purpose: "third_party_upload",
      signature: "Amit Rao",
    });
    const { data } = await admin
      .from("user_consents")
      .select("granted, granted_at, signature, member_id, consent_versions(purpose)")
      .eq("user_id", uid)
      .eq("member_id", adultMember);
    expect(data).toHaveLength(1);
    expect(data![0].granted).toBe(true);
    expect(data![0].granted_at).toBeTruthy();
    expect(data![0].signature).toBe("Amit Rao");
    expect((data![0].consent_versions as unknown as { purpose: string }).purpose).toBe("third_party_upload");

    const { data: audit } = await admin
      .from("audit_log")
      .select("action")
      .eq("user_id", uid)
      .eq("action", "consent_third_party_upload");
    expect((audit ?? []).length).toBeGreaterThanOrEqual(1);
  });

  it("is per-member: two members get two distinct rows", async () => {
    await recordThirdPartyConsent(admin, { userId: uid, memberId: minorMember, purpose: "third_party_upload", signature: "Amit Rao" });
    expect(await hasThirdPartyConsent(admin, uid, adultMember, "third_party_upload")).toBe(true);
    expect(await hasThirdPartyConsent(admin, uid, minorMember, "third_party_upload")).toBe(true);
    // A member with no consent → false.
    expect(await hasThirdPartyConsent(admin, uid, "00000000-0000-0000-0000-000000000000", "third_party_upload")).toBe(false);
  });

  it("is idempotent per member (re-record updates, does not duplicate)", async () => {
    await recordThirdPartyConsent(admin, { userId: uid, memberId: adultMember, purpose: "third_party_upload", signature: "Amit Kumar Rao" });
    const { data } = await admin
      .from("user_consents")
      .select("signature")
      .eq("user_id", uid)
      .eq("member_id", adultMember);
    expect(data).toHaveLength(1);
    expect(data![0].signature).toBe("Amit Kumar Rao");
  });

  it("stores a non-ASCII signature correctly", async () => {
    await recordThirdPartyConsent(admin, { userId: uid, memberId: minorMember, purpose: "third_party_upload", signature: "अमित राव" });
    const { data } = await admin
      .from("user_consents")
      .select("signature")
      .eq("user_id", uid)
      .eq("member_id", minorMember)
      .maybeSingle();
    expect(data!.signature).toBe("अमित राव");
  });

  it("revokes on data deletion (Phase 6.3): granted flips false", async () => {
    await revokeThirdPartyConsentsForMember(admin, uid, adultMember);
    expect(await hasThirdPartyConsent(admin, uid, adultMember, "third_party_upload")).toBe(false);
  });

  it("onboarding consents (member_id null) stay idempotent under the new index", async () => {
    await recordConsents(admin, uid, { analysis: true, longitudinal_storage: true, email: true });
    await recordConsents(admin, uid, { analysis: true, longitudinal_storage: true, email: true });
    const { data } = await admin
      .from("user_consents")
      .select("id")
      .eq("user_id", uid)
      .is("member_id", null);
    // Exactly three onboarding rows — no duplication despite two calls.
    expect(data).toHaveLength(3);
  });
});
