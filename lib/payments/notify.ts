/**
 * lib/payments/notify.ts — subscription lifecycle emails (activation, cancelled,
 * halted). Phase 5 introduces the seam; Phase 7 fills in the templates. Every
 * send is fire-and-forget — a failure never changes the DB state.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

async function emailForUser(service: SupabaseClient, userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const { data } = await service.auth.admin.getUserById(userId);
  return data?.user?.email ?? null;
}

/** Subscription activated — welcome + what Pro unlocks. (Template: Phase 7.) */
export async function notifySubscriptionActivated(
  service: SupabaseClient,
  userId: string | null,
): Promise<void> {
  const to = await emailForUser(service, userId);
  console.log(`[notify] subscription.activated → ${to ? "queued" : "no-recipient"}`);
}

/** Subscription cancelled — confirms the date access ends. (Template: Phase 7.) */
export async function notifySubscriptionCancelled(
  service: SupabaseClient,
  userId: string | null,
  endsOn: string | null,
): Promise<void> {
  const to = await emailForUser(service, userId);
  console.log(
    `[notify] subscription.cancelled ends=${endsOn ?? "?"} → ${to ? "queued" : "no-recipient"}`,
  );
}

/** Subscription halted — a payment failed; calm, one link to fix. (Template: Phase 7.) */
export async function notifySubscriptionHalted(
  service: SupabaseClient,
  userId: string | null,
): Promise<void> {
  const to = await emailForUser(service, userId);
  console.log(`[notify] subscription.halted → ${to ? "queued" : "no-recipient"}`);
}
