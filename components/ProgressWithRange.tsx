"use client";

import { useState } from "react";
import {
  buildProgress,
  filterReadingsByRange,
  PROGRESS_RANGES,
  type ProgressRange,
  type ProgressReading,
} from "@/lib/results/progress";
import { ProgressSection } from "@/components/ProgressSection";

/**
 * ProgressWithRange — NIGHT1B Task 12. A client wrapper that adds a 3M / 6M / 1Y /
 * All time-range selector above the progress narrative. Filtering + re-building are
 * pure (filterReadingsByRange + buildProgress), so the selector only re-renders the
 * section. `nowISO` comes from the server so the cutoff is deterministic.
 */
export function ProgressWithRange({
  series,
  reportCount,
  nowISO,
}: {
  series: Record<string, ProgressReading[]>;
  reportCount: number;
  nowISO: string;
}) {
  const [range, setRange] = useState<ProgressRange>("All");
  const filtered = new Map<string, ProgressReading[]>();
  for (const [canonical, readings] of Object.entries(series)) {
    filtered.set(canonical, filterReadingsByRange(readings, range, nowISO));
  }
  const progress = buildProgress(filtered, reportCount);

  return (
    <div>
      <div
        role="group"
        aria-label="Time range"
        data-testid="progress-range"
        className="mb-block flex flex-wrap gap-2"
      >
        {PROGRESS_RANGES.map((r) => {
          const active = r === range;
          return (
            <button
              key={r}
              type="button"
              data-testid="progress-range-option"
              data-range={r}
              data-active={active ? "true" : undefined}
              onClick={() => setRange(r)}
              className={`rounded-md border px-3 py-1 text-sm ${
                active ? "border-brand bg-brand/10 text-ink" : "border-hairline text-muted hover:text-ink"
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>
      {progress.hasContent ? (
        <ProgressSection progress={progress} />
      ) : (
        <p data-testid="progress-empty" className="text-sm text-muted">
          No trend to show in this time range yet.
        </p>
      )}
    </div>
  );
}
