/** lib/settings/account.ts — account deletion (two-step, cascade). */
import type { SupabaseClient } from "@supabase/supabase-js";

/** The confirmation must be exactly "DELETE" (case-sensitive). */
export function isDeleteConfirmed(text: string): boolean {
  return text === "DELETE";
}

/**
 * Delete the auth user, which cascades to profiles and all user data
 * (reports, report_parameters, analyses, user_consents, family_members, …).
 * Requires a service-role client.
 */
export async function deleteAccount(
  admin: SupabaseClient,
  userId: string,
): Promise<void> {
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}
