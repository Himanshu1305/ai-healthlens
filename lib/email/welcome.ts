/**
 * lib/email/welcome.ts — the ONE place the welcome email is sent.
 *
 * FIXES6 — live evidence (wrangler tail + DB) proved the welcome was never
 * REACHED: `welcome_email` markers were empty for every recent user and no
 * `[email]` line ever logged, even though INVOICE's direct-send fix was live.
 * The cause: the welcome fired only inside the confirmation callback's
 * `exchangeCodeForSession` branch, and PKCE makes that branch silently fail when
 * the confirmation link opens outside the signup browser or a webmail scanner
 * consumes the one-time `?code=`. The user then signs in by password — a path
 * that never touched the callback — so nothing sent and nothing logged.
 *
 * The fix is twofold: (1) this helper is idempotent and logs on EVERY path
 * (sent / failed / skipped), so a skip is never indistinguishable from a silent
 * failure; (2) it is called from BOTH the confirmation callback AND the login
 * action, so any route to a first authenticated session delivers it exactly once
 * (guarded by the append-only `welcome_email` audit marker).
 *
 * NEVER throws — auth and login must never break because of an email.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { render as renderWelcome } from "@/lib/email/templates/welcome";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";
import { decryptName } from "@/lib/profile/name";

export type WelcomeOutcome = "sent" | "skipped" | "failed" | "error";

/**
 * Send the welcome email at most once per user. `service` must be able to read
 * and insert `audit_log` (use the service-role client). Logs its outcome with the
 * greppable `[welcome]` prefix and returns it.
 */
export async function ensureWelcomeSent(
  service: SupabaseClient,
  userId: string,
  email: string | null,
  name: string | null,
  origin?: string,
): Promise<WelcomeOutcome> {
  try {
    if (!email) {
      console.error(`[welcome] no email for user=${userId} — cannot send`);
      return "error";
    }

    // At-most-once: an append-only marker per user.
    const { data: already } = await service
      .from("audit_log")
      .select("id")
      .eq("user_id", userId)
      .eq("action", "welcome_email")
      .limit(1);
    if (already && already.length) {
      console.log(`[welcome] skip already-sent user=${userId}`);
      return "skipped";
    }

    // A nicer greeting on paths that don't carry the name (e.g. login): resolve
    // it from the profile. Best-effort — the template falls back to the email.
    let resolvedName = name;
    if (!resolvedName) {
      const { data: profile } = await service
        .from("profiles")
        .select("display_name")
        .eq("id", userId)
        .maybeSingle();
      resolvedName = decryptName((profile as { display_name?: string | null } | null)?.display_name);
    }

    const { subject, html } = renderWelcome({
      brand: brand.name,
      appUrl: origin ?? brand.deployedUrl,
      name: resolvedName,
      email,
    });
    const result = await send({ to: email, subject, html, template: "welcome" });

    if (result.success) {
      // Marker recorded ONLY after a successful send, so a transient failure
      // retries on the next authenticated entry rather than being blocked forever.
      await service.from("audit_log").insert({
        user_id: userId,
        action: "welcome_email",
        table_name: "profiles",
        target_id: userId,
      });
      console.log(`[welcome] sent user=${userId}`);
      return "sent";
    }
    console.error(`[welcome] send FAILED user=${userId} — no marker, will retry on next sign-in`);
    return "failed";
  } catch (err) {
    // Never let an email break auth/login.
    console.error(`[welcome] error user=${userId}: ${(err as Error)?.message}`);
    return "error";
  }
}
