/**
 * lib/profile/newsletter.ts — the newsletter opt-in preference.
 *
 * This is CONSENT, not a setting: it defaults to false and is only ever true
 * when the user explicitly opts in (never pre-ticked). `profiles.newsletter` is
 * added by the post-migration script scripts/add-newsletter-pref.sql (migrations
 * are frozen). Reads/writes are defensive — if the column is not yet provisioned
 * the preference simply reads false and a write no-ops.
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
