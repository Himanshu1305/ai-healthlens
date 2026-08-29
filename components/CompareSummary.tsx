import { Layers } from "lucide-react";
import type { CompareChangeSummary } from "@/lib/compare/summary";

/**
 * CompareSummary — the deterministic "what changed since your last report"
 * reading (Phase 7). Names the values that moved, in which direction, and what
 * each parameter does — never what the movement MEANS. Presentational only.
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
      className="space-y-3 rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
        <Layers className="size-5 text-brand" aria-hidden />
        {heading}
      </h2>
      <p className="text-sm text-muted">{countLabel}</p>
      <ul className="space-y-2 text-ink/85">
        {summary.changes.map((c, i) => (
          <li key={`${c.canonical}-${i}`}>{c.text}</li>
        ))}
      </ul>
    </section>
  );
}
