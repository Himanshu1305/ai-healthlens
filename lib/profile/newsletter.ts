/**
 * lib/profile/newsletter.ts — the newsletter PREFERENCE.
 *
 * S4 (FIXES4): the newsletter is a communication PREFERENCE, not health-data
 * consent, so it MAY default on — unlike the three privacy consents (S3), which
 * stay affirmative. The column default is `true` for new users
 * (scripts/fixes4-newsletter-default-on.sql); a user can turn it off in Settings
 * and that choice is respected. `profiles.newsletter` was added by
 * scripts/add-newsletter-pref.sql. Reads/writes are defensive — if the column is
 * not yet provisioned the preference reads false and a write no-ops.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export async function getNewsletterPreference(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  try {
    const { data } = await supabase
      .from("profiles")
      .select("newsletter")
      .eq("id", userId)
      .maybeSingle();
    return !!(data as { newsletter?: boolean } | null)?.newsletter;
  } catch {
    return false;
  }
}

/** Set the newsletter preference. Returns the value written. */
export async function setNewsletterPreference(
  supabase: SupabaseClient,
  userId: string,
  enabled: boolean,
): Promise<boolean> {
  try {
    await supabase
      .from("profiles")
      .update({ newsletter: enabled })
      .eq("id", userId);
  } catch {
    /* column may not yet be provisioned — post-migration step */
  }
  return enabled;
}
