import Link from "next/link";
import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PRICING_TIERS, formatINR, formatUSD } from "@/lib/pricing";
import { MedicalDisclaimer } from "@/components/MedicalDisclaimer";
import { cn } from "@/lib/utils";

export default async function PricingPage() {
  const t = await getTranslations("pricing");

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-3 max-w-xl text-lg text-muted">{t("subtitle")}</p>
      <p className="mt-2 text-sm text-muted">{t("indicative")}</p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {PRICING_TIERS.map((tier) => (
          <div
            key={tier.id}
            className={cn(
              "flex flex-col rounded-xl border bg-surface p-6",
              tier.highlight ? "border-brand" : "border-hairline",
            )}
          >
            {tier.highlight && (
              <span className="mb-3 inline-flex w-fit rounded-full bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
                Most popular
              </span>
            )}
            <h2 className="font-serif text-xl font-semibold text-ink">
              {tier.name}
            </h2>
            <p className="mt-1 text-sm text-muted">{tier.tagline}</p>

            <div className="mt-4">
              <p className="text-3xl font-semibold text-ink tabular-nums" data-numeric>
                {formatINR(tier.priceINR)}
              </p>
              <p className="text-sm text-muted tabular-nums" data-numeric>
                {tier.priceUSD === 0
                  ? " "
                  : `${formatUSD(tier.priceUSD)} · ${t("perMonth")}`}
              </p>
            </div>

            <p className="mt-6 text-sm font-medium text-ink">
              {t("featuresHeading")}
            </p>
            <ul className="mt-3 flex-1 space-y-2 text-sm text-muted">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-status-good" aria-hidden />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/"
              className={cn(
                "mt-6 inline-flex items-center justify-center rounded-md px-5 py-3 text-sm font-medium",
                tier.highlight
                  ? "bg-brand text-brand-foreground hover:opacity-95"
                  : "border border-hairline text-ink hover:bg-paper",
              )}
            >
              {t("cta")}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-8 text-sm text-muted">{t("safetyNote")}</p>
      <MedicalDisclaimer className="mt-6 max-w-2xl" />
    </div>
  );
}
