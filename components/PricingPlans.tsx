"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  PRICE_MINOR,
  LIFETIME_SEAT_CAP,
  formatMinor,
  annualSavingsPercent,
  type Currency,
} from "@/lib/pricing";
import {
  CheckoutRegionModal,
  type CheckoutProduct,
} from "@/components/CheckoutRegionModal";

interface Seats {
  cap: number;
  claimed: number;
  remaining: number;
}

/**
 * PricingPlans — the price cards + currency toggle + truthful seat count.
 *
 * Both currencies are rendered in the DOM (the alternate is a muted secondary
 * line), so the static page is country-independent and SEO-indexable. On mount
 * we resolve the visitor's currency + live seat count from the small dynamic
 * /api/pricing-context endpoint; the currency is a DEFAULT the toggle overrides.
 *
 * Spacing uses the margin-BOTTOM-only convention (no `mt-` utilities).
 */
export function PricingPlans() {
  const t = useTranslations("pricing");
  const [currency, setCurrency] = useState<Currency>("USD");
  // undefined = still loading; null = unreadable (show no fabricated number).
  const [seats, setSeats] = useState<Seats | null | undefined>(undefined);
  const [country, setCountry] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutProduct | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/pricing-context")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.currency === "INR" || d.currency === "USD") setCurrency(d.currency);
        if (typeof d.country === "string") setCountry(d.country);
        setSeats((d.seats as Seats | null) ?? null);
      })
      .catch(() => {
        if (active) setSeats(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const other: Currency = currency === "INR" ? "USD" : "INR";
  const save = annualSavingsPercent(currency);

  const Price = ({ interval }: { interval: "monthly" | "annual" }) => (
    <span>
      <span className="text-3xl font-semibold text-ink tabular-nums" data-numeric>
        {formatMinor(currency, PRICE_MINOR[currency][interval])}
      </span>{" "}
      <span className="text-sm text-muted">
        {interval === "monthly" ? t("perMonth") : t("perYear")}
      </span>
      {/* The alternate currency stays in the DOM for SEO + honesty. */}
      <span className="block text-xs text-muted tabular-nums" data-numeric>
        ≈ {formatMinor(other, PRICE_MINOR[other][interval])}
      </span>
    </span>
  );

  return (
    <div>
      {/* Currency toggle — the detected currency is a default, not a lock. */}
      <div className="mb-8 flex items-center gap-2" data-testid="currency-toggle">
        <span className="text-sm text-muted">{t("currencyLabel")}:</span>
        {(["INR", "USD"] as Currency[]).map((c) => (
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

      <div className="grid gap-6 md:grid-cols-3">
        {/* Free */}
        <div className="flex flex-col rounded-xl border border-hairline bg-surface p-6">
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
        <div className="flex flex-col rounded-xl border border-brand bg-surface p-6">
          <span className="mb-3 inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
            {t("mostPopular")}
          </span>
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{t("proName")}</h3>
          <p className="mb-4 text-sm text-muted">{t("proTagline")}</p>
          <div className="mb-1">
            <Price interval="monthly" />
          </div>
          <p className="mb-6 text-sm text-ink tabular-nums" data-numeric>
            {formatMinor(currency, PRICE_MINOR[currency].annual)} {t("perYear")} — {t("annualSave", { percent: save })}
          </p>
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
        <div className="flex flex-col rounded-xl border border-hairline bg-surface p-6">
          <h3 className="mb-1 font-serif text-xl font-semibold text-ink">{t("lifetimeName")}</h3>
          <p className="mb-4 text-sm text-muted">{t("lifetimeTagline")}</p>
          <span className="text-3xl font-semibold text-ink tabular-nums" data-numeric>
            {formatMinor(currency, PRICE_MINOR[currency].lifetime)}
          </span>
          <span className="mb-3 block text-xs text-muted tabular-nums" data-numeric>
            ≈ {formatMinor(other, PRICE_MINOR[other].lifetime)}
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
