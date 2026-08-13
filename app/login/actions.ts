"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";

function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

function callbackUrl(next: string): string {
  const safe = sanitizeNext(next, "/dashboard");
  return `${appUrl()}/auth/callback?next=${encodeURIComponent(safe)}`;
}

/** Google OAuth — form action. Redirects the browser to Google's consent screen. */
export async function signInWithGoogle(formData: FormData): Promise<void> {
  const next = String(formData.get("next") ?? "/dashboard");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl(next) },
  });
  if (error || !data?.url) {
    redirect("/login?error=auth_failed");
  }
  redirect(data.url);
}

/**
 * Magic link — called from the client. Always resolves successfully to the UI
 * (we never reveal whether an account exists); errors are logged server-side.
 */
export async function sendMagicLink(
  email: string,
  next: string,
): Promise<{ ok: true }> {
  try {
    const supabase = await createClient();
    await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: callbackUrl(next),
        shouldCreateUser: true,
      },
    });
  } catch (err) {
    console.error("[login] magic link error:", (err as Error)?.message);
  }
  return { ok: true };
}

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
  redirect(sanitizeNext(next));
}
