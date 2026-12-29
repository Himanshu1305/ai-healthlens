/**
 * lib/plans/current.ts — read the current user's plan + entitlements.
 *
 * A thin server helper so pages/routes don't duplicate the profile read. Every
 * gate resolves through `lib/entitlements.ts` (never an inline `plan === 'pro'`).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { effectiveEntitlementsFor, type Entitlements } from "@/lib/entitlements";

/** The plan string for a user, defaulting to 'free' (fails closed). */
export async function getUserPlan(
  client: SupabaseClient,
  userId: string,
): Promise<string> {
  const { data } = await client
    .from("profiles")
    .select("plan")
    .eq("id", userId)
    .single();
  return data?.plan ?? "free";
}

/** The resolved entitlements for a user. */
export async function getUserEntitlements(
  client: SupabaseClient,
  userId: string,
): Promise<Entitlements> {
  return effectiveEntitlementsFor(await getUserPlan(client, userId));
}
