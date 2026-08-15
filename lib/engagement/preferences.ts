/**
 * lib/engagement/preferences.ts — retest-reminder preference.
 *
 * Reminders are governed by BOTH the existing `email` consent purpose and an
 * explicit opt-in preference: never send without email consent, and only if the
 * user has turned reminders on. `profiles.retest_reminders` is added by the
 * post-migration script scripts/add-reminder-pref.sql (migrations are frozen).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

/** Pure gate: a reminder preference may only be ENABLED with email consent. */
export function canEnableReminders(emailConsent: boolean): boolean {
  return emailConsent === true;
}

/** Whether the user currently grants the `email` consent purpose. */
export async function hasEmailConsent(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  try {
    const { data } = await supabase
      .from("user_consents")
      .select("granted, consent_versions(purpose)")
      .eq("user_id", userId);
    for (const row of data ?? []) {
      const cv = (row as { consent_versions?: { purpose?: string } | { purpose?: string }[] })
        .consent_versions;
      const purpose = Array.isArray(cv) ? cv[0]?.purpose : cv?.purpose;
      if (purpose === "email" && (row as { granted?: boolean }).granted) return true;
    }
  } catch {
    /* ignore — default to no consent */
  }
  return false;
}

export async function getReminderPreference(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("retest_reminders")
      .eq("id", userId)
      .maybeSingle();
    return !!(data as { retest_reminders?: boolean } | null)?.retest_reminders;
  } catch {
    return false;
  }
}

/**
 * Set the preference. Enabling requires email consent (enforced here, not just
 * in the UI). Returns the effective value written.
 */
export async function setReminderPreference(
  supabase: SupabaseClient,
  userId: string,
  enabled: boolean,
  emailConsent: boolean,
): Promise<boolean> {
  const effective = enabled && canEnableReminders(emailConsent);
  try {
    await supabase
      .from("profiles")
      .update({ retest_reminders: effective })
      .eq("id", userId);
  } catch {
    /* column may not yet be provisioned — post-migration step */
  }
  return effective;
}
