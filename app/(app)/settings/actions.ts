"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { setConsent, type ConsentPurpose } from "@/lib/consent/write";
import { isDeleteConfirmed, deleteAccount, sendAccountDeletedEmail } from "@/lib/settings/account";
import { hasEmailConsent, setReminderPreference } from "@/lib/engagement/preferences";
import { setAiChatConsent } from "@/lib/ai/assistant-consent";
import { encryptName } from "@/lib/profile/name";
import { isKnownCountry } from "@/lib/countries";
import { isValidName } from "@/lib/auth/validate";
import { setEducationalEmailPreference } from "@/lib/profile/notifications";

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

export async function updateProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const display_name = String(formData.get("display_name") ?? "").trim();
  const language = String(formData.get("language") ?? "en");
  const countryRaw = String(formData.get("country") ?? "").trim().toUpperCase();
  const country_code = isKnownCountry(countryRaw) ? countryRaw : null;

  // Name is required and stored ENCRYPTED (PII — never reaches the AI).
  if (!isValidName(display_name)) return { error: "name" };

  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: encryptName(display_name),
      country_code,
      language,
    })
    .eq("id", user.id);
  if (error) return { error: "update_failed" };
  revalidatePath("/settings");
  revalidatePath("/profile"); // the same form is surfaced on the profile page
  return { ok: true };
}

export async function setConsentAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const purpose = String(formData.get("purpose") ?? "") as ConsentPurpose;
  const granted = formData.get("granted") === "true";
  const service = createServiceClient();
  await setConsent(service, user.id, purpose, granted);
  revalidatePath("/settings");
}

export async function setReminderPreferenceAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const enabled = formData.get("enabled") === "true";
  const emailConsent = await hasEmailConsent(supabase, user.id);
  await setReminderPreference(supabase, user.id, enabled, emailConsent);
  revalidatePath("/settings");
}

export async function setAiChatConsentAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const granted = formData.get("granted") === "true";
  const service = createServiceClient();
  await setAiChatConsent(service, user.id, granted);
  revalidatePath("/settings");
}

/**
 * NIGHT6 Task 10 — the educational-email notification toggle. The hidden field
 * carries the value to write; stored server-side on the user's own profile
 * (RLS-scoped client), never on the client.
 */
export async function setEducationalEmailPreferenceAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const enabled = formData.get("enabled") === "true";
  await setEducationalEmailPreference(supabase, user.id, enabled);
  revalidatePath("/settings");
}

export interface DeleteState {
  error?: string;
}

export async function deleteAccountAction(
  _prev: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const confirm = String(formData.get("confirm") ?? "");
  if (!isDeleteConfirmed(confirm)) {
    return { error: "confirm" };
  }

  // Confirm the deletion by email BEFORE erasing (Phase 7.3) — best-effort, and
  // never allowed to block or reverse the deletion. Sent while we still hold the
  // address; after the redirect nothing runs.
  await sendAccountDeletedEmail(user.email ?? "");

  const service = createServiceClient();
  await deleteAccount(service, user.id);
  redirect("/?deleted=1");
}
