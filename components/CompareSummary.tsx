import { Layers, Check } from "lucide-react";
import type { CompareChangeSummary, ChangeClass } from "@/lib/compare/summary";

/**
 * Session 1 Task 4 — the classification chip. Calm, design-system tokens only.
 * "worsened" is NEVER the critical-red token — it is the same amber as a standard
 * out-of-range flag, so a trend away from range is noticed but never alarming.
 */
const CHANGE_TAG: Record<ChangeClass, { label: string; className: string } | null> = {
  new: { label: "New", className: "bg-brand/10 text-brand" },
  persistent: { label: "Persistent", className: "bg-status-warn/10 text-status-warn" },
  resolved: { label: "Resolved", className: "bg-status-good/10 text-status-good" },
  improved: { label: "Improved", className: "bg-status-good/10 text-status-good" },
  worsened: { label: "Worsened", className: "bg-status-warn/10 text-status-warn" },
  stable: null,
};

/** NIGHT4 — a change-class → localised label map the caller may pass. Absent →
 *  the English defaults above, so existing callers render byte-identically. */
export type ChangeClassLabels = Partial<Record<Exclude<ChangeClass, "stable">, string>>;

function ChangeTag({ changeClass, labels }: { changeClass: ChangeClass; labels?: ChangeClassLabels }) {
  const tag = CHANGE_TAG[changeClass];
  if (!tag) return null;
  const label = (labels && changeClass !== "stable" && labels[changeClass]) || tag.label;
  return (
    <span
      data-testid="change-class-tag"
      data-change-class={changeClass}
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tag.className}`}
    >
      {label}
    </span>
  );
}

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
  changeLabels,
  readTogetherLabel = "What these results read as together",
}: {
  summary: CompareChangeSummary;
  heading: string;
  countLabel: string;
  /** NIGHT4 — localised change-class chip labels; absent → English defaults. */
  changeLabels?: ChangeClassLabels;
  /** NIGHT4 — localised "What these results read as together" heading. */
  readTogetherLabel?: string;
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
              <li key={`${c.canonical}-${i}`} className="flex flex-wrap items-baseline gap-2">
                <ChangeTag changeClass={c.changeClass} labels={changeLabels} />
                <span>{c.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {summary.patterns.length > 0 && (
        <div data-testid="compare-summary-patterns">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Layers className="size-4 text-brand" aria-hidden />
            {readTogetherLabel}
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
