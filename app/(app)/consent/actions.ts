"use server";

import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";
import { recordConsents, isConsentValid, type ConsentChoices } from "@/lib/consent/write";

export interface ConsentState {
  error?: string;
}

export async function submitConsent(
  _prev: ConsentState,
  formData: FormData,
): Promise<ConsentState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=%2Fconsent");
  }

  const choices: ConsentChoices = {
    analysis: formData.get("analysis") === "on",
    longitudinal_storage: formData.get("longitudinal_storage") === "on",
    email: formData.get("email") === "on",
  };

  if (!isConsentValid(choices)) {
    return { error: "required" };
  }

  // Identity verified above; use the service client to write (bypasses RLS for
  // consent_versions and records user_consents idempotently).
  const service = createServiceClient();
  await recordConsents(service, user.id, choices);

  redirect(sanitizeNext(String(formData.get("next") ?? "/dashboard")));
}
