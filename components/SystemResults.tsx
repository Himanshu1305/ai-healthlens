import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { SystemGroupedResults } from "@/lib/results/system-groups";

/**
 * SystemResults — NIGHT1B Task 11. The report's parameters grouped by body system:
 * a header triplet (tested / out of range / within range), a positive-framing chip,
 * and one collapsible block per system (expanded by default when it has an
 * out-of-range value). Each system shows its out-of-range fraction (e.g. 5/9).
 *
 * The "not tested" list is a COMPLETENESS DISCLOSURE only — it names tests this
 * report did not include, with no nudge to seek them and no commercial framing,
 * consistent with the cannot-tell-us philosophy.
 */
/**
 * NIGHT4 — every user-facing string is supplied by the caller (the results page,
 * via getTranslations at the reader's locale), so this block renders in Hindi when
 * the reader's preference is Hindi and byte-identical English otherwise. The system
 * NAMES (g.name) and parameter canonicals stay as the data provides them.
 */
export interface SystemResultsLabels {
  heading: string;
  tested: string;
  tripletOut: string;
  tripletWithin: string;
  /** Already pluralised + count-filled by the caller. */
  withinHealthy: string;
  /** Per-system "N/M out of range" — caller fills {out},{tested}; passed as a fn. */
  fraction: (out: number, tested: number) => string;
  groupOut: string;
  groupWithin: string;
  groupNotTested: string;
  notTestedNote: string;
}

export function SystemResults({
  grouped,
  labels,
}: {
  grouped: SystemGroupedResults;
  labels: SystemResultsLabels;
}) {
  const { systems, totalTested, totalOutOfRange, totalWithinRange } = grouped;
  if (systems.length === 0) return null;

  return (
    // D4: no margin-top in components/ — the page owns the top margin; internal
    // rhythm comes from space-y (generated CSS), never an mt-* utility.
    <section data-testid="system-results" className="space-y-block">
      <h2 className="font-serif text-xl font-semibold text-ink">{labels.heading}</h2>

      {/* Header triplet */}
      <ul data-testid="system-triplet" className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
        <li data-testid="triplet-tested"><span className="font-semibold text-ink tabular-nums">{totalTested}</span> {labels.tested}</li>
        <li data-testid="triplet-out"><span className="font-semibold text-ink tabular-nums">{totalOutOfRange}</span> {labels.tripletOut}</li>
        <li data-testid="triplet-within"><span className="font-semibold text-ink tabular-nums">{totalWithinRange}</span> {labels.tripletWithin}</li>
      </ul>

      {/* Positive-framing chip */}
      {totalWithinRange > 0 && (
        <p data-testid="system-positive-chip" className="inline-flex items-center gap-1 rounded-full border border-status-good/30 bg-status-good/5 px-3 py-1 text-sm text-ink">
          {labels.withinHealthy}
        </p>
      )}

      <div className="space-y-3">
        {systems.map((g) => (
          <details
            key={g.slug}
            data-testid="system-group"
            data-system={g.slug}
            open={g.outOfRangeCount > 0}
            className="group rounded-xl border border-hairline bg-surface p-card"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm font-semibold text-ink marker:content-['']">
              <span>
                <Link href={`/systems/${g.slug}`} className="hover:underline">{g.name}</Link>
              </span>
              <span className="flex items-center gap-2">
                <span data-testid="system-fraction" className="tabular-nums text-muted">
                  {labels.fraction(g.outOfRangeCount, g.testedCount)}
                </span>
                {/* 31 Dec 2026 — a visible arrow, so readers know it folds. */}
                <ChevronDown
                  data-testid="system-chevron"
                  className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                  aria-hidden
                />
              </span>
            </summary>

            {g.outOfRange.length > 0 && (
              <div className="pt-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-status-warn">{labels.groupOut}</p>
                <ul data-testid="system-out" className="space-y-1 text-sm text-ink">
                  {g.outOfRange.map((p) => (
                    <li key={p.canonical}>{p.canonical}</li>
                  ))}
                </ul>
              </div>
            )}

            {g.withinRange.length > 0 && (
              <div className="pt-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-status-good">{labels.groupWithin}</p>
                <ul data-testid="system-within" className="space-y-1 text-sm text-muted">
                  {g.withinRange.map((p) => (
                    <li key={p.canonical}>{p.canonical}</li>
                  ))}
                </ul>
              </div>
            )}

            {g.notTested.length > 0 && (
              <div className="pt-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">{labels.groupNotTested}</p>
                <p className="text-xs text-muted">{labels.notTestedNote}</p>
                <ul data-testid="system-not-tested" className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-sm text-muted">
                  {g.notTested.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}
