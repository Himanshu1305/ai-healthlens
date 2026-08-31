"use client";

import { useState } from "react";
import { setUserPlanAction } from "@/app/admin/actions";

/**
 * AdminPlanControl — grant/revoke Pro on a user row (Phase 6.3), with a required
 * confirmation step (a mis-click must not change someone's plan). It states, in
 * the UI, that this is a MANUAL grant separate from Razorpay billing. Uses ink,
 * NEVER red — red is reserved for critical medical values, never an admin action.
 */
export function AdminPlanControl({
  userId,
  canGrant,
  canRevoke,
  subscriptionManaged,
}: {
  userId: string;
  canGrant: boolean;
  canRevoke: boolean;
  subscriptionManaged: boolean;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!canGrant && !canRevoke) {
    return (
      <span className="text-xs text-muted" data-testid="plan-locked">
        {subscriptionManaged ? "Subscription-managed" : "—"}
      </span>
    );
  }

  const change = canGrant ? "grant_pro" : "revoke_free";
  const label = canGrant ? "Grant Pro" : "Revoke Pro";

  if (!confirming) {
    return (
      <button
        type="button"
        data-testid={canGrant ? "grant-pro" : "revoke-pro"}
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-9 items-center rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:border-brand/50"
      >
        {label}
      </button>
    );
  }

  return (
    <div className="space-y-2" data-testid="plan-confirm">
      <p className="max-w-xs text-xs text-muted">
        Manual grant — this does <strong>not</strong> create or cancel a Razorpay
        subscription. Confirm the plan change?
      </p>
      <div className="flex items-center gap-2">
        <form action={setUserPlanAction}>
          <input type="hidden" name="userId" value={userId} />
          <input type="hidden" name="change" value={change} />
          <input type="hidden" name="confirm" value="true" />
          <button
            type="submit"
            data-testid="plan-confirm-yes"
            className="inline-flex min-h-9 items-center rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-paper hover:opacity-90"
          >
            Confirm {label}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="text-xs text-muted hover:text-ink"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
