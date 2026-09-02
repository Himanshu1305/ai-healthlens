"use client";

import { useState } from "react";
import { deleteUserAction } from "@/app/admin/actions";

/**
 * AdminDeleteControl — Delete User on an admin row (CLEANUP Task 2), following the
 * AdminPlanControl pattern. Confirmation is required (C4). The button is ABSENT on
 * the admin's own row (C3). A subscription-managed user shows a Razorpay warning
 * and needs a SECOND acknowledgment before the Confirm button enables — one
 * confirmation is not enough. Ink, never red (red is reserved for medical values).
 */
export function AdminDeleteControl({
  userId,
  email,
  isSelf,
  subscriptionManaged,
}: {
  userId: string;
  email: string;
  isSelf: boolean;
  subscriptionManaged: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [ack, setAck] = useState(false);

  // C3 — an admin can never delete themselves: no button at all on their own row.
  if (isSelf) {
    return (
      <span className="text-xs text-muted" data-testid="delete-self-absent">
        —
      </span>
    );
  }

  if (!confirming) {
    return (
      <button
        type="button"
        data-testid="delete-user"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-9 items-center rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-ink/40"
      >
        Delete
      </button>
    );
  }

  const confirmDisabled = subscriptionManaged && !ack;

  return (
    <div className="max-w-xs space-y-2" data-testid="delete-confirm">
      <p className="text-xs text-ink">
        Delete <strong>{email}</strong>? This removes all their reports, results and
        account data. Invoices are retained for tax compliance.
      </p>
      {subscriptionManaged && (
        <label className="flex items-start gap-2 rounded-md border border-status-warn/40 bg-status-warn/5 p-2 text-xs text-ink" data-testid="delete-subscription-warning">
          <input
            type="checkbox"
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
            data-testid="delete-ack"
            className="size-4 shrink-0 translate-y-0.5"
          />
          <span>
            This user has an active Razorpay subscription. Deleting their account
            does not cancel it — cancel the subscription in Razorpay first. Tick to
            confirm you understand.
          </span>
        </label>
      )}
      <div className="flex items-center gap-2">
        <form action={deleteUserAction}>
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="confirm" value="true" />
          <button
            type="submit"
            data-testid="delete-confirm-yes"
            disabled={confirmDisabled}
            className="inline-flex min-h-9 items-center rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90 disabled:opacity-40"
          >
            Confirm delete
          </button>
        </form>
        <button
          type="button"
          data-testid="delete-cancel"
          onClick={() => {
            setConfirming(false);
            setAck(false);
          }}
          className="text-xs text-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
