/**
 * lib/admin/delete.ts — admin "Delete User" logic (CLEANUP Task 2). Runs the SAME
 * cascade as self-deletion (lib/settings/account.deleteAccount — reports, params,
 * analyses, consents, family go; invoices + payments survive via ON DELETE SET
 * NULL, C2), and writes an audit_log entry (C5). An admin can NEVER delete
 * themselves (C3). The pure guard is unit-tested; the async runner is exercised
 * against a fake service client.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteAccount } from "@/lib/settings/account";

export type AdminDeleteReason = "self" | "no_target";
export interface AdminDeleteGuard {
  ok: boolean;
  reason?: AdminDeleteReason;
}

/** Pure guard: an admin may delete any user EXCEPT themselves (C3). */
export function canAdminDelete(adminId: string, targetUserId: string): AdminDeleteGuard {
  if (!targetUserId) return { ok: false, reason: "no_target" };
  if (adminId === targetUserId) return { ok: false, reason: "self" };
  return { ok: true };
}

export interface AdminDeleteInput {
  adminId: string;
  targetUserId: string;
  targetEmail: string;
}
export interface AdminDeleteResult {
  ok: boolean;
  error?: AdminDeleteReason | "delete_failed";
}

/**
 * Delete a user as an admin. Records the audit_log entry (admin id, deleted user
 * id + email, timestamp) BEFORE the cascade so it survives the deletion, then runs
 * the self-deletion cascade. Never deletes the admin themselves.
 */
export async function adminDeleteUser(
  service: SupabaseClient,
  input: AdminDeleteInput,
): Promise<AdminDeleteResult> {
  const guard = canAdminDelete(input.adminId, input.targetUserId);
  if (!guard.ok) return { ok: false, error: guard.reason };

  // C5: audit BEFORE the cascade (we still hold the email; the row survives).
  await service.from("audit_log").insert({
    user_id: input.adminId,
    action: "admin_delete_user",
    table_name: "profiles",
    target_id: input.targetUserId,
    metadata: { deleted_user_id: input.targetUserId, deleted_email: input.targetEmail },
  });

  try {
    await deleteAccount(service, input.targetUserId); // same cascade as self-deletion (C2)
  } catch {
    return { ok: false, error: "delete_failed" };
  }
  return { ok: true };
}
