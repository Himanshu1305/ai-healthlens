import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { buildAnnualReview } from "@/lib/engagement/annual-review";

export const metadata = {
  title: "Your year in review",
  robots: { index: false, follow: false },
};

export default async function AnnualReviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fannual-review");

  const t = await getTranslations("annualReview");
  const nowISO = new Date().toISOString();
  const data = await loadEngagementData(supabase, user.id);
  const review = buildAnnualReview(data.reports, data.annualReadings, nowISO);

  if (!review.hasData) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6" data-testid="annual-empty">
        <h1 className="font-serif text-2xl font-semibold text-ink">{t("emptyTitle")}</h1>
        <p className="mt-2 text-muted">{t("emptyBody")}</p>
        <Link
          href="/upload"
          className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("emptyCta")}
        </Link>
      </div>
    );
  }

  const stat = (label: string, value: number) => (
    <div className="rounded-xl border border-hairline bg-surface p-4">
      <p className="text-3xl font-semibold text-ink tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{label}</p>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6" data-testid="annual-review">
      <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
      <p className="mt-2 text-muted">{t("subtitle")}</p>

      <div className="mt-8 grid grid-cols-3 gap-3">
        {stat(t("reportsUploaded"), review.reportsUploaded)}
        {stat(t("parametersTracked"), review.parametersTracked)}
        {stat(t("questionsRaised"), review.questionsRaised)}
      </div>

      {review.valuesChanged.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("valuesChangedTitle")}
          </h2>
          <ul className="mt-3 space-y-2">
            {review.valuesChanged.map((c) => (
              <li
                key={c.canonical}
                className="rounded-lg border border-hairline bg-surface p-3 text-sm text-ink tabular-nums"
              >
                {t("changedItem", { name: c.canonical, from: c.from, to: c.to })}
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.valuesStable.length > 0 && (
        <section className="mt-8">
          <h2 className="font-serif text-xl font-semibold text-ink">
            {t("valuesStableTitle")}
          </h2>
          <p className="mt-2 text-muted">{review.valuesStable.join(", ")}</p>
        </section>
      )}

      <p className="mt-8 text-sm text-muted">{t("noScoreNote")}</p>

      <Link href="/dashboard" className="mt-6 inline-flex text-sm text-brand hover:underline">
        {t("backToDashboard")}
      </Link>
    </div>
  );
}
