/**
 * lib/consent/upload-gate.ts — server-side consent check for every route that
 * starts processing health data (file upload, manual entry; the Android app's
 * routes call these too).
 *
 * Jan 2027: consent used to be checked only by the /upload page redirect, so a
 * direct request skipped it. Now:
 *   - signed-in account → the recorded onboarding consent must exist;
 *   - guest (no account) → the request must carry an explicit `guestConsent`
 *     tick from the form (shown to guests only, never pre-ticked).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { hasCompletedOnboardingConsent } from "@/lib/consent/write";

export async function uploadConsentOk(
  supabase: SupabaseClient,
  userId: string | null,
  guestConsent: boolean,
): Promise<boolean> {
  if (!userId) return guestConsent === true;
  return hasCompletedOnboardingConsent(supabase, userId);
}

/** True only for the exact value the form sends. */
export function parseGuestConsent(v: unknown): boolean {
  return v === true || v === "true";
}
