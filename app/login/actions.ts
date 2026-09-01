"use server";

import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { sanitizeNext } from "@/lib/auth/redirect";
import { stampAuthFlag, stampPlanFlag } from "@/lib/auth/auth-cookie-server";
import { getUserPlan } from "@/lib/plans/current";
import { ensureWelcomeSent } from "@/lib/email/welcome";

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
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: "auth_failed" };
  }
  // Stamp the readable signed-in flag alongside the (httpOnly) session cookie so
  // the header is correct the instant the redirect lands (finding 1). Stamp the
  // plan too (Phase 1) so the Pro tag / Admin link paint immediately, not one
  // navigation late.
  await stampAuthFlag(true);
  if (data.user) {
    await stampPlanFlag(await getUserPlan(supabase, data.user.id));
    // FIXES6: the robust welcome trigger. A confirmed user reaches their first
    // authenticated session here whenever the confirmation callback's PKCE
    // exchange failed (link opened outside the signup browser, or a webmail
    // scanner consumed the one-time code) — the founder's exact path.
    // ensureWelcomeSent is idempotent (welcome_email marker), so this never
    // double-sends with the callback, and it logs every outcome. Awaited on the
    // service client but wrapped so it can never block or fail the sign-in.
    await ensureWelcomeSent(createServiceClient(), data.user.id, data.user.email ?? email, null).catch(() => {});
  }
  redirect(sanitizeNext(next));
}
