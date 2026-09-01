import Link from "next/link";
import { Check, Lock } from "lucide-react";

/**
 * UpgradePrompt — the calm, presentational panel shown wherever a Pro feature is
 * gated. No dark patterns: no urgency, no scarcity, no countdown, no health-risk
 * framing. It states plainly what Pro adds and links to /pricing. Never red.
 *
 * Used standalone (the upload gate) and inside LockedSection (Phase 3).
 * Spacing uses the margin-BOTTOM-only convention (no `mt-` utilities).
 */
export function UpgradePrompt({
  heading,
  body,
  benefits = [],
  ctaLabel,
  ctaHref = "/pricing",
  safetyNote,
  compact = false,
}: {
  heading: string;
  body: string;
  benefits?: string[];
  ctaLabel: string;
  ctaHref?: string;
  safetyNote?: string;
  compact?: boolean;
}) {
  return (
    <div
      data-testid="upgrade-prompt"
      className={
        // REGRESSIONS finding C: finding K's faint border + tint (a 5% wash on
        // #faf7f2 paper) was effectively invisible — "faded lines." Give the card
        // REAL definition against paper: a solid green left rail, a legible brand
        // border, a brand-tinted surface and a proper shadow. Calm — never the
        // critical-value alert colour, which is reserved for out-of-range values.
        "rounded-xl border border-brand/40 border-l-4 border-l-brand bg-brand/10 text-ink shadow-md " +
        (compact ? "p-4" : "p-6")
      }
    >
      <p className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 text-xs font-semibold text-brand-foreground">
        <Lock className="size-3.5" aria-hidden />
        Pro
      </p>
      <h2 className="mb-2 font-serif text-xl font-semibold tracking-tight text-ink">
        {heading}
      </h2>
      <p className="mb-4 text-sm text-ink/80">{body}</p>

      {benefits.length > 0 && (
        <ul className="mb-5 space-y-2">
          {benefits.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-ink">
              <Check className="size-4 shrink-0 text-brand" aria-hidden />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}

      <div>
        <Link
          href={ctaHref}
          data-testid="upgrade-cta"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand px-5 py-2.5 text-base font-medium text-brand-foreground hover:opacity-95"
        >
          {ctaLabel}
        </Link>
      </div>

      {safetyNote && (
        <p className="mb-0 pt-4 text-xs text-muted" data-testid="upgrade-safety-note">
          {safetyNote}
        </p>
      )}
    </div>
  );
}
