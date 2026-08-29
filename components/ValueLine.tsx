import { Check, TriangleAlert, OctagonAlert, HelpCircle } from "lucide-react";
import type { Tone } from "@/lib/results/summary";
import { valueLineModel, defaultStatusLabel } from "@/lib/results/value-line";

/**
 * ValueLine — a horizontal number line showing where a value sits within (or
 * outside) the lab's printed range. It REPLACES the stacked value/range/status
 * text with one visual, cutting card height (the research: coloured bars
 * contextualising a value "outperformed tables in terms of perceived
 * usefulness"; number lines reduced unnecessary alarm about near-normal values).
 *
 * SAFETY. It computes nothing about status — the flag is passed in from the
 * frozen flagging path and only DISPLAYED (S2). Red is used only for a critical
 * flag (S5). The reassurance is visual proportion (11.4 barely left of a 12–15
 * band), never a claim about what a doctor thinks (S3) — there is no "harm
 * anchor" here and there never will be.
 *
 * ACCESSIBILITY. The bar itself is `aria-hidden`; the full meaning is in a
 * screen-reader sentence and the visible colour + icon + text status label. No
 * horizontal scroll at 390px (the track is width-100%, the marker is a
 * percentage).
 */
const TONE: Record<Tone, { text: string; marker: string; Icon: typeof Check }> = {
  good: { text: "text-status-good", marker: "bg-status-good", Icon: Check },
  warn: { text: "text-status-warn", marker: "bg-status-warn", Icon: TriangleAlert },
  critical: { text: "text-status-critical", marker: "bg-status-critical", Icon: OctagonAlert },
  muted: { text: "text-muted", marker: "bg-muted", Icon: HelpCircle },
};

export function ValueLine({
  value,
  unit,
  refLow,
  refHigh,
  flag,
  parameterName,
  statusLabel,
  rangeLabel,
  noRangeLabel = "Your lab did not print a reference range for this test.",
}: {
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  flag: string;
  parameterName: string;
  /** Localised status label (results.status_*). Falls back to English. */
  statusLabel?: string;
  /** Localised "low – high unit" range label; falls back to a plain join. */
  rangeLabel?: string;
  noRangeLabel?: string;
}) {
  const m = valueLineModel({ value, unit, refLow, refHigh, flag });
  const c = TONE[m.tone];
  const Icon = c.Icon;
  const label = statusLabel ?? defaultStatusLabel(flag);
  const lowText = refLow !== null && Number.isFinite(refLow) ? String(refLow) : "";
  const highText = refHigh !== null && Number.isFinite(refHigh) ? String(refHigh) : "";
  const rangeText =
    rangeLabel ??
    (lowText || highText ? `${lowText || "—"} – ${highText || "—"} ${unit}`.trim() : "");

  // No usable range → an honest note, never a broken zero-width line.
  if (!m.hasRange) {
    return (
      <div data-testid="value-line" data-vl-flag={flag} data-no-range="true" className="flex flex-col gap-1.5">
        <p className="sr-only">
          {parameterName}: {m.valueDisplay}. {noRangeLabel}
        </p>
        <span
          className={`inline-flex items-center gap-1.5 text-sm font-medium ${TONE.muted.text}`}
        >
          <HelpCircle className="size-4 shrink-0" aria-hidden />
          {noRangeLabel}
        </span>
      </div>
    );
  }

  return (
    <div data-testid="value-line" data-vl-flag={flag} className="flex flex-col gap-2">
      <p className="sr-only">
        {parameterName}: {m.valueDisplay}.{" "}
        {rangeText ? `Your lab's range is ${rangeText}. ` : ""}
        {label}.
      </p>

      {/* The visual bar — decorative; meaning lives in the sentence + chip above/below. */}
      <div aria-hidden className="relative h-2.5 w-full rounded-full bg-surface ring-1 ring-hairline">
        {/* Acceptable band */}
        <div
          className="absolute inset-y-0 rounded-full bg-status-good/20"
          style={{
            left: `${m.band.startPct}%`,
            width: `${Math.max(0, m.band.endPct - m.band.startPct)}%`,
          }}
        />
        {/* Value marker */}
        <div
          data-testid="value-line-marker"
          className={`absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-paper ${c.marker}`}
          style={{ left: `${m.markerPercent}%` }}
        />
      </div>

      {/* Range endpoints + status label (colour + icon + text, never colour alone). */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted tabular-nums">{rangeText}</span>
        <span className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-medium ${c.text}`}>
          <Icon className="size-4 shrink-0" aria-hidden />
          {label}
        </span>
      </div>
    </div>
  );
}
