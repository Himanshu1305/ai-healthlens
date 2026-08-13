import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient as createSb, type SupabaseClient } from "@supabase/supabase-js";
import {
  recordConsents,
  isConsentValid,
  CONSENT_PURPOSES,
} from "@/lib/consent/write";
import { sanitizeNext } from "@/lib/auth/redirect";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

describe("consent validation (pure)", () => {
  it("requires checkbox 1 (analysis)", () => {
    expect(isConsentValid({ analysis: true })).toBe(true);
    expect(isConsentValid({ analysis: false })).toBe(false);
    expect(isConsentValid({})).toBe(false);
    expect(
      isConsentValid({ analysis: false, longitudinal_storage: true, email: true }),
    ).toBe(false);
  });
  it("unsafe next defaults to /dashboard", () => {
    expect(sanitizeNext("https://evil.com")).toBe("/dashboard");
    expect(sanitizeNext("//evil.com")).toBe("/dashboard");
    expect(sanitizeNext("/family")).toBe("/family");
  });
});

describe.runIf(hasDb)("consent writes (live DB)", () => {
  let admin: SupabaseClient;
  let uid = "";

  beforeAll(async () => {
    admin = createSb(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const email = `p2-consent-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: "Consent-Test-Pw-9!x",
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
  });

  afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  it("all three ticked → three granted user_consents rows", async () => {
    await recordConsents(admin, uid, {
      analysis: true,
      longitudinal_storage: true,
      email: true,
    });
    const { data } = await admin
      .from("user_consents")
      .select("*")
      .eq("user_id", uid);
    expect(data?.length).toBe(3);
    expect(data?.every((r) => r.granted)).toBe(true);
  });

  it("rows reference a valid consent_versions row", async () => {
    const { data } = await admin
      .from("user_consents")
      .select("consent_version_id")
      .eq("user_id", uid);
    for (const r of data ?? []) {
      const { data: v } = await admin
        .from("consent_versions")
        .select("id")
        .eq("id", r.consent_version_id)
        .maybeSingle();
      expect(v).toBeTruthy();
    }
  });

  it("resubmit with only checkbox 1 → still 3 rows (idempotent), 1 granted + 2 not", async () => {
    await recordConsents(admin, uid, {
      analysis: true,
      longitudinal_storage: false,
      email: false,
    });
    const { data } = await admin
      .from("user_consents")
      .select("*")
      .eq("user_id", uid);
    expect(data?.length).toBe(3); // no duplicates
    expect(data?.filter((r) => r.granted).length).toBe(1);
    expect(data?.filter((r) => !r.granted).length).toBe(2);
    // withdrawn optional purposes have revoked_at set
    expect(data?.filter((r) => !r.granted).every((r) => r.revoked_at)).toBe(true);
  });

  it("consent_versions exist for all purposes (auto-created)", async () => {
    const { data } = await admin
      .from("consent_versions")
      .select("purpose")
      .eq("version", "1")
      .eq("lang", "en")
      .in("purpose", [...CONSENT_PURPOSES]);
    const purposes = new Set((data ?? []).map((r) => r.purpose));
    for (const p of CONSENT_PURPOSES) expect(purposes.has(p)).toBe(true);
  });
});
