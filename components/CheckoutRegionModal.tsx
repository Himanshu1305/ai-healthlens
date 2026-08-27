"use client";

import { useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { INDIA_STATES } from "@/lib/invoices/india-states";
import { currencyForDeclaredRegion } from "@/lib/payments/checkout";
import { amountFor, lifetimeAmountFor } from "@/lib/payments/plans";
import { formatMinor } from "@/lib/pricing";

/**
 * CheckoutRegionModal — collects the place of supply BEFORE opening Razorpay
 * checkout, so we can issue a correct tax invoice and charge the right currency.
 *
 * CURRENCY INTEGRITY: the price shown here is derived from the DECLARED region
 * (country), and re-renders the moment the country changes — so the user never
 * sees one price and is charged another. The server independently derives the
 * same currency/plan at checkout creation (it never trusts a client currency).
 *
 * The Razorpay script is loaded lazily, only on submit — the pricing page stays
 * clean (no external script on mount, no console noise).
 */

export type CheckoutProduct =
  | { kind: "subscription"; label: string }
  | { kind: "lifetime"; label: string };

interface RazorpayOpenData {
  keyId: string;
  subscriptionId?: string;
  orderId?: string;
  amount?: number;
  currency?: string;
  preferredMethod?: "upi";
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function CheckoutRegionModal({
  product,
  initialCountry,
  onClose,
}: {
  product: CheckoutProduct;
  initialCountry: string | null;
  onClose: () => void;
}) {
  const [country, setCountry] = useState(initialCountry || "IN");
  const [stateCode, setStateCode] = useState("");
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const currency = currencyForDeclaredRegion(country);
  const amount =
    product.kind === "lifetime"
      ? lifetimeAmountFor(currency)
      : amountFor(currency, cycle);

  async function openRazorpay(data: RazorpayOpenData) {
    const ok = await loadRazorpay();
    if (!ok || !window.Razorpay) {
      setError("unavailable");
      setLoading(false);
      return;
    }
    const opts: Record<string, unknown> = {
      key: data.keyId,
      name: "ReadMyReport",
      description: product.label,
      // For INR subscriptions we preselect UPI so the mandate registers on the
      // UPI Autopay rail (BornClock bug #6 — explicit in code, not dashboard).
      prefill: data.preferredMethod === "upi" ? { method: "upi" } : {},
      theme: { color: "#1F6B4A" },
      handler: async (resp: Record<string, string>) => {
        // The server verifies the HMAC and grants the plan — the client only
        // forwards Razorpay's callback (M-2: the server decides, always).
        await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ product: product.kind, ...resp }),
        });
        window.location.href = "/dashboard?welcome=1";
      },
    };
    if (data.subscriptionId) opts.subscription_id = data.subscriptionId;
    if (data.orderId) {
      opts.order_id = data.orderId;
      opts.amount = data.amount;
      opts.currency = data.currency;
    }
    new window.Razorpay(opts).open();
  }

  async function submit() {
    setError(null);
    if (!country) {
      setError("country");
      return;
    }
    if (country === "IN" && !stateCode) {
      setError("state");
      return;
    }
    setLoading(true);
    try {
      const endpoint =
        product.kind === "lifetime" ? "/api/checkout/lifetime" : "/api/checkout/subscription";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cycle,
          country,
          stateCode: country === "IN" ? stateCode : null,
        }),
      });
      if (res.status === 401) {
        window.location.href = `/signup?plan=${product.kind === "lifetime" ? "lifetime" : "pro"}`;
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError("sold_out");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError("unavailable");
        setLoading(false);
        return;
      }
      await openRazorpay(data as RazorpayOpenData);
    } catch {
      setError("unavailable");
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm your billing region"
      data-testid="region-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-1 font-serif text-xl font-semibold text-ink">
          {product.label}
        </h2>
        <p className="mb-5 text-sm text-muted">
          We need your billing region to charge the right currency and send you a
          correct tax invoice. You can change it before you pay.
        </p>

        {product.kind === "subscription" && (
          <div className="mb-4 flex gap-2" data-testid="region-cycle">
            {(["monthly", "annual"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-pressed={cycle === c}
                data-testid={`region-cycle-${c}`}
                className={
                  "rounded-full border px-3 py-1 text-sm " +
                  (cycle === c
                    ? "border-brand bg-brand/10 text-brand"
                    : "border-hairline text-muted")
                }
              >
                {c === "monthly" ? "Monthly" : "Annual"}
              </button>
            ))}
          </div>
        )}

        <label className="mb-1 block text-sm font-medium text-ink" htmlFor="region-country">
          Country
        </label>
        <select
          id="region-country"
          data-testid="region-country"
          value={country}
          onChange={(e) => {
            setCountry(e.target.value);
            setError(null);
          }}
          className="mb-4 w-full rounded-md border border-hairline bg-paper px-3 py-2 text-sm text-ink"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>

        {country === "IN" && (
          <>
            <label className="mb-1 block text-sm font-medium text-ink" htmlFor="region-state">
              State (for your GST invoice)
            </label>
            <select
              id="region-state"
              data-testid="region-state"
              value={stateCode}
              onChange={(e) => {
                setStateCode(e.target.value);
                setError(null);
              }}
              className="mb-4 w-full rounded-md border border-hairline bg-paper px-3 py-2 text-sm text-ink"
            >
              <option value="">Select your state…</option>
              {INDIA_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name}
                </option>
              ))}
            </select>
          </>
        )}

        <p className="mb-4 text-sm text-ink">
          You&apos;ll pay{" "}
          <span className="font-semibold tabular-nums" data-testid="region-amount">
            {formatMinor(currency, amount)}
          </span>
          {product.kind === "subscription" ? (cycle === "monthly" ? " / month" : " / year") : " once"}.
        </p>

        {error === "state" && (
          <p className="mb-3 text-sm text-status-warn" data-testid="region-error">
            Please choose your state so we can issue a correct tax invoice.
          </p>
        )}
        {error === "sold_out" && (
          <p className="mb-3 text-sm text-muted" data-testid="region-error">
            The founding lifetime seats are all taken. Pro is still available.
          </p>
        )}
        {(error === "unavailable" || error === "country") && (
          <p className="mb-3 text-sm text-status-warn" data-testid="region-error">
            We couldn&apos;t start checkout just now. Please try again in a moment.
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-md border border-hairline px-4 py-2 text-sm font-medium text-ink hover:bg-paper"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={loading}
            data-testid="region-submit"
            className="flex-1 rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Starting…" : "Continue to payment"}
          </button>
        </div>
      </div>
    </div>
  );
}
