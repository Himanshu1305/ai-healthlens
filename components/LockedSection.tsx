import { UpgradePrompt } from "@/components/UpgradePrompt";

/**
 * LockedSection — the single component used for every gated area. No bespoke
 * blur implementations anywhere else.
 *
 * SECURITY: when locked, the real `children` are NOT rendered — so the gated
 * text never reaches the DOM. (CSS blur is trivially removed with dev tools; if
 * the real text is in the DOM it is not gated.) Instead we render inert
 * placeholder shapes (aria-hidden, non-interactive, non-selectable) behind a
 * calm unlock panel. When unlocked, `children` render normally.
 *
 * Never red. Never a countdown. Never fake scarcity. The unlock button is a real
 * link, keyboard-reachable and labelled (via UpgradePrompt).
 */
export function LockedSection({
  locked,
  heading,
  body,
  ctaLabel,
  benefits,
  ctaHref,
  placeholderLines = 3,
  children,
  testId = "locked-section",
}: {
  locked: boolean;
  heading: string;
  body: string;
  ctaLabel: string;
  benefits?: string[];
  ctaHref?: string;
  placeholderLines?: number;
  children: React.ReactNode;
  testId?: string;
}) {
  if (!locked) {
    return <div data-testid={`${testId}-unlocked`}>{children}</div>;
  }

  // The placeholder shapes and the unlock overlay share ONE grid cell, so the box
  // grows to the height of whichever is taller. Previously the overlay was
  // absolutely positioned over a fixed-height placeholder block inside an
  // `overflow-hidden` container, so a tall unlock panel (heading + body +
  // benefits + CTA, which wraps taller at 390px) was CLIPPED with no scrollbar —
  // exactly the "content cut off, no scrollbar" box the founder saw. Grid stacking
  // + top alignment means the content loads from the top and is never clipped.
  return (
    <div
      data-testid={testId}
      data-locked="true"
      className="grid rounded-xl border border-hairline"
    >
      {/* Inert placeholder shapes (decorative). Real content is intentionally NOT
          rendered while locked, so gated text never reaches the DOM. Its own
          `overflow-hidden` clips only the blurred bars to the rounded corners. */}
      <div
        aria-hidden
        className="col-start-1 row-start-1 overflow-hidden rounded-xl p-6 blur-[3px] pointer-events-none select-none"
        style={{ userSelect: "none" }}
      >
        <div className="space-y-3">
          {Array.from({ length: placeholderLines }).map((_, i) => (
            <div
              key={i}
              className="h-3 rounded bg-hairline"
              style={{ width: `${Math.max(40, 92 - i * 13)}%` }}
            />
          ))}
        </div>
      </div>

      {/* Calm unlock overlay — same grid cell, content top-aligned, box grows to
          fit it (never clipped). REGRESSIONS finding C: finding K left this at
          bg-paper/95, so the blurred bars still bled through 5% and the offer read
          as "very faded". Fully opaque now — nothing bleeds through behind the
          (also-strengthened) UpgradePrompt. Still calm, still not red. */}
      <div className="col-start-1 row-start-1 flex items-start justify-center rounded-xl bg-paper p-4">
        <UpgradePrompt
          heading={heading}
          body={body}
          benefits={benefits}
          ctaLabel={ctaLabel}
          ctaHref={ctaHref}
          compact
        />
      </div>
    </div>
  );
}
