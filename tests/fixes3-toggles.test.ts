import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { setAiChatConsent, hasAiChatConsent } from "@/lib/ai/assistant-consent";
import {
  setReminderPreference,
  getReminderPreference,
} from "@/lib/engagement/preferences";

/**
 * Finding 13 — the settings toggles must actually toggle and persist. The
 * assistant toggle silently failed (a 2-column onConflict that matched no unique
 * index → 42P10, swallowed). These live-DB tests prove each toggle now persists,
 * the assistant does NOT default on (consent), and reminders DO default on for a
 * fresh (entitled) user. Playwright asserts the click→persist journey in the UI.
 */
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

describe.runIf(hasDb)("fixes3 settings toggles (live DB)", () => {
  let admin: SupabaseClient;
  let uid: string;

  beforeAll(async () => {
    admin = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const email = `fixes3-toggle-${Date.now()}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: "Fixes3-Tgl-9!vv",
      email_confirm: true,
    });
    if (error) throw error;
    uid = data.user!.id;
  });

  afterAll(async () => {
    if (uid) await admin.auth.admin.deleteUser(uid);
  });

  it("negative — critical: the results assistant does NOT default on (consent)", async () => {
    expect(await hasAiChatConsent(admin, uid)).toBe(false);
  });

  it("positive: the assistant toggle persists on → off → on (was the 42P10 bug)", async () => {
    await setAiChatConsent(admin, uid, true);
    expect(await hasAiChatConsent(admin, uid)).toBe(true);
    await setAiChatConsent(admin, uid, false);
    expect(await hasAiChatConsent(admin, uid)).toBe(false);
  });

  it("edge: setting the assistant on twice is idempotent (no desync)", async () => {
    await setAiChatConsent(admin, uid, true);
    await setAiChatConsent(admin, uid, true);
    expect(await hasAiChatConsent(admin, uid)).toBe(true);
    await setAiChatConsent(admin, uid, false); // leave clean
  });

  it("positive: the retest-reminder toggle persists on → off", async () => {
    await setReminderPreference(admin, uid, true, true);
    expect(await getReminderPreference(admin, uid)).toBe(true);
    await setReminderPreference(admin, uid, false, true);
    expect(await getReminderPreference(admin, uid)).toBe(false);
  });

  it("negative: reminders never enable without email consent (effective=false)", async () => {
    const effective = await setReminderPreference(admin, uid, true, false);
    expect(effective).toBe(false);
    expect(await getReminderPreference(admin, uid)).toBe(false);
    await setReminderPreference(admin, uid, false, true);
  });

  it("positive: a fresh user's retest reminders DEFAULT ON (finding 13 default)", async () => {
    const email = `fixes3-default-${Date.now()}@example.com`;
    const { data } = await admin.auth.admin.createUser({
      email,
      password: "Fixes3-Def-9!vv",
      email_confirm: true,
    });
    const freshId = data.user!.id;
    try {
      // The profile trigger created the row with the new column default (true).
      const { data: prof } = await admin
        .from("profiles")
        .select("retest_reminders")
        .eq("id", freshId)
        .maybeSingle();
      expect((prof as { retest_reminders?: boolean } | null)?.retest_reminders).toBe(true);
    } finally {
      await admin.auth.admin.deleteUser(freshId);
    }
  });
});
