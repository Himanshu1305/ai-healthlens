"use client";

import { useState } from "react";

/**
 * CancelSubscription — a calm, TWO-STEP cancel control. Cancelling by accident
 * should be hard, so the destructive action is behind an explicit confirm step.
 * No guilt, no retention plea, no dark pattern.
 */
export function CancelSubscription({ renewalDate }: { renewalDate: string | null }) {
  const [step, setStep] = useState<"idle" | "confirm" | "done" | "error">("idle");
  const [endsOn, setEndsOn] = useState<string | null>(renewalDate);
  const [loading, setLoading] = useState(false);

  function fmt(iso: string | null): string {
    if (!iso) return "the end of your current period";
    const p = iso.slice(0, 10).split("-");
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
  }

  async function confirmCancel() {
    setLoading(true);
    try {
      const res = await fetch("/api/subscription/cancel", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setEndsOn((data.endsOn as string | null) ?? renewalDate);
        setStep("done");
      } else {
        setStep("error");
      }
    } catch {
      setStep("error");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done") {
    return (
      <p className="text-sm text-ink" data-testid="cancel-done">
        Your subscription is cancelled. You keep Pro access until{" "}
        <strong>{fmt(endsOn)}</strong>, then your account returns to the free plan.
        Nothing you&apos;ve saved is deleted.
      </p>
    );
  }

  return (
    <div data-testid="cancel-subscription">
      {step === "idle" && (
        <button
          type="button"
          onClick={() => setStep("confirm")}
          data-testid="cancel-start"
          className="rounded-md border border-hairline px-4 py-2 text-sm font-medium text-ink hover:bg-paper"
        >
          Cancel subscription
        </button>
      )}

      {step === "confirm" && (
        <div className="rounded-lg border border-hairline bg-paper p-4">
          <p className="mb-3 text-sm text-ink">
            You&apos;ll keep Pro access until <strong>{fmt(renewalDate)}</strong> — the
            end of the period you&apos;ve already paid for. After that your account
            returns to the free plan. Your reports, family profiles and invoices are
            never deleted.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep("idle")}
              className="flex-1 rounded-md border border-hairline px-4 py-2 text-sm font-medium text-ink hover:bg-surface"
            >
              Keep my subscription
            </button>
            <button
              type="button"
              onClick={confirmCancel}
              disabled={loading}
              data-testid="cancel-confirm"
              className="flex-1 rounded-md border border-status-warn px-4 py-2 text-sm font-medium text-status-warn hover:bg-status-warn/5 disabled:opacity-60"
            >
              {loading ? "Cancelling…" : "Yes, cancel"}
            </button>
          </div>
        </div>
      )}

      {step === "error" && (
        <p className="text-sm text-status-warn" data-testid="cancel-error">
          We couldn&apos;t cancel just now. Please try again in a moment.
        </p>
      )}
    </div>
  );
}
