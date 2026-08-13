/** lib/billing/waitlist.ts — payment waitlist (payments wired in Day 4). */
import type { SupabaseClient } from "@supabase/supabase-js";

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

/** Idempotent (unique on email+plan); duplicate submits are no-ops. */
export async function addToWaitlist(
  supabase: SupabaseClient,
  email: string,
  plan: string,
  userId: string | null = null,
): Promise<void> {
  const { error } = await supabase
    .from("waitlist")
    .upsert(
      { user_id: userId, email, plan },
      { onConflict: "email,plan", ignoreDuplicates: true },
    );
  if (error) throw error;
}
