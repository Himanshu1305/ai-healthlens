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

  return (
    <div
      data-testid={testId}
      data-locked="true"
      className="relative overflow-hidden rounded-xl border border-hairline"
    >
      {/* Inert placeholder shapes. The real content is intentionally NOT rendered
          while locked, so gated text never reaches the DOM. Decorative only. */}
      <div
        aria-hidden
        className="pointer-events-none select-none p-6 blur-[3px]"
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

      {/* Calm unlock overlay. */}
      <div className="absolute inset-0 flex items-center justify-center bg-paper/80 p-4">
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
