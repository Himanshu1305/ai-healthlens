"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  LIFETIME_SEAT_CAP,
  formatMinor,
  type Currency,
  type BillingInterval,
} from "@/lib/pricing";
import {
  planAmountsForDisplay,
  type PlanDisplayAmounts,
} from "@/lib/payments/plans";
import {
  CheckoutRegionModal,
  type CheckoutProduct,
} from "@/components/CheckoutRegionModal";

interface Seats {
  cap: number;
  claimed: number;
  remaining: number;
}

const CURRENCIES: Currency[] = ["INR", "USD"];

/**
 * PricingPlans — the price cards + (admin-only) currency toggle + seat count.
 *
 * BUG 4/5: BOTH currencies stay in the DOM so the page is static, country-
 * independent and cacheable (Session B decision #81 avoids the edge-cache
 * currency trap), but only ONE is VISIBLE — the other is `hidden`, not a
 * visible "≈" line. The visible currency matches the detected country, resolved
 * client-side from the no-store /api/pricing-context endpoint. Only an admin/
 * unlimited user sees the switcher; everyone else sees only their currency.
 *
 * Spacing uses the margin-BOTTOM-only convention (no `mt-` utilities).
 */
export function PricingPlans() {
  const t = useTranslations("pricing");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [canToggle, setCanToggle] = useState(false);
  // undefined = still loading; null = unreadable (show no fabricated number).
  const [seats, setSeats] = useState<Seats | null | undefined>(undefined);
  const [country, setCountry] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutProduct | null>(null);
  // Finding L: monthly AND annual are first-class, visible options (a toggle),
  // not a faint sub-line. Defaults to monthly.
  const [cycle, setCycle] = useState<"monthly" | "annual">("monthly");
  // Finding G: the displayed prices come from the SAME founding/standard tables
  // checkout charges from. Seeded from the client clock so there is never a blank
  // or wrong price on first paint, then corrected to the server's authoritative,
  // window-aware value from /api/pricing-context. Never a hardcoded amount.
  const [pricing, setPricing] = useState<PlanDisplayAmounts>(() => planAmountsForDisplay());

  useEffect(() => {
    let active = true;
    fetch("/api/pricing-context")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.currency === "INR" || d.currency === "USD") setCurrency(d.currency);
        if (typeof d.country === "string") setCountry(d.country);
        setCanToggle(d.canToggleCurrency === true);
        setSeats((d.seats as Seats | null) ?? null);
        if (d.amounts && typeof d.founding === "boolean" && d.annualSavingsPercent) {
          setPricing({ founding: d.founding, amounts: d.amounts, annualSavingsPercent: d.annualSavingsPercent });
        }
      })
      .catch(() => {
        if (active) setSeats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = pricing.annualSavingsPercent[currency];

  // Renders every currency's amount, with only the active one visible. Both stay
  // in the DOM for cacheability; the inactive is `hidden` (display:none) so it is
  // absent from the visible text — no "≈ other currency" line anywhere (BUG 5).
  const Amount = ({
    interval,
    className,
  }: {
    interval: BillingInterval;
    className?: string;
  }) => (
    <>
      {CURRENCIES.map((c) => (
        <span
          key={c}
          hidden={c !== currency}
          data-testid={`amount-${c}`}
          className={`tabular-nums ${className ?? ""}`}
          data-numeric
        >
          {formatMinor(c, pricing.amounts[c][interval])}
        </span>
      ))}
    </>
  );

  const Price = ({ interval }: { interval: "monthly" | "annual" }) => (
    <span>
      <Amount interval={interval} className="text-3xl font-semibold text-ink" />{" "}
      <span className="text-sm text-muted">
        {interval === "monthly" ? t("perMonth") : t("perYear")}
      </span>
    </span>
  );

  return (
    <div>
      {/* Currency toggle — ADMIN/UNLIMITED ONLY. Everyone else sees only their
          detected currency (BUG 4); the toggle is absent from their DOM. */}
      {canToggle && (
        <div className="mb-8 flex items-center gap-2" data-testid="currency-toggle">
          <span className="text-sm text-muted">{t("currencyLabel")}:</span>
          {CURRENCIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              aria-pressed={currency === c}
              data-testid={`currency-${c}`}
              className={
                "rounded-full border px-3 py-1 text-sm " +
                (currency === c
                  ? "border-brand bg-brand/10 text-brand"
                  : "border-hairline text-muted")
              }
            >
              {c}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {/* Free */}
        <div className="flex flex-col rounded-xl border border-hairline bg-surface p-6" data-testid="plan-free">
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{t("freeName")}</h3>
          <p className="mb-4 text-sm text-muted">{t("freeTagline")}</p>
          <p className="mb-6 text-3xl font-semibold text-ink">{t("freeName")}</p>
          <div className="flex-1" />
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-md border border-hairline px-5 py-3 text-sm font-medium text-ink hover:bg-paper"
          >
            {t("cta")}
          </Link>
        </div>

        {/* Pro */}
        <div className="flex flex-col rounded-xl border border-brand bg-surface p-6" data-testid="plan-pro">
          <span className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              {t("mostPopular")}
            </span>
            {/* Finding G edge: the "Founding rate" badge appears ONLY while the
                founding price is actually shown — never above a standard price. */}
            {pricing.founding && (
              <span className="inline-flex w-fit rounded-full border border-brand/40 px-3 py-1 text-xs font-medium text-brand" data-testid="founding-tag">
                {t("foundingBadge")}
              </span>
            )}
          </span>
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{t("proName")}</h3>
          <p className="mb-4 text-sm text-muted">{t("proTagline")}</p>

          {/* Monthly / Annual — both first-class, visible options (finding L). */}
          <div className="mb-3 inline-flex w-fit rounded-full border border-hairline p-0.5" role="group" aria-label="Billing period">
            {(["monthly", "annual"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-pressed={cycle === c}
                data-testid={`plan-${c}`}
                className={
                  "rounded-full px-3 py-1 text-sm font-medium " +
                  (cycle === c ? "bg-brand/10 text-brand" : "text-muted hover:text-ink")
                }
              >
                {c === "monthly" ? t("billMonthly") : t("billAnnual")}
              </button>
            ))}
          </div>
          <div className="mb-1" data-testid="plan-price">
            <Price interval={cycle} />
          </div>
          {cycle === "annual" && (
            <p className="mb-2 text-sm font-medium text-brand" data-testid="annual-save">
              {t("annualSave", { percent: save })}
            </p>
          )}
          {pricing.founding && (
            <p className="mb-4 text-xs text-muted" data-testid="founding-note">
              {t("foundingNote")}
            </p>
          )}
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setCheckout({ kind: "subscription", label: "ReadMyReport Pro" })}
            data-testid="buy-pro"
            className="inline-flex items-center justify-center rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
          >
            {t("cta")}
          </button>
        </div>

        {/* Founding lifetime */}
        <div className="flex flex-col rounded-xl border border-hairline bg-surface p-6" data-testid="plan-founding">
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{t("lifetimeName")}</h3>
          <p className="mb-4 text-sm text-muted">{t("lifetimeTagline")}</p>
          <span className="mb-3 block">
            <Amount interval="lifetime" className="text-3xl font-semibold text-ink" />
          </span>

          {/* Truthful seats: number only when we can read it; sold-out hides buy. */}
          {seats && seats.remaining > 0 && (
            <p className="mb-2 text-sm text-brand" data-testid="lifetime-seats">
              {t("lifetimeRemaining", { remaining: seats.remaining, cap: seats.cap })}
            </p>
          )}
          {seats && seats.remaining <= 0 && (
            <p className="mb-2 text-sm text-muted" data-testid="lifetime-soldout">
              {t("lifetimeSoldOut")}
            </p>
          )}
          {!seats && (
            <p className="mb-2 text-sm text-muted" data-testid="lifetime-nonumber">
              {t("lifetimeNoNumber")}
            </p>
          )}

          <div className="flex-1" />
          {(!seats || seats.remaining > 0) && (
            <button
              type="button"
              onClick={() => setCheckout({ kind: "lifetime", label: "ReadMyReport Founding Lifetime" })}
              data-testid="buy-lifetime"
              className="inline-flex items-center justify-center rounded-md border border-brand px-5 py-3 text-sm font-medium text-brand hover:bg-brand/5"
            >
              {t("cta")}
            </button>
          )}
        </div>
      </div>

      <p className="pt-4 text-xs text-muted">{t("indicative")}</p>
      <p className="sr-only">Founding lifetime is capped at {LIFETIME_SEAT_CAP} seats.</p>

      {checkout && (
        <CheckoutRegionModal
          product={checkout}
          initialCountry={country}
          onClose={() => setCheckout(null)}
        />
      )}
    </div>
  );
}
