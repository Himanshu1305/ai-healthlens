import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { stampAuthFlag, stampPlanFlag } from "@/lib/auth/auth-cookie-server";
import { getUserPlan } from "@/lib/plans/current";
import { hasCompletedOnboardingConsent } from "@/lib/consent/write";
import { ensureWelcomeSent } from "@/lib/email/welcome";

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

  // Welcome email (findings A). The confirmation callback is the PRIMARY trigger,
  // but FIXES6 proved it is not sufficient on its own: PKCE makes the exchange
  // silently fail when the confirmation link opens outside the signup browser (or
  // a webmail scanner eats the one-time code), so `exchangeOk` is false and this
  // block was skipped with NO log. ensureWelcomeSent is idempotent and also runs
  // from the login action, so the email still arrives on the user's first
  // password sign-in. Here we log the skip so the absence is never silent again.
  if (exchangeOk && userId && userEmail) {
    const service = createServiceClient();
    await ensureWelcomeSent(service, userId, userEmail, userName, origin);
  } else if (confirmationContext) {
    console.log(
      `[welcome] confirmation callback obtained no session (exchangeOk=${exchangeOk}) — deferred to first login`,
    );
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
