"use server";

import { createClient, createServiceClient } from "@/lib/supabase/server";
import { validateSignup, type ValidationError } from "@/lib/auth/validate";
import { encryptName } from "@/lib/profile/name";
import { isKnownCountry } from "@/lib/countries";
import { sanitizeNext } from "@/lib/auth/redirect";
import { setEducationalEmailPreference, educationalOptInFromForm } from "@/lib/profile/notifications";

export interface SignupState {
  error?: ValidationError | "exists" | "unknown";
  sent?: boolean;
  email?: string;
}

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export async function signUp(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const countryRaw = String(formData.get("country") ?? "").trim().toUpperCase();
  const country = isKnownCountry(countryRaw) ? countryRaw : null;

  // Where to land after the confirmation link (e.g. /upload from a page's
  // "check my report free" box). Same-origin paths only; default /dashboard.
  const next = sanitizeNext(String(formData.get("next") ?? ""), "/dashboard");

  const v = validateSignup({ name, email, password, confirm });
  if (!v.ok) return { error: v.error };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Confirmation link establishes the session, then routes new users → /consent.
      emailRedirectTo: `${appUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    const exists = /registered|already/i.test(error.message);
    return { error: exists ? "exists" : "unknown" };
  }

  // Persist the name (ENCRYPTED — it is PII, and never reaches the AI) and the
  // ISO country on the profile the handle_new_user trigger just created. We do
  // NOT put the name in auth user_metadata (that would store it in plaintext).
  if (data?.user) {
    try {
      const service = createServiceClient();
      await service
        .from("profiles")
        .update({ display_name: encryptName(name), country_code: country })
        .eq("id", data.user.id);
    } catch {
      /* the account exists; a profile-field write failure is non-fatal */
    }
    // NIGHT6 Task 10 — the educational-email preference (checkbox ticked by
    // default). A SEPARATE update so a not-yet-provisioned column (DDL in
    // NOTES_NOTIFICATION_PREFERENCES.sql) can never fail the name/country write.
    try {
      await setEducationalEmailPreference(
        createServiceClient(),
        data.user.id,
        educationalOptInFromForm(formData),
      );
    } catch {
      /* non-fatal — the column default (true) applies */
    }
  }

  return { sent: true, email };
}
