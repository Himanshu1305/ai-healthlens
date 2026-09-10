import { Sparkles, Layers, Check, HelpCircle } from "lucide-react";
import type { ReportSummary } from "@/lib/results/synthesis";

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

      {/* Session 1 Task 1 — the aggregate opener. Calm, muted, not a badge: it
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
              <li key={b.ruleId}>{b.text}</li>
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
          <ul className="mt-3 space-y-2 text-ink/70">
            {summary.cannotDetermine.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
