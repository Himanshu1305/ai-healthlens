import { bandIndexForValue, type DisplayBand } from "@/lib/results/bands";

/**
 * BandedScale — FIX-1. When a lab prints a parameter's reference as several named
 * bands (HbA1c: Normal / Prediabetes / Diabetes; cholesterol: desirable / borderline
 * / high; vitamin D: deficiency … toxicity), show every band as a labelled segment
 * and mark WHERE the reader's own value sits, so a result of 6.9% reads clearly as
 * "Diabetes band" rather than an unplaced number next to a normal-only range.
 *
 * SAFETY: purely a display of what the lab printed (parseDisplayBands never invents
 * a band and never affects flagging, S2). Calm palette only — the active band uses
 * the brand tint, never the critical-red token (S5). Segments wrap-safe at 390px
 * (min-w-0 + truncate) and never overflow, even with five bands.
 *
 * The `printed-bands` testid is retained (earlier journeys assert the band labels
 * are visible); the value marker adds the new "where do I fall" signal.
 */
/** Where a value sits inside a band's printed bounds, 0..1 (kept off the edges).
 *  "5.7–6.4" with 6 → 0.43; one-sided ("6.5+", "under 40") → the middle. */
export function positionInBand(text: string, value: number): number {
  const nums = (text.replace(/,/g, "").match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (nums.length >= 2 && Number.isFinite(value)) {
    const [lo, hi] = [Math.min(nums[0], nums[1]), Math.max(nums[0], nums[1])];
    if (hi > lo) return Math.min(0.9, Math.max(0.1, (value - lo) / (hi - lo)));
  }
  return 0.5;
}

export function BandedScale({
  bands,
  value,
  unit,
  activeIndex: activeIndexProp,
  sourceNote,
  yourResultLabel = "Your result",
  scaleLabel = "Scale",
}: {
  bands: DisplayBand[];
  value: number;
  unit: string;
  /** NIGHT1B task-13 — explicit active band (authored VALUE_BANDS scale, computed
   *  from numeric [low,high) bounds). When omitted, parsed from the band text. */
  activeIndex?: number;
  /** NIGHT1B task-13 — governing body for a compact "Scale: KDIGO" caption. */
  sourceNote?: string | null;
  /** Dec 2026 — the two caption words in the reader's language. */
  yourResultLabel?: string;
  scaleLabel?: string;
}) {
  const activeIndex = activeIndexProp ?? bandIndexForValue(bands, value);
  const unitSuffix = unit ? ` ${unit}` : "";
  return (
    <div data-testid="printed-bands" className="flex flex-col gap-1.5">
      <div className="flex w-full overflow-hidden rounded-md ring-1 ring-hairline">
        {bands.map((b, i) => {
          const active = i === activeIndex;
          return (
            <div
              key={b.label}
              data-band-label={b.label}
              data-band-active={active ? "true" : undefined}
              className={`min-w-0 flex-1 px-2 py-1 text-center text-[11px] leading-tight ${
                i > 0 ? "border-l border-hairline" : ""
              } ${active ? "bg-brand/10 text-ink" : "bg-surface text-muted"}`}
            >
              <span className="block truncate font-medium text-ink/70">{b.label}</span>
              <span className="block tabular-nums">{b.text}</span>
              {active && (
                // 30 Dec 2026 — the reader's dot sits INSIDE their band, placed by
                // where the value falls between the band's printed bounds.
                <span aria-hidden className="relative block h-2.5 translate-y-1">
                  <span
                    data-testid="band-dot"
                    className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-paper"
                    style={{ left: `${positionInBand(b.text, value) * 100}%` }}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
      {activeIndex >= 0 && (
        <p data-testid="band-marker" className="text-xs font-medium text-brand">
          ↑ {yourResultLabel}: <span className="tabular-nums">{value}{unitSuffix}</span> — {bands[activeIndex].label}
        </p>
      )}
      {sourceNote && (
        <p data-testid="band-source" className="text-[11px] text-muted">{scaleLabel}: {sourceNote}</p>
      )}
    </div>
  );
}
