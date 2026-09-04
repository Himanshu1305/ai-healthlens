import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * seedOnboardingConsent — grant a freshly-created test user the onboarding
 * `analysis` consent so the middleware consent gate (REGRESSIONS finding B /
 * lesson 95) does not bounce them from a protected surface to `/consent`.
 *
 * `hasCompletedOnboardingConsent()` returns true when a granted `user_consents`
 * row links a `consent_versions` row whose `purpose` is `"analysis"`. Every spec
 * written before the consent gate authenticates a user but never recorded this
 * consent, so its protected-path navigation was silently redirected. Call this
 * immediately after `createUser`, before any navigation — it changes nothing the
 * spec asserts, it only removes the redirect.
 */
export async function seedOnboardingConsent(
  admin: SupabaseClient,
  userId: string,
): Promise<void> {
  const { data: cv } = await admin
    .from("consent_versions")
    .select("id")
    .eq("purpose", "analysis")
    .eq("lang", "en");
  for (const v of cv ?? []) {
    await admin.from("user_consents").upsert(
      {
        user_id: userId,
        consent_version_id: (v as { id: string }).id,
        member_id: null,
        granted: true,
      },
      { onConflict: "user_id,consent_version_id,member_id" },
    );
  }
}
