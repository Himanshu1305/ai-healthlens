import { Info } from "lucide-react";
import { TUMOUR_MARKER_BANNER } from "@/content/parameters/types";

/**
 * TumourMarkerBanner — the C4 category banner for tumour marker pages and cards.
 *
 * More conservative than the standard disclaimer. It is CALM by design: an
 * information icon (never a warning/alert icon) and muted/brand tones — NEVER the
 * critical-red token. For a frightened reader, tone is content: red would read as
 * confirmation. This sits ALONGSIDE the critical urgent-care message when a marker
 * is critical (C5), never instead of it.
 */
export function TumourMarkerBanner({
  className = "",
  text = TUMOUR_MARKER_BANNER,
}: {
  className?: string;
  text?: string;
}) {
  return (
    <div
      data-testid="tumour-marker-banner"
      role="note"
      className={`flex items-start gap-2 rounded-lg border border-hairline bg-surface p-card text-sm text-ink/80 ${className}`}
    >
      <Info className="size-4 shrink-0 translate-y-0.5 text-brand" aria-hidden />
      <p className="m-0">{text}</p>
    </div>
  );
}
