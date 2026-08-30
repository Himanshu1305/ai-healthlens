import { Layers, Check } from "lucide-react";
import type { CompareChangeSummary } from "@/lib/compare/summary";

/**
 * CompareSummary — the deterministic "what changed since your last report"
 * reading. FIXES3 finding 14: it names the values that moved (no restated
 * one-liner — the table shows that), then reads the change AS A WHOLE: the
 * pattern the current values form + the tests a doctor would look at, cited,
 * and what has stayed steady. Never what the movement MEANS (T2). Presentational.
 */
export function CompareSummary({
  summary,
  heading,
  countLabel,
}: {
  summary: CompareChangeSummary;
  heading: string;
  countLabel: string;
}) {
  if (!summary.hasContent) return null;
  return (
    <section
      data-testid="compare-summary"
      className="space-y-4 rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
        <Layers className="size-5 text-brand" aria-hidden />
        {heading}
      </h2>
      {summary.changes.length > 0 && (
        <div>
          <p className="mb-2 text-sm text-muted">{countLabel}</p>
          <ul className="space-y-2 text-ink/85">
            {summary.changes.map((c, i) => (
              <li key={`${c.canonical}-${i}`}>{c.text}</li>
            ))}
          </ul>
        </div>
      )}

      {summary.patterns.length > 0 && (
        <div data-testid="compare-summary-patterns">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Layers className="size-4 text-brand" aria-hidden />
            What these results read as together
          </p>
          <ul className="space-y-2 text-ink/85">
            {summary.patterns.map((p) => (
              <li key={p.ruleId}>{p.text}</li>
            ))}
          </ul>
        </div>
      )}

      {summary.steady.trim() && (
        <p
          data-testid="compare-summary-steady"
          className="flex items-center gap-2 text-ink/85"
        >
          <Check className="size-4 shrink-0 text-status-good" aria-hidden />
          {summary.steady}
        </p>
      )}
    </section>
  );
}
