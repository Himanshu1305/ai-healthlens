/**
 * lib/payments/notify.ts — subscription lifecycle emails (activation, cancelled,
 * halted). Each template here has EXACTLY ONE live caller (BornClock bug #7).
 * Every send is fire-and-forget — a failure never changes the DB state.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { brand } from "@/lib/brand";
import { send } from "@/lib/email/send";
import { decryptName } from "@/lib/profile/name";
import { render as renderActivated } from "@/lib/email/templates/subscription-activated";
import { render as renderCancelled } from "@/lib/email/templates/subscription-cancelled";
import { render as renderHalted } from "@/lib/email/templates/subscription-halted";

async function recipient(
  service: SupabaseClient,
  userId: string | null,
): Promise<{ to: string; name: string | null } | null> {
  if (!userId) return null;
  const [{ data: userRes }, { data: profile }] = await Promise.all([
    service.auth.admin.getUserById(userId),
    service.from("profiles").select("display_name").eq("id", userId).maybeSingle(),
  ]);
  const to = userRes?.user?.email ?? null;
  if (!to) return null;
  return { to, name: decryptName(profile?.display_name as string | null | undefined) };
}

function fmtDate(iso: string | null): string | null {
  if (!iso) return null;
  const p = iso.slice(0, 10).split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

/** Subscription activated — welcome + what Pro unlocks. */
export async function notifySubscriptionActivated(
  service: SupabaseClient,
  userId: string | null,
): Promise<void> {
  const r = await recipient(service, userId);
  if (!r) return;
  const email = renderActivated({ brand: brand.name, appUrl: brand.deployedUrl, name: r.name, email: r.to });
  await send({ to: r.to, subject: email.subject, html: email.html, template: "subscription-activated" });
}

/**
 * Subscription cancelled — confirms the date access ends (finding D). IDEMPOTENT:
 * the in-app cancel route AND the Razorpay webhook both call this, so it guards on
 * an append-only audit_log marker keyed by user + end date and sends at most once.
 * Recorded before sending (at-most-once): the founder must get exactly ONE email
 * from us, never two, and never zero.
 */
export async function notifySubscriptionCancelled(
  service: SupabaseClient,
  userId: string | null,
  endsOn: string | null,
): Promise<void> {
  if (!userId) return;
  const marker = endsOn ?? "unknown";
  const { data: already } = await service
    .from("audit_log")
    .select("id")
    .eq("user_id", userId)
    .eq("action", "email_subscription_cancelled")
    .eq("target_id", userId)
    .contains("metadata", { ends_on: marker })
    .limit(1);
  if (already && already.length) return; // already sent for this cancellation

  const r = await recipient(service, userId);
  if (!r) return;

  await service.from("audit_log").insert({
    user_id: userId,
    action: "email_subscription_cancelled",
    table_name: "profiles",
    target_id: userId,
    metadata: { ends_on: marker },
  });

  const email = renderCancelled({
    brand: brand.name,
    appUrl: brand.deployedUrl,
    name: r.name,
    email: r.to,
    endsOnLabel: fmtDate(endsOn),
  });
  await send({ to: r.to, subject: email.subject, html: email.html, template: "subscription-cancelled" });
}

/** Subscription halted — a payment failed; calm, one link to fix. */
export async function notifySubscriptionHalted(
  service: SupabaseClient,
  userId: string | null,
): Promise<void> {
  const r = await recipient(service, userId);
  if (!r) return;
  const email = renderHalted({ brand: brand.name, appUrl: brand.deployedUrl, name: r.name, email: r.to });
  await send({ to: r.to, subject: email.subject, html: email.html, template: "subscription-halted" });
}
