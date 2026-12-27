import Link from "next/link";
import { Check, TriangleAlert, OctagonAlert, Utensils, CalendarClock } from "lucide-react";
import type { Glance, SystemStatus } from "@/lib/results/glance";
import { GlanceActions, type GlanceActionsProps } from "@/components/GlanceActions";
import { RetestReminder } from "@/components/RetestReminder";

/**
 * ReportGlance — Dec 2026. The first thing a reader sees under the headline:
 *   1. an in-range score (honest share of results inside the lab's range)
 *   2. the next step, with how soon (from the deterministic triage)
 *   3. one chip per body system: good / needs attention / see a doctor soon
 *   4. food tips for LOW results that have a cited food hub
 *   5. a typical recheck date you can drop into your calendar
 *   6. an action row (GlanceActions): listen, share a summary image
 * Every line comes from the lab's flags. No diagnosis, no prescription.
 */
export interface GlanceLabels {
  heading: string;
  scoreLabel: string;
  scoreExplain: string;
  noScore: string;
  nextStep: string;
  triageText: string;
  urgencyLabel: string;
  systemsHeading: string;
  status: Record<SystemStatus, string>;
  outOf: (out: number, tested: number) => string;
  foodHeading: string;
  foodRichIn: (nutrient: string) => string;
  retestHeading: string;
  retestText: string;
  retestNoInterval: string;
  retestIcs: string;
  retestGoogle: string;
  retestDateLabel: string;
}

const CHIP: Record<SystemStatus, string> = {
  good: "border-status-good/30 bg-status-good/5",
  attention: "border-status-warn/40 bg-status-warn/10",
  urgent: "border-status-critical/40 bg-status-critical/5",
};
const ICON = { good: Check, attention: TriangleAlert, urgent: OctagonAlert } as const;
const ICON_TONE: Record<SystemStatus, string> = {
  good: "text-status-good",
  attention: "text-status-warn",
  urgent: "text-status-critical",
};

function scoreTone(g: Glance): string {
  if (g.critical > 0) return "text-status-critical";
  if (g.score === null) return "text-muted";
  return g.score >= 85 ? "text-status-good" : "text-status-warn";
}

export function ReportGlance({
  glance,
  labels,
  actions,
}: {
  glance: Glance;
  labels: GlanceLabels;
  actions?: GlanceActionsProps;
}) {
  const ring = glance.score ?? 0;
  const tone = scoreTone(glance);
  return (
    <section
      data-testid="report-glance"
      aria-labelledby="glance-heading"
      className="flex flex-col gap-4 rounded-2xl border border-hairline bg-surface p-4 sm:p-5"
    >
      <h2 id="glance-heading" className="sr-only">
        {labels.heading}
      </h2>
      <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-center">
        {/* Score */}
        <div className="flex items-center gap-3" data-testid="glance-score">
          <div
            className={`relative grid size-20 place-items-center rounded-full ${tone}`}
            style={{
              background: `conic-gradient(currentColor ${ring * 3.6}deg, color-mix(in srgb, currentColor 14%, transparent) 0deg)`,
            }}
            aria-hidden
          >
            <div className="grid size-[64px] place-items-center rounded-full bg-surface">
              <span className="font-serif text-2xl font-semibold text-ink tabular-nums">
                {glance.score === null ? "—" : glance.score}
              </span>
            </div>
          </div>
          <div className="max-w-[16rem] text-sm">
            <p className="font-semibold text-ink">{labels.scoreLabel}</p>
            <p className="text-muted">{glance.score === null ? labels.noScore : labels.scoreExplain}</p>
          </div>
        </div>

        {/* Next step */}
        <div data-testid="glance-next" className="flex flex-col gap-1 rounded-xl border border-hairline bg-paper px-4 py-3 text-sm">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-ink">{labels.nextStep}</span>
            <span
              data-testid="glance-urgency"
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                glance.critical > 0
                  ? "bg-status-critical/10 text-status-critical"
                  : glance.flagged > 0
                    ? "bg-status-warn/10 text-status-warn"
                    : "bg-status-good/10 text-status-good"
              }`}
            >
              {labels.urgencyLabel}
            </span>
          </p>
          <p className="text-ink/80">{labels.triageText}</p>
        </div>
      </div>

      {/* Body systems */}
      {glance.systems.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{labels.systemsHeading}</p>
          <ul className="flex flex-wrap gap-2" data-testid="glance-systems">
            {glance.systems.map((s) => {
              const Icon = ICON[s.status];
              return (
                <li
                  key={s.slug}
                  data-testid="glance-system"
                  data-status={s.status}
                  title={s.flaggedNames.join(", ") || undefined}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${CHIP[s.status]}`}
                >
                  <Icon className={`size-4 ${ICON_TONE[s.status]}`} aria-hidden />
                  <span className="font-medium text-ink">{s.name}</span>
                  <span className="text-muted">
                    · {s.outOfRange > 0 ? labels.outOf(s.outOfRange, s.tested) : labels.status.good}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Food tips + retest */}
      {(glance.foodTips.length > 0 || glance.retest) && (
        <div className="grid gap-4 border-t border-hairline pt-4 md:grid-cols-2">
          {glance.foodTips.length > 0 && (
            <div data-testid="glance-food">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Utensils className="size-4 text-brand" aria-hidden />
                {labels.foodHeading}
              </p>
              <ul className="flex flex-wrap gap-2">
                {glance.foodTips.map((f) => (
                  <li key={f.href}>
                    <Link
                      href={f.href}
                      className="inline-flex rounded-full border border-hairline bg-paper px-3 py-1 text-sm text-ink hover:border-brand/50"
                    >
                      {labels.foodRichIn(f.nutrient)} →
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div data-testid="glance-retest" className={glance.foodTips.length === 0 ? "md:col-span-2" : ""}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink">
              <CalendarClock className="size-4 text-brand" aria-hidden />
              {labels.retestHeading}
            </p>
            {glance.retest.weeks > 0 ? (
              <RetestReminder
                weeks={glance.retest.weeks}
                tests={glance.retest.tests}
                labels={{
                  text: labels.retestText,
                  ics: labels.retestIcs,
                  google: labels.retestGoogle,
                  dateLabel: labels.retestDateLabel,
                }}
              />
            ) : (
              <p className="text-sm text-ink/80">{labels.retestNoInterval}</p>
            )}
          </div>
        </div>
      )}

      {actions && <GlanceActions {...actions} />}
    </section>
  );
}
