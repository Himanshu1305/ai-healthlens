/** lib/settings/account.ts — account deletion (two-step, cascade). */
import { removeAccountFiles } from "@/lib/storage/intake-files";
import type { SupabaseClient } from "@supabase/supabase-js";
import { brand } from "@/lib/brand";

/** The confirmation must be exactly "DELETE" (case-sensitive). */
export function isDeleteConfirmed(text: string): boolean {
  return text === "DELETE";
}

/**
 * Send the account-deleted confirmation email (Phase 7.3). Best-effort and
 * fire-and-forget: a failed email must NEVER block or reverse the deletion. Must
 * be called BEFORE deleteAccount (we still hold the address; after the redirect
 * nothing runs). No-ops when the internal secret is unset (dev/test). `fetchImpl`
 * is injectable for tests.
 */
export async function sendAccountDeletedEmail(
  to: string,
  name?: string | null,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const secret = process.env.INTERNAL_API_SECRET;
  if (!secret || !to) return;
  try {
    await fetchImpl(`${appUrl}/api/email/send`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-secret": secret },
      body: JSON.stringify({
        template: "account-deleted",
        to,
        data: { brand: brand.name, email: to, name: name ?? null },
      }),
    });
  } catch (err) {
    console.error(`[account] deletion email failed: ${(err as Error)?.message}`);
  }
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
  // Jan 2027 — remove uploaded files first (the database cascade can't reach storage).
  await removeAccountFiles(admin, userId);
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}
