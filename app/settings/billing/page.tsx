import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { PRICING_TIERS, formatINR, formatUSD } from "@/lib/pricing";
import { WaitlistForm } from "@/components/WaitlistForm";
import { cn } from "@/lib/utils";

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings%2Fbilling");

  const t = await getTranslations("billing");
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();
  const currentPlan = profile?.plan ?? "free";

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 text-sm text-muted">
        {t("currentPlan")}:{" "}
        <span
          data-testid="current-plan"
          className="rounded-full bg-brand/10 px-3 py-1 font-medium text-brand"
        >
          {currentPlan}
        </span>
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {PRICING_TIERS.map((tier) => {
          const isCurrent = tier.id === currentPlan;
          return (
            <div
              key={tier.id}
              className={cn(
                "flex flex-col rounded-xl border bg-surface p-6",
                isCurrent ? "border-brand" : "border-hairline",
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-ink">{tier.name}</h2>
                {isCurrent && (
                  <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                    {t("current")}
                  </span>
                )}
              </div>
              <p className="mt-3 text-2xl font-semibold text-ink tabular-nums" data-numeric>
                {formatINR(tier.priceINR)}
              </p>
              <p className="text-xs text-muted tabular-nums">
                {tier.priceUSD === 0 ? " " : `${formatUSD(tier.priceUSD)} · ${t("perMonth")}`}
              </p>
              <ul className="mt-4 flex-1 space-y-1 text-sm text-muted">
                {tier.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              {!isCurrent && <WaitlistForm plan={tier.id} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
