import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { stampAuthFlag, stampPlanFlag } from "@/lib/auth/auth-cookie-server";
import { getUserPlan } from "@/lib/plans/current";
import { hasCompletedOnboardingConsent } from "@/lib/consent/write";
import { render as renderWelcome } from "@/lib/email/templates/welcome";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";

async function profileExistsFor(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", userId)
    .maybeSingle();
  return !!data;
}

/**
 * Send the welcome email DIRECTLY — no self-HTTP-POST to /api/email/send.
 *
 * The old path fired a `fetch(${origin}/api/email/send)` from inside the Worker
 * and swallowed every error in an empty `.catch()`. On Cloudflare Workers a
 * loopback subrequest to the Worker's own hostname can fail outright, and a
 * missing INTERNAL_API_SECRET made it return before sending — either way, no
 * email and no log. That is why the welcome email survived two sessions unfixed
 * (INVOICE 0.5 / 3.2). Now we render + send() in-process and RETURN the outcome
 * so the caller records the at-most-once marker only on success (a failure logs
 * loudly and retries on the next sign-in). send() never throws (I4).
 */
async function sendWelcomeEmail(
  origin: string,
  to: string,
  name: string | null,
): Promise<boolean> {
  const { subject, html } = renderWelcome({ brand: brand.name, appUrl: origin, name, email: to });
  const result = await send({ to, subject, html, template: "welcome" });
  return result.success;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const otpType = url.searchParams.get("type"); // signup | email | recovery | …
  const next = url.searchParams.get("next");
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? url.origin;

  // A confirmation link always carries a credential (PKCE `code` or `token_hash`).
  // Its presence means the email was verified by Supabase, so any failure below
  // is "please sign in", never an alarming auth error (BUG 2).
  const confirmationContext = !!(code || tokenHash);

  if (!confirmationContext) {
    // Bare hit with no credential — a genuine failure, handled calmly downstream.
    return NextResponse.redirect(
      new URL(
        decideCallbackRedirect({
          code: null,
          next,
          exchangeOk: false,
          profileExists: false,
          confirmationContext: false,
        }),
        origin,
      ),
    );
  }

  const supabase = await createClient();

  let exchangeOk = true;
  let userId: string | null = null;
  let userEmail: string | null = null;
  let userName: string | null = null;
  try {
    // Two supported shapes: the PKCE `code` flow (default) and the
    // `token_hash`+`type` OTP flow (if the email template uses {{ .TokenHash }}).
    const { data, error } = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({
          type: (otpType as EmailOtpType) || "signup",
          token_hash: tokenHash!,
        });
    if (error) {
      exchangeOk = false;
    } else {
      userId = data.user?.id ?? null;
      userEmail = data.user?.email ?? null;
      userName =
        (data.user?.user_metadata?.full_name as string | undefined) ??
        (data.user?.user_metadata?.name as string | undefined) ??
        null;
    }
  } catch {
    exchangeOk = false;
  }

  // New vs returning: the profiles trigger may lag slightly — retry once.
  let profileExists = false;
  if (exchangeOk && userId) {
    profileExists = await profileExistsFor(supabase, userId);
    if (!profileExists) {
      await new Promise((r) => setTimeout(r, 500));
      profileExists = await profileExistsFor(supabase, userId);
    }
  }

  // The consent screen is shown FIRST for anyone who has not recorded their
  // onboarding consent (finding G / Phase 5) — the real signal, not the
  // profile-exists proxy that the retry above makes true for a new user.
  let consentComplete = false;
  if (exchangeOk && userId) {
    consentComplete = await hasCompletedOnboardingConsent(supabase, userId);
  }

  const target = decideCallbackRedirect({
    code,
    next,
    exchangeOk,
    profileExists,
    consentComplete,
    confirmationContext,
  });

  // Welcome email (finding C). Guarded on an append-only audit_log marker so a
  // second confirmation/login can never re-send. The marker is recorded ONLY
  // AFTER a successful send: the previous fire-and-forget path recorded it
  // BEFORE firing, so the one swallowed failure permanently blocked a retry and
  // the email never arrived. Now a failure logs loudly and leaves no marker, so
  // the next sign-in tries again. A duplicate welcome is far better than none.
  if (exchangeOk && userId && userEmail) {
    const { data: already } = await supabase
      .from("audit_log")
      .select("id")
      .eq("user_id", userId)
      .eq("action", "welcome_email")
      .limit(1);
    if (!already || already.length === 0) {
      const sent = await sendWelcomeEmail(origin, userEmail, userName);
      if (sent) {
        await supabase.from("audit_log").insert({
          user_id: userId,
          action: "welcome_email",
          table_name: "profiles",
          target_id: userId,
        });
        console.log(`[auth/callback] welcome email sent user=${userId}`);
      } else {
        // No marker → the next sign-in retries. Loud so `wrangler tail` shows it.
        console.error(`[auth/callback] welcome email FAILED user=${userId} — will retry on next sign-in`);
      }
    }
  }

  // A successful exchange established a session — stamp the readable signed-in
  // flag so the header is correct immediately (finding 1), and the plan flag so
  // the Pro tag / Admin link paint immediately (Phase 1).
  if (exchangeOk && userId) {
    await stampAuthFlag(true);
    await stampPlanFlag(await getUserPlan(supabase, userId));
  }

  return NextResponse.redirect(new URL(target, origin));
}
