/**
 * lib/payments/cancellation.ts — what the billing settings surface should show,
 * and the cancel decision. Pure, so it is unit-testable.
 *
 * Rules:
 *   - Only an active `pro` subscription (has a subscription_id, not already
 *     cancelled) can be cancelled.
 *   - A `unlimited` lifetime buyer (no subscription_id) has nothing to cancel —
 *     the offer is not shown (there is no recurring charge to stop).
 *   - A `free` user sees no cancel action.
 *   - Cancelling is "at cycle end": access CONTINUES until the paid period ends.
 */
export interface ProfileBilling {
  plan: string | null | undefined;
  subscriptionId: string | null | undefined;
  subscriptionStatus: string | null | undefined;
  currentPeriodEnd: string | null | undefined;
}

export interface CancellationSurface {
  plan: string;
  /** Show a working cancel action. */
  canCancel: boolean;
  /** Lifetime buyer — access is permanent, nothing to cancel. */
  isLifetime: boolean;
  /** Already cancelled but still inside the paid period. */
  alreadyCancelled: boolean;
  /** The date the current paid period ends (renewal or access-end), or null. */
  renewalDate: string | null;
}

const CANCELLED = new Set(["cancelled", "canceled"]);

export function cancellationSurface(p: ProfileBilling): CancellationSurface {
  const plan = (p.plan ?? "free").trim() || "free";
  const hasSub = !!p.subscriptionId;
  const status = (p.subscriptionStatus ?? "").toLowerCase();
  const alreadyCancelled = CANCELLED.has(status);
  const isLifetime = plan === "unlimited" && !hasSub;

  const canCancel = plan === "pro" && hasSub && !alreadyCancelled;

  return {
    plan,
    canCancel,
    isLifetime,
    alreadyCancelled: hasSub && alreadyCancelled,
    renewalDate: p.currentPeriodEnd ?? null,
  };
}

export interface CancelDeps {
  rzp: { cancelSubscription: (id: string, opts?: { cancelAtCycleEnd?: boolean }) => Promise<unknown> };
  setStatus: (status: string) => Promise<void>;
}

export interface CancelResult {
  status: number;
  json: Record<string, unknown>;
}

/**
 * Cancel the user's subscription at cycle end. Returns the exact date access
 * ends. Never deletes data. `profile` is the caller's current billing state.
 */
export async function handleCancel(
  userId: string | null,
  profile: ProfileBilling,
  deps: CancelDeps,
): Promise<CancelResult> {
  if (!userId) return { status: 401, json: { error: "unauthenticated" } };

  const surface = cancellationSurface(profile);
  if (surface.isLifetime) {
    return { status: 400, json: { error: "nothing_to_cancel", reason: "lifetime" } };
  }
  if (!surface.canCancel) {
    if (surface.alreadyCancelled) {
      return { status: 200, json: { ok: true, alreadyCancelled: true, endsOn: surface.renewalDate } };
    }
    return { status: 400, json: { error: "no_active_subscription" } };
  }

  // Cancel at cycle end — the user keeps what they paid for.
  await deps.rzp.cancelSubscription(profile.subscriptionId as string, { cancelAtCycleEnd: true });
  await deps.setStatus("cancelled");

  return { status: 200, json: { ok: true, endsOn: surface.renewalDate } };
}
