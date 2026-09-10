import { Sparkles, Layers, Check, HelpCircle, CalendarCheck, CalendarClock } from "lucide-react";
import type { ReportSummary } from "@/lib/results/synthesis";

/**
 * Session 3 Task 4 — the calm triage signal. Design-system tokens only: never the
 * critical-red token. `timely` uses the amber status-warn at most; `routine` is
 * muted; `all-clear` is the good/green tone. An icon plus one sentence.
 */
const TRIAGE_STYLE: Record<
  ReportSummary["triageLevel"],
  { className: string; Icon: typeof Check }
> = {
  "all-clear": { className: "border-status-good/30 bg-status-good/5 text-ink/80", Icon: Check },
  routine: { className: "border-hairline bg-ink/[0.03] text-ink/80", Icon: CalendarCheck },
  timely: { className: "border-status-warn/30 bg-status-warn/5 text-ink/80", Icon: CalendarClock },
};

function TriageSignal({ summary }: { summary: ReportSummary }) {
  const s = TRIAGE_STYLE[summary.triageLevel];
  const Icon = s.Icon;
  const iconTone =
    summary.triageLevel === "all-clear"
      ? "text-status-good"
      : summary.triageLevel === "timely"
        ? "text-status-warn"
        : "text-muted";
  return (
    <div
      data-testid="summary-triage"
      data-triage-level={summary.triageLevel}
      className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${s.className}`}
    >
      <Icon className={`size-4 shrink-0 translate-y-0.5 ${iconTone}`} aria-hidden />
      <span>{summary.triageText}</span>
    </div>
  );
}

/**
 * ReportSummary — the report-level reading. Renders the deterministic Part A / B
 * / C the builder produced. It NEVER decides what appears; it only displays.
 * Citations are rendered inline (already inside each Part B sentence).
 *
 * Redesign Phase 2: Part A now leads with WHAT each named parameter does in the
 * body (its cited one-liner) before stating the value — so the summary explains,
 * it does not merely restate the cards below (the founder's "so what?"). This is
 * the DETERMINISTIC builder's output, so it renders identically for every report
 * — including older ones whose stored model rephrase was the flat restatement the
 * founder rejected. That stored rephrase is no longer shown here (a model rephrase
 * cannot beat assembled, cited content, and old reports can't be re-run — 2B).
 *
 * Spacing follows the margin-bottom-only convention (decision #52): no `mt-`
 * utilities; blocks are separated with `space-y-*` and `mb-*`.
 */
export function ReportSummary({
  summary,
  labels,
}: {
  summary: ReportSummary;
  labels: {
    heading: string;
    standOut: string;
    readTogether: string;
    steady: string;
    /** Session 1 Task 2 — "What's reassuring" section label. */
    reassuring: string;
    /** Session 1 Task 3 — collapsible "What this report cannot tell us" label. */
    cannotTell: string;
  };
}) {
  if (!summary.hasContent) return null;
  const showStandOut = summary.partA.length > 0;
  return (
    <section
      data-testid="report-summary"
      className="space-y-5 rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="font-serif text-xl font-semibold text-ink">{labels.heading}</h2>

      {/* Session 3 Task 4 — the calm worry-triage signal, at the very top before
          the opener. A nudge toward a conversation, never a medical alert. */}
      <TriageSignal summary={summary} />

      {/* Session 1 Task 1 — the aggregate opener. Calm, muted, understated: it
          gives scale before Part A names a single value. Deterministic text. */}
      {summary.opener && (
        <p data-testid="summary-opener" className="text-ink/70">
          {summary.opener}
        </p>
      )}

      {showStandOut && (
        <div data-testid="summary-part-a">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Sparkles className="size-4 text-brand" aria-hidden />
            {labels.standOut}
          </p>
          <div className="space-y-2 text-ink/85">
            {summary.partA.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
        </div>
      )}

      {summary.partB.length > 0 && (
        <div data-testid="summary-part-b">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Layers className="size-4 text-brand" aria-hidden />
            {labels.readTogether}
          </p>
          <ul className="space-y-2 text-ink/85">
            {summary.partB.map((b) => (
              <li key={b.ruleId}>
                {b.text}
                {/* Session 3 Task 7 — a calm "Learn more →" to the pattern page.
                    Neutral link text (never the pattern name) so it never reads
                    as a diagnosis. */}
                {b.patternPageSlug && (
                  <>
                    {" "}
                    <a
                      href={`/patterns/${b.patternPageSlug}`}
                      data-testid="partb-pattern-link"
                      className="whitespace-nowrap font-medium text-brand underline underline-offset-4"
                    >
                      Learn more →
                    </a>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Session 1 Task 2 — "What's reassuring": named within-range values a
          reader recognises. Calm, check icon; only shown when it has entries. */}
      {summary.reassuring.length > 0 && (
        <div data-testid="summary-reassuring">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Check className="size-4 text-status-good" aria-hidden />
            {labels.reassuring}
          </p>
          <ul className="space-y-2 text-ink/85">
            {summary.reassuring.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {summary.partC.trim() && (
        <div data-testid="summary-part-c">
          <p className="flex items-center gap-2 text-ink/85">
            <Check className="size-4 text-status-good shrink-0" aria-hidden />
            {summary.partC}
          </p>
        </div>
      )}

      {/* Session 1 Task 3 — "What this report cannot tell us". A collapsible
          section, closed by default; calm and informational, never alarming.
          Native <details> so the toggle is keyboard- and screen-reader-friendly. */}
      {summary.cannotDetermine.length > 0 && (
        <details data-testid="summary-cannot-determine" className="border-t border-hairline pt-4">
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink/80 marker:content-['']">
            <HelpCircle className="size-4 text-muted" aria-hidden />
            {labels.cannotTell}
          </summary>
          <ul className="space-y-2 pt-3 text-ink/70">
            {summary.cannotDetermine.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
