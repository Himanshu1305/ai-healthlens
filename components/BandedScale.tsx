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
