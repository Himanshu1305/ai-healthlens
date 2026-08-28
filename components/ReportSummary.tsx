import { Sparkles, Layers, Check } from "lucide-react";
import type { ReportSummary } from "@/lib/results/synthesis";

/**
 * ReportSummary — the report-level reading (Phase 1). Renders the deterministic
 * Part A / B / C the builder produced. It NEVER decides what appears; it only
 * displays. Citations are rendered inline (already inside each Part B sentence).
 *
 * The `opening` prop, when present, is the model-rephrased warm opening (analysis
 * v3) that replaces the plainer Part A sentences — the model may only rephrase,
 * never change which parameters are named (enforced in the validator).
 *
 * Spacing follows the margin-bottom-only convention (decision #52): no `mt-`
 * utilities; blocks are separated with `space-y-*` and `mb-*`.
 */
export function ReportSummary({
  summary,
  opening,
  labels,
}: {
  summary: ReportSummary;
  opening?: string;
  labels: {
    heading: string;
    standOut: string;
    readTogether: string;
    steady: string;
  };
}) {
  if (!summary.hasContent) return null;
  const showStandOut = summary.partA.length > 0 || (opening && opening.trim().length > 0);
  return (
    <section
      data-testid="report-summary"
      className="space-y-5 rounded-xl border border-hairline bg-surface p-card"
    >
      <h2 className="font-serif text-xl font-semibold text-ink">{labels.heading}</h2>

      {showStandOut && (
        <div data-testid="summary-part-a">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Sparkles className="size-4 text-brand" aria-hidden />
            {labels.standOut}
          </p>
          {opening && opening.trim() ? (
            <p className="text-ink/85">{opening}</p>
          ) : (
            <div className="space-y-1 text-ink/85">
              {summary.partA.map((s, i) => (
                <p key={i}>{s}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {summary.partB.length > 0 && (
        <div data-testid="summary-part-b">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
            <Layers className="size-4 text-brand" aria-hidden />
            {labels.readTogether}
          </p>
          <ul className="space-y-2 text-ink/85">
            {summary.partB.map((b) => (
              <li key={b.ruleId}>{b.text}</li>
            ))}
          </ul>
        </div>
      )}

      {summary.partC.trim() && (
        <div data-testid="summary-part-c">
          <p className="flex items-center gap-2 text-ink/85">
            <Check className="size-4 text-status-good shrink-0" aria-hidden />
            {summary.partC}
          </p>
        </div>
      )}
    </section>
  );
}
