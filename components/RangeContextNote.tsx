import { Info } from "lucide-react";

/**
 * A calm, cited note shown beneath a reference range where that range means
 * different things for different people (e.g. HbA1c). Muted text + an info icon,
 * never the critical/red token — this is context, never an alarm and never a
 * target for the reader. See content/parameters/range-context.ts.
 */
export function RangeContextNote({
  note,
  className,
}: {
  note: string;
  className?: string;
}) {
  return (
    <div
      data-testid="range-context"
      className={`flex gap-2 rounded-lg border border-hairline bg-surface p-3 text-sm text-muted ${className ?? ""}`}
    >
      <Info className="size-4 shrink-0 text-muted" aria-hidden />
      <p className="leading-relaxed">{note}</p>
    </div>
  );
}
