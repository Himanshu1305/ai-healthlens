/**
 * lib/ai/assistant-consent.ts — the `ai_chat` consent purpose that gates the
 * bounded assistant. Kept separate from the required onboarding consents (which
 * stay a fixed set of three) so the assistant is a purely optional, opt-in
 * capability the user enables in Settings. Reuses the same consent_versions /
 * user_consents tables. Defensive: any failure reads as "not consented".
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export const AI_CHAT_PURPOSE = "ai_chat";
const VERSION = "1";
const BODY =
  "You can ask an assistant to re-explain your results in simpler words, ask how a value has changed over time, and get better questions for your doctor. It never diagnoses or recommends treatment. Optional — withdraw anytime.";

export async function ensureAiChatVersion(supabase: SupabaseClient): Promise<void> {
  await supabase.from("consent_versions").upsert(
    { purpose: AI_CHAT_PURPOSE, version: VERSION, lang: "en", body_md: BODY },
    { onConflict: "purpose,version,lang", ignoreDuplicates: true },
  );
}

export async function hasAiChatConsent(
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
      if (purpose === AI_CHAT_PURPOSE && (row as { granted?: boolean }).granted) return true;
    }
  } catch {
    /* default: no consent */
  }
  return false;
}

export async function setAiChatConsent(
  supabase: SupabaseClient,
  userId: string,
  granted: boolean,
): Promise<void> {
  await ensureAiChatVersion(supabase);
  const { data: version } = await supabase
    .from("consent_versions")
    .select("id")
    .eq("purpose", AI_CHAT_PURPOSE)
    .eq("version", VERSION)
    .eq("lang", "en")
    .maybeSingle();
  if (!version) {
    throw new Error("ai_chat consent version is missing");
  }
  const now = new Date().toISOString();
  // FINDING 13 — the assistant toggle silently did nothing. The user_consents
  // unique index is (user_id, consent_version_id, member_id) NULLS NOT DISTINCT
  // (migration 0019). This upsert used a 2-column onConflict that matched NO
  // index, so Postgres raised 42P10 — and the error was swallowed, so clicking
  // the toggle never persisted. Fixed: the 3-column conflict target WITH an
  // explicit member_id: null (as setConsent already does), and the error is
  // now SURFACED so a write failure can never be silent again.
  const { error } = await supabase.from("user_consents").upsert(
    {
      user_id: userId,
      consent_version_id: (version as { id: string }).id,
      member_id: null,
      granted,
      granted_at: granted ? now : null,
      revoked_at: granted ? null : now,
    },
    { onConflict: "user_id,consent_version_id,member_id" },
  );
  if (error) {
    throw new Error(`ai_chat consent write failed: ${error.message}`);
  }
}
