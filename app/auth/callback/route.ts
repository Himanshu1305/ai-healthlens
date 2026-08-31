import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { stampAuthFlag, stampPlanFlag } from "@/lib/auth/auth-cookie-server";
import { getUserPlan } from "@/lib/plans/current";
import { hasCompletedOnboardingConsent } from "@/lib/consent/write";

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

/** Fire-and-forget welcome email (do not await in the redirect path). */
function fireWelcomeEmail(origin: string, to: string, name: string | null) {
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret || !to) return;
  void fetch(`${origin}/api/email/send`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-secret": secret,
    },
    body: JSON.stringify({
      template: "welcome",
      to,
      data: { name, appUrl: origin },
    }),
  }).catch(() => {
    /* email is best-effort; never block auth */
  });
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

  // Welcome email (finding C). It NEVER arrived because it was gated on
  // `!profileExists` — but the retry above WAITS for the profile trigger, so for
  // a new user profileExists is already true and the welcome was skipped. Send it
  // once per user instead, guarded on an append-only audit_log marker so a second
  // confirmation/login can never re-send. Recorded before firing (at-most-once —
  // a best-effort welcome must never be sent twice).
  if (exchangeOk && userId && userEmail) {
    const { data: already } = await supabase
      .from("audit_log")
      .select("id")
      .eq("user_id", userId)
      .eq("action", "welcome_email")
      .limit(1);
    if (!already || already.length === 0) {
      await supabase.from("audit_log").insert({
        user_id: userId,
        action: "welcome_email",
        table_name: "profiles",
        target_id: userId,
      });
      fireWelcomeEmail(origin, userEmail, userName);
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
