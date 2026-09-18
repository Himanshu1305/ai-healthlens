/**
 * lib/profile/notifications.ts — NIGHT6 Task 10. The educational-email
 * notification PREFERENCE (`profiles.notification_email_educational`).
 *
 * Like the newsletter (lib/profile/newsletter.ts) this is a communication
 * preference, not health-data consent, so it defaults ON (DDL:
 * NOTES_NOTIFICATION_PREFERENCES.sql, `NOT NULL DEFAULT true`). It is stored
 * SERVER-SIDE only — never in browser storage, a URL or a client log.
 *
 * Reads are defensive:
 *   - a NULL value (row predates the column default) → opted IN (the DB default);
 *   - the column not yet provisioned → `provisioned: false`; the Settings UI shows
 *     the default (ON) and the sender stays DORMANT (never emails on a guess).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const EDUCATIONAL_EMAIL_COLUMN = "notification_email_educational";

export interface EducationalEmailPreference {
  /** False when the column is not provisioned yet (DDL not run). */
  provisioned: boolean;
  /** The effective preference: NULL / missing row → true (DEFAULT true). */
  enabled: boolean;
}

/** NULL / undefined → true (DEFAULT true); only an explicit false opts out. */
export function effectiveEducationalPreference(value: boolean | null | undefined): boolean {
  return value !== false;
}

export async function readEducationalEmailPreference(
  supabase: SupabaseClient,
  userId: string,
): Promise<EducationalEmailPreference> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select(EDUCATIONAL_EMAIL_COLUMN)
      .eq("id", userId)
      .maybeSingle();
    if (error) return { provisioned: false, enabled: true };
    const v = (data as Record<string, boolean | null> | null)?.[EDUCATIONAL_EMAIL_COLUMN];
    return { provisioned: true, enabled: effectiveEducationalPreference(v) };
  } catch {
    return { provisioned: false, enabled: true };
  }
}

/** Write the preference. Never throws (a missing column is a no-op). */
export async function setEducationalEmailPreference(
  supabase: SupabaseClient,
  userId: string,
  enabled: boolean,
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("profiles")
      .update({ [EDUCATIONAL_EMAIL_COLUMN]: enabled })
      .eq("id", userId);
    return !error;
  } catch {
    return false;
  }
}

/** Signup form value → boolean. The checkbox is pre-ticked; unticked = absent. */
export function educationalOptInFromForm(formData: FormData): boolean {
  return formData.get(EDUCATIONAL_EMAIL_COLUMN) === "on";
}
