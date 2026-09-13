import { Sparkles, Layers, Check, HelpCircle, CalendarCheck, CalendarClock, ChevronDown } from "lucide-react";
import type { ReportSummary } from "@/lib/results/synthesis";
import { ContextFramingNote } from "@/components/ContextFramingNote";

/**
 * FIX-4 — a collapsed preview of the "cannot tell us" section: the first sentence
 * of the first item, truncated to ~80 chars so the reader knows more sits inside.
 */
function cannotDetermineTeaser(first: string | undefined): string {
  const text = (first ?? "").trim();
  if (!text) return "";
  const firstSentence = text.split(/(?<=\.)\s/)[0] ?? text;
  return firstSentence.length > 80 ? `${firstSentence.slice(0, 80).trimEnd()}…` : firstSentence;
}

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

function TriageSignal({ summary, triageText }: { summary: ReportSummary; triageText: string }) {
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
      {/* NIGHT4 — the localised triage sentence (level-keyed), falling back to the
          builder's English text when the caller passes none. */}
      <span>{triageText || summary.triageText}</span>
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
    /** NIGHT4 — localised triage sentence (level-keyed by the caller). */
    triageText: string;
    /** NIGHT4 — localised "Another N flagged results…" overflow line (already
     *  pluralised + count-filled by the caller). */
    partAMore: string;
    /** NIGHT4 — localised "Learn more →" link text. */
    learnMore: string;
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

      {/* NIGHT23 Task 34 — optional, session-only framing line (persona hint).
          Renders nothing unless the visitor chose a persona on the homepage. */}
      <ContextFramingNote />

      {/* Session 3 Task 4 — the calm worry-triage signal, at the very top before
          the opener. A nudge toward a conversation, never a medical alert. */}
      <TriageSignal summary={summary} triageText={labels.triageText} />

      {/* FIX-8 — the aggregate opener is NOT rendered here. Root cause: the same
          scale ("N of M results are outside…") is already shown by the page-level
          summary-headline ABOVE this whole block (and above the triage signal),
          so a Pro reader saw the count twice — once in the headline, once here
          just before Part A. The headline is the single source of the opener; Part
          A now follows the triage signal directly. (`summary.opener` is retained
          on the data for callers/tests that read the field.) */}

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
            {/* FIX-7 — the overflow beyond the Part A cap is a clickable anchor that
                scrolls to the flagged cards below, replacing the old plain-text
                "…listed below." which never explained WHERE "below" was. Inside the
                space-y wrapper so it inherits rhythm (no mt-* utility, D4). */}
            {summary.partAOverflow > 0 && (
              <a
                href="#attention-section"
                data-testid="summary-part-a-more"
                className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
              >
                {labels.partAMore}
              </a>
            )}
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
                      {labels.learnMore}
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

      {/* Session 1 Task 3 + FIX-4 — "What this report cannot tell us". Root cause:
          the section was a bare <details> with no chevron and no preview, so a
          reader who didn't think to click never knew content was inside. Now: a
          chevron indicator, a one-line teaser visible while collapsed, and the
          section opens by default when the report carries a critical flag
          (triageLevel "timely" ⟺ any critical_high/critical_low). Still calm,
          still keyboard/screen-reader-friendly (native <details>). */}
      {summary.cannotDetermine.length > 0 && (
        <details
          data-testid="summary-cannot-determine"
          open={summary.triageLevel === "timely"}
          className="group border-t border-hairline pt-4"
        >
          <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-ink/80 marker:content-['']">
            <HelpCircle className="size-4 shrink-0 text-muted" aria-hidden />
            <span>{labels.cannotTell}</span>
            <ChevronDown
              data-testid="cannot-determine-chevron"
              className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          {/* Teaser — first sentence of the first item, ~80 chars, collapsed only. */}
          <p data-testid="cannot-determine-teaser" className="pt-2 text-sm text-muted group-open:hidden">
            {cannotDetermineTeaser(summary.cannotDetermine[0])}
          </p>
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
