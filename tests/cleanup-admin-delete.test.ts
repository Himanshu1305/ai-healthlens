/**
 * tests/cleanup-admin-delete.test.ts — CLEANUP Task 2: admin Delete User.
 * The guard (C3 no self-delete), the cascade + audit (C2/C5), and the UI gates
 * (C4 confirmation, absent on own row, subscription warning + second ack).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { canAdminDelete, adminDeleteUser } from "@/lib/admin/delete";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

function fakeService() {
  const audits: Record<string, unknown>[] = [];
  const state = { deletedUserId: null as string | null };
  const svc = {
    from: () => ({ insert: async (row: Record<string, unknown>) => { audits.push(row); return { error: null }; } }),
    auth: { admin: { deleteUser: async (id: string) => { state.deletedUserId = id; return { error: null }; } } },
  } as never;
  return { svc, audits, state };
}

describe("Task 2 — the guard: an admin can never delete themselves (C3)", () => {
  it("self-deletion is refused", () => {
    expect(canAdminDelete("admin1", "admin1")).toEqual({ ok: false, reason: "self" });
  });
  it("an empty target is refused", () => {
    expect(canAdminDelete("admin1", "")).toEqual({ ok: false, reason: "no_target" });
  });
  it("deleting another user is allowed", () => {
    expect(canAdminDelete("admin1", "user2")).toEqual({ ok: true });
  });
});

describe("Task 2 — adminDeleteUser runs the cascade + writes the audit (C2/C5)", () => {
  it("deletes the target user and writes an admin_delete_user audit with the email", async () => {
    const { svc, audits, state } = fakeService();
    const res = await adminDeleteUser(svc, { adminId: "admin1", targetUserId: "user2", targetEmail: "u2@example.com" });
    expect(res.ok).toBe(true);
    expect(state.deletedUserId).toBe("user2"); // the self-deletion cascade (deleteAccount → auth.admin.deleteUser)
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ action: "admin_delete_user", user_id: "admin1", target_id: "user2" });
    expect((audits[0].metadata as { deleted_email: string }).deleted_email).toBe("u2@example.com");
  });

  it("refuses self-deletion WITHOUT touching the auth API (C3)", async () => {
    const { svc, audits, state } = fakeService();
    const res = await adminDeleteUser(svc, { adminId: "admin1", targetUserId: "admin1", targetEmail: "a@example.com" });
    expect(res).toEqual({ ok: false, error: "self" });
    expect(state.deletedUserId).toBeNull(); // never called
    expect(audits).toHaveLength(0);
  });

  it("edge — deleting a user with zero reports still succeeds (cascade is a no-op)", async () => {
    const { svc, state } = fakeService();
    const res = await adminDeleteUser(svc, { adminId: "admin1", targetUserId: "empty-user", targetEmail: "e@x.com" });
    expect(res.ok).toBe(true);
    expect(state.deletedUserId).toBe("empty-user");
  });
});

describe("Task 2 — the server action gates admin-only + requires confirmation", () => {
  const actions = read("app/admin/actions.ts");
  it("deleteUserAction requires an admin (requireAdminUser) and a confirmation", () => {
    expect(actions).toMatch(/export async function deleteUserAction[\s\S]*?requireAdminUser/);
    expect(actions).toMatch(/deleteUserAction[\s\S]*?confirm.*=== "true"/);
    expect(actions).toMatch(/adminDeleteUser\(service, \{ adminId: admin\.id/);
  });
});

describe("Task 2 — the UI: confirmation, own-row absence, subscription warning (C3/C4)", () => {
  const ctrl = read("components/AdminDeleteControl.tsx");
  it("the Delete button is ABSENT on the admin's own row (C3 — absence, not hidden)", () => {
    expect(ctrl).toMatch(/if \(isSelf\) \{[\s\S]*?data-testid="delete-self-absent"/);
    // The delete-user button only renders when not self.
    expect(ctrl).toMatch(/data-testid="delete-user"/);
  });
  it("deletion requires confirmation (C4) and the copy names the email + invoice retention", () => {
    expect(ctrl).toMatch(/data-testid="delete-confirm"/);
    expect(ctrl).toMatch(/Invoices are retained for tax compliance/);
    expect(ctrl).toMatch(/data-testid="delete-confirm-yes"/);
    expect(ctrl).toMatch(/data-testid="delete-cancel"/);
  });
  it("a subscription-managed user shows the Razorpay warning + a SECOND ack that gates confirm", () => {
    expect(ctrl).toMatch(/data-testid="delete-subscription-warning"/);
    expect(ctrl).toMatch(/does not cancel it — cancel the subscription in Razorpay first/);
    expect(ctrl).toMatch(/confirmDisabled = subscriptionManaged && !ack/);
    expect(ctrl).toMatch(/disabled=\{confirmDisabled\}/);
  });
});
