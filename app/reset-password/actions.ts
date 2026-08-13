"use server";

import { createClient } from "@/lib/supabase/server";
import { isValidEmail } from "@/lib/auth/validate";

export interface ResetState {
  error?: "email";
  sent?: boolean;
  email?: string;
}

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export async function sendResetLink(
  _prev: ResetState,
  formData: FormData,
): Promise<ResetState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!isValidEmail(email)) return { error: "email" };

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl()}/reset-password/callback`,
  });

  // Always report success — never reveal whether an account exists.
  return { sent: true, email };
}
