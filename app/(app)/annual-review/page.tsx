import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FileText, Activity, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { buildAnnualReview } from "@/lib/engagement/annual-review";

export const metadata = {
  title: "Your year in review",
  robots: { index: false, follow: false },
};

/** A calm botanical flourish — decorative only (design system, no new claim). */
function BotanicalRule() {
  return (
    <svg viewBox="0 0 240 20" className="h-5 w-48" aria-hidden>
      <line x1="6" y1="10" x2="234" y2="10" stroke="var(--brand)" strokeOpacity="0.35" strokeWidth="1.5" />
      {[40, 120, 200].map((cx) => (
        <circle key={cx} cx={cx} cy="10" r="3.5" fill="var(--brand)" fillOpacity="0.3" />
      ))}
    </svg>
  );
}

export default async function AnnualReviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fannual-review");

  const t = await getTranslations("annualReview");
  const nowISO = new Date().toISOString();
  const data = await loadEngagementData(supabase, user.id);
  // Presentation only — the SAME builder, SAME data. No new data, AI, or claims.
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

  // Honest degradation: with a single report there are no trends — say so rather
  // than pretending to one (Phase 7.3). `valuesChanged`/`valuesStable` are empty
  // in this case because a change needs two readings.
  const singleReport = review.reportsUploaded < 2;

  const stats: { label: string; value: number; Icon: typeof FileText }[] = [
    { label: t("reportsUploaded"), value: review.reportsUploaded, Icon: FileText },
    { label: t("parametersTracked"), value: review.parametersTracked, Icon: Activity },
    { label: t("questionsRaised"), value: review.questionsRaised, Icon: HelpCircle },
  ];

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6" data-testid="annual-review">
      {/* Hero — Fraunces heading + botanical accent (design system). */}
      <header className="rounded-2xl border border-brand/25 bg-brand/5 p-6 sm:p-8">
        <BotanicalRule />
        <h1 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl">
          {t("title")}
        </h1>
        <p className="mt-2 max-w-xl text-muted">{t("subtitle")}</p>
      </header>

      {/* Stat band — big botanical-accent numbers. */}
      <div className="mt-8 grid grid-cols-3 gap-3" data-testid="annual-stats">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} className="rounded-xl border border-hairline bg-surface p-4">
            <Icon className="size-5 text-brand" aria-hidden />
            <p className="mt-2 font-serif text-3xl font-semibold text-brand tabular-nums">{value}</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
          </div>
        ))}
      </div>

      {singleReport ? (
        <section
          className="mt-8 rounded-xl border border-hairline bg-surface p-card"
          data-testid="annual-single-report"
        >
          <h2 className="font-serif text-xl font-semibold text-ink">{t("singleReportTitle")}</h2>
          <p className="mt-2 text-muted">{t("singleReportNote")}</p>
        </section>
      ) : (
        <>
          {review.valuesChanged.length > 0 && (
            <section className="mt-8" data-testid="annual-changed">
              <h2 className="font-serif text-xl font-semibold text-ink">{t("valuesChangedTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("changedIntro")}</p>
              <ul className="mt-4 space-y-3">
                {review.valuesChanged.map((c) => (
                  <li
                    key={c.canonical}
                    className="rounded-xl border border-hairline bg-surface p-4"
                    data-testid="annual-changed-item"
                  >
                    <p className="font-medium text-ink">{c.canonical}</p>
                    {/* Neutral before → after: the numbers only, left-to-right in
                        time order. No up/down colour — no invented significance. */}
                    <div className="mt-2 flex items-center gap-2 text-sm tabular-nums">
                      <span className="rounded-md bg-paper px-2.5 py-1 text-muted">{c.from}</span>
                      <ArrowRight className="size-4 shrink-0 text-brand" aria-hidden />
                      <span className="rounded-md bg-brand/10 px-2.5 py-1 font-medium text-ink">
                        {c.to}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {review.valuesStable.length > 0 && (
            <section className="mt-8" data-testid="annual-stable">
              <h2 className="font-serif text-xl font-semibold text-ink">{t("valuesStableTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("steadyIntro")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {review.valuesStable.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-hairline bg-surface px-3 py-1 text-sm text-ink/80"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <p className="mt-8 text-sm text-muted">{t("noScoreNote")}</p>

      <Link href="/dashboard" className="mt-6 inline-flex text-sm text-brand hover:underline">
        {t("backToDashboard")}
      </Link>
    </div>
  );
}
