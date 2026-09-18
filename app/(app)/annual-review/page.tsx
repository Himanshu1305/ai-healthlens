import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FileText, Activity, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { loadEngagementData } from "@/lib/engagement/load";
import { buildAnnualReview } from "@/lib/engagement/annual-review";
import {
  groupAnnualChanges,
  groupMovementLine,
  type AnnualChange,
} from "@/lib/engagement/annual-review-groups";
import { ValueLine } from "@/components/ValueLine";
import { ProgressWithRange } from "@/components/ProgressWithRange";
import { buildProgress, type ProgressReading } from "@/lib/results/progress";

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

  // Finding O: apply the pattern layer to CHANGE over time — group the changed
  // values by what they relate to and attach the cited "read together" relation,
  // and show movement against the range with a ValueLine. Ranges come from the
  // series (which carries them); we never invent one. NOTHING here is a verdict
  // on the reader — only which numbers moved and what those markers are read for.
  const changes: AnnualChange[] = review.valuesChanged.map((c) => {
    const series = data.seriesByCanonical.get(c.canonical) ?? [];
    const latest = series.find((r) => r.value === c.to) ?? series[series.length - 1];
    return {
      canonical: c.canonical,
      from: c.from,
      to: c.to,
      unit: latest?.unit ?? "",
      refLow: latest?.refLow ?? null,
      refHigh: latest?.refHigh ?? null,
    };
  });
  const changeGroups = groupAnnualChanges(changes);

  // Session 4 Task 6 — the plain-language progress narrative (3+ reports only).
  const progressSeries = new Map<string, ProgressReading[]>();
  for (const [canonical, readings] of data.seriesByCanonical) {
    progressSeries.set(
      canonical,
      readings.map((r) => ({ value: r.value, refLow: r.refLow, refHigh: r.refHigh, dateISO: r.dateISO })),
    );
  }
  const progress = buildProgress(progressSeries, review.reportsUploaded);

  const stats: { label: string; value: number; Icon: typeof FileText }[] = [
    { label: t("reportsUploaded"), value: review.reportsUploaded, Icon: FileText },
    { label: t("parametersTracked"), value: review.parametersTracked, Icon: Activity },
    { label: t("questionsRaised"), value: review.questionsRaised, Icon: HelpCircle },
  ];

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6" data-testid="annual-review">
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

      {/* Session 4 Task 6 + NIGHT1B Task 12 — progress narrative ABOVE the compare
          table, now with a 3M/6M/1Y/All time-range selector. Shown at 2+ reports. */}
      {progress.hasContent && (
        <div className="mt-8">
          <ProgressWithRange
            series={Object.fromEntries(progressSeries)}
            reportCount={review.reportsUploaded}
            nowISO={new Date().toISOString().slice(0, 10)}
          />
        </div>
      )}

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
          {changeGroups.length > 0 && (
            <section className="mt-8" data-testid="annual-changed">
              <h2 className="font-serif text-xl font-semibold text-ink">{t("valuesChangedTitle")}</h2>
              <p className="mt-1 text-sm text-muted">{t("changedIntro")}</p>
              <div className="mt-4 space-y-6">
                {changeGroups.map((g) => (
                  <div key={g.key} className="rounded-xl border border-hairline bg-surface p-4" data-testid="annual-group">
                    {/* The cited relation for a related group — WHAT these markers
                        are read for, and how many moved toward their range. Never
                        a verdict on the reader (9.3). */}
                    {g.relation && (
                      <p className="mb-3 text-sm text-ink" data-testid="annual-relation">
                        {groupMovementLine(g)}
                      </p>
                    )}
                    <ul className="space-y-4">
                      {g.changes.map((c) => (
                        <li key={c.canonical} data-testid="annual-changed-item">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <p className="font-medium text-ink">{c.canonical}</p>
                            {/* Neutral before → after: the numbers only. */}
                            <p className="flex items-center gap-1.5 text-sm tabular-nums text-muted">
                              <span>{c.from}</span>
                              <ArrowRight className="size-3.5 shrink-0 text-brand" aria-hidden />
                              <span className="font-medium text-ink">{c.to} {c.unit}</span>
                            </p>
                          </div>
                          {/* Movement against the printed range, shown visually
                              (9.4) — only when the series carried a range. */}
                          {c.refLow !== null && c.refHigh !== null && (
                            <div className="mt-2">
                              <ValueLine
                                value={c.to}
                                unit={c.unit}
                                refLow={c.refLow}
                                refHigh={c.refHigh}
                                parameterName={c.canonical}
                                flag={c.to < c.refLow ? "low" : c.to > c.refHigh ? "high" : "normal"}
                              />
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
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
