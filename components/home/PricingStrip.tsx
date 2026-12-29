"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { HomeDict } from "@/content/home/i18n/types";
import { emph, fill } from "@/lib/i18n/home-format";
import { formatMinor, type Currency } from "@/lib/pricing";
import { planAmountsForDisplay, type PlanDisplayAmounts } from "@/lib/payments/plans";

/**
 * PricingStrip — the homepage's one-line pricing bar. Prices come from the same
 * tables checkout charges from (planAmountsForDisplay), corrected by the no-store
 * /api/pricing-context endpoint, which also decides the visitor's currency (INR in
 * India, USD elsewhere). Like PricingPlans, a visitor only ever sees their own
 * currency — there is no public currency switch. The lifetime offer is shown
 * only while seats remain.
 */
export function PricingStrip({ cta, t }: { cta: string; t: HomeDict["pricing"] }) {
  const [currency, setCurrency] = useState<Currency>("USD");
  const [pricing, setPricing] = useState<PlanDisplayAmounts>(() => planAmountsForDisplay());
  const [lifetimeOpen, setLifetimeOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/pricing-context")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.currency === "INR" || d.currency === "USD") setCurrency(d.currency);
        if (d.amounts && typeof d.founding === "boolean" && d.annualSavingsPercent) {
          setPricing({ founding: d.founding, amounts: d.amounts, annualSavingsPercent: d.annualSavingsPercent });
        }
        setLifetimeOpen(Boolean(d.seats && typeof d.seats.remaining === "number" && d.seats.remaining > 0));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const a = pricing.amounts[currency];
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-ink px-5 py-3.5 text-white" data-testid="pricing-strip">
      <strong className="font-serif text-2xl">{t.free}</strong>
      <span className="text-[15px] text-white/80">
        {emph(t.monthly, (w) => <strong className="text-white">{w}</strong>, { price: formatMinor(currency, a.monthly) })}{" "}
        {fill(t.annual, { price: formatMinor(currency, a.annual) })}
        {lifetimeOpen && <> · {fill(t.lifetime, { price: formatMinor(currency, a.lifetime) })}</>}
      </span>
      <Link href="/pricing" className="text-[15px] font-semibold text-brand-wash hover:underline">
        {t.compare}
      </Link>
      <span className="flex-1" />
      <span className="text-sm text-white/60">{t.noAds}</span>
      <Link href="/upload" data-testid="bottom-cta-button" className="rounded-full bg-brand-wash px-5 py-2.5 font-bold text-brand hover:opacity-95">
        {cta}
      </Link>
    </div>
  );
}
