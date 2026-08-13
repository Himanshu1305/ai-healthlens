"use server";

import { createClient } from "@/lib/supabase/server";
import { validateSignup, type ValidationError } from "@/lib/auth/validate";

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

  const v = validateSignup({ email, password, confirm });
  if (!v.ok) return { error: v.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Confirmation link establishes the session, then routes new users → /consent.
      emailRedirectTo: `${appUrl()}/auth/callback?next=%2Fdashboard`,
    },
  });

  if (error) {
    const exists = /registered|already/i.test(error.message);
    return { error: exists ? "exists" : "unknown" };
  }

  return { sent: true, email };
}
