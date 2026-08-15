import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { groupReportsByYear, type ReportRow } from "@/lib/dashboard/timeline";
import { loadEngagementData } from "@/lib/engagement/load";
import { detectImprovement, buildImprovementCopy } from "@/lib/engagement/trends";
import { familyCompleteness } from "@/lib/engagement/family";

function EmptyIllustration() {
  return (
    <svg viewBox="0 0 240 60" className="h-16 w-60" aria-hidden>
      <line x1="10" y1="30" x2="230" y2="30" stroke="var(--brand)" strokeOpacity="0.2" strokeWidth="2" />
      {[30, 90, 150, 210].map((cx) => (
        <circle key={cx} cx={cx} cy="30" r="6" fill="var(--brand)" fillOpacity="0.2" />
      ))}
    </svg>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fdashboard");

  const t = await getTranslations("dashboard");
  const { data } = await supabase
    .from("reports")
    .select("id, created_at, report_type, status")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const reports = (data ?? []) as ReportRow[];

  if (reports.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6" data-testid="dashboard-empty">
        <div className="flex justify-center">
          <EmptyIllustration />
        </div>
        <h1 className="mt-6 font-serif text-2xl font-semibold text-ink">
          {t("emptyTitle")}
        </h1>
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

  const groups = groupReportsByYear(reports);
  const statusLabel = (s: string) =>
    s === "complete" ? t("statusComplete") : s === "failed" ? t("statusFailed") : t("statusProcessing");

  // Ethical engagement surfaces: genuine improvement + factual family
  // completeness. Only shown when the data truly supports it — never fabricated.
  const nowISO = new Date().toISOString();
  const eng = await loadEngagementData(supabase, user.id);
  const improvements: string[] = [];
  for (const [canonical, series] of eng.seriesByCanonical) {
    const imp = detectImprovement(series);
    if (imp)
      improvements.push(
        buildImprovementCopy(canonical, imp, series[series.length - 1]?.unit ?? ""),
      );
  }
  const family = familyCompleteness(eng.family, nowISO);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6" data-testid="dashboard-timeline">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl font-semibold text-ink">{t("title")}</h1>
        <Link
          href="/upload"
          className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:opacity-95"
        >
          {t("uploadAnother")}
        </Link>
      </div>

      {improvements.length > 0 && (
        <section
          data-testid="improvement-surface"
          className="mt-6 rounded-xl border border-status-good/30 bg-status-good/10 p-4"
        >
          <h2 className="text-sm font-medium text-status-good">
            {t("improvementTitle")}
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-ink tabular-nums">
            {improvements.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
        {family.total > 0 && (
          <span data-testid="family-completeness">{family.label}</span>
        )}
        <Link href="/annual-review" className="text-brand hover:underline">
          {t("annualReviewLink")}
        </Link>
      </div>

      <div className="mt-8 space-y-8">
        {groups.map((g) => (
          <section key={g.year}>
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-muted">
              {g.year}
            </h2>
            <ul className="space-y-2">
              {g.reports.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/results/${r.id}`}
                    className="flex items-center justify-between rounded-lg border border-hairline bg-surface p-4 hover:border-brand/50"
                  >
                    <span>
                      <span className="block font-medium text-ink">
                        {t("reportLabel")}
                      </span>
                      <span className="text-sm text-muted tabular-nums">
                        {new Date(r.created_at).toLocaleDateString()}
                      </span>
                    </span>
                    <span className="text-sm text-muted">{statusLabel(r.status)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
