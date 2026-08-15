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
  if (!version) return;
  const now = new Date().toISOString();
  await supabase.from("user_consents").upsert(
    {
      user_id: userId,
      consent_version_id: (version as { id: string }).id,
      granted,
      granted_at: granted ? now : null,
      revoked_at: granted ? null : now,
    },
    { onConflict: "user_id,consent_version_id" },
  );
}
