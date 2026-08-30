"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";
import { stampAuthFlag } from "@/lib/auth/auth-cookie-server";

export interface PasswordState {
  error?: string;
}

/** Password sign-in — form action with useActionState. */
export async function signInWithPassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "auth_failed" };
  }
  // Stamp the readable signed-in flag alongside the (httpOnly) session cookie so
  // the header is correct the instant the redirect lands (finding 1).
  await stampAuthFlag(true);
  redirect(sanitizeNext(next));
}
