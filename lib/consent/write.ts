/**
 * lib/consent/write.ts — consent recording (DPDP: per-purpose, withdrawable).
 *
 * Purposes map to the three consent checkboxes. `analysis` is required to use
 * the product; the other two are optional. Writing is idempotent (upsert on the
 * unique (user_id, consent_version_id) index), so re-submitting is safe.
 *
 * The caller passes a service-role Supabase client + an already-authenticated
 * userId (identity verified separately). Works with any @supabase/supabase-js
 * client.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const CONSENT_PURPOSES = [
  "analysis",
  "longitudinal_storage",
  "email",
] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export type ConsentChoices = Record<ConsentPurpose, boolean>;

export const CONSENT_VERSION = "1";

const CONSENT_BODY: Record<ConsentPurpose, string> = {
  analysis:
    "We read your report and explain each result in plain language. This is the core function of the product.",
  longitudinal_storage:
    "We store your results so you can track how they change across reports. Withdraw anytime in Settings.",
  email:
    "We email you when your report is ready. You can unsubscribe anytime.",
};

/** checkbox 1 (analysis) is required to proceed. */
export function isConsentValid(choices: Partial<ConsentChoices>): boolean {
  return choices.analysis === true;
}

/**
 * Has the user completed the onboarding consent (Phase 5)? True once the required
 * `analysis` consent is recorded as granted. This is the correct signal for the
 * callback to decide whether to show /consent — never the profile-exists proxy,
 * which is already true for a brand-new user. Defensive: any failure reads as
 * NOT completed, so the consent screen is shown rather than silently skipped.
 */
export async function hasCompletedOnboardingConsent(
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
      if (purpose === "analysis" && (row as { granted?: boolean }).granted) return true;
    }
  } catch {
    /* default: not completed → show the consent screen */
  }
  return false;
}

async function ensureVersions(supabase: SupabaseClient): Promise<void> {
  for (const purpose of CONSENT_PURPOSES) {
    await supabase
      .from("consent_versions")
      .upsert(
        {
          purpose,
          version: CONSENT_VERSION,
          lang: "en",
          body_md: CONSENT_BODY[purpose],
        },
        { onConflict: "purpose,version,lang", ignoreDuplicates: true },
      );
  }
}

/**
 * Record all three consent decisions for a user. Optional purposes that are not
 * granted are written with granted=false + revoked_at set (audit history kept).
 */
export async function recordConsents(
  supabase: SupabaseClient,
  userId: string,
  choices: ConsentChoices,
): Promise<{ written: number }> {
  await ensureVersions(supabase);

  const { data: versions, error } = await supabase
    .from("consent_versions")
    .select("id,purpose")
    .eq("version", CONSENT_VERSION)
    .eq("lang", "en")
    .in("purpose", CONSENT_PURPOSES as unknown as string[]);
  if (error) throw error;

  const now = new Date().toISOString();
  const rows = (versions ?? []).map((v: { id: string; purpose: string }) => {
    const granted = choices[v.purpose as ConsentPurpose] === true;
    return {
      user_id: userId,
      consent_version_id: v.id,
      // Onboarding consents are the account holder's own (no family member). The
      // unique index is (user_id, consent_version_id, member_id) NULLS NOT
      // DISTINCT, so a null member keeps these idempotent exactly as before.
      member_id: null,
      granted,
      granted_at: granted ? now : null,
      revoked_at: granted ? null : now,
    };
  });

  const { error: upErr } = await supabase
    .from("user_consents")
    .upsert(rows, { onConflict: "user_id,consent_version_id,member_id" });
  if (upErr) throw upErr;

  return { written: rows.length };
}

/**
 * Grant or withdraw a single consent purpose (Settings). Withdrawal is a soft
 * update (granted=false, revoked_at set) — the consent history row is kept.
 * Idempotent.
 */
export async function setConsent(
  supabase: SupabaseClient,
  userId: string,
  purpose: ConsentPurpose,
  granted: boolean,
): Promise<void> {
  await ensureVersions(supabase);
  const { data: version, error } = await supabase
    .from("consent_versions")
    .select("id")
    .eq("purpose", purpose)
    .eq("version", CONSENT_VERSION)
    .eq("lang", "en")
    .maybeSingle();
  if (error) throw error;
  if (!version) throw new Error(`consent version missing for ${purpose}`);

  const now = new Date().toISOString();
  const { error: upErr } = await supabase.from("user_consents").upsert(
    {
      user_id: userId,
      consent_version_id: version.id,
      member_id: null,
      granted,
      granted_at: granted ? now : null,
      revoked_at: granted ? null : now,
    },
    { onConflict: "user_id,consent_version_id,member_id" },
  );
  if (upErr) throw upErr;
}
