"use client";

import { useId, useRef, useState, type ReactNode } from "react";

/**
 * Tabs — an accessible tab set for the results page's SECONDARY sections
 * (Questions / What this means / For your doctor). Tabs are correct here because
 * these are things a reader goes to deliberately, not things they scan for danger.
 *
 * Tabs are NEVER used for the parameters themselves — a reader must never have to
 * tap a panel to discover something is wrong with their creatinine. The parameter
 * results live above this component, always visible.
 *
 * ARIA: role="tablist" / "tab" / "tabpanel" with aria-selected, aria-controls and
 * aria-labelledby. Keyboard: ←/→ move between tabs (roving tabindex), Home/End
 * jump to the first/last. Tap targets are ≥44px. Each panel's content is in the
 * DOM; only the inactive panels are `hidden`, so assistive tech reads the active
 * one and gated content inside a tab is a LockedSection (never a hidden tab).
 */
export function Tabs({
  tabs,
  ariaLabel,
  testId = "tabs",
}: {
  tabs: Array<{ id: string; label: string; panel: ReactNode }>;
  ariaLabel: string;
  testId?: string;
}) {
  const [active, setActive] = useState(0);
  const uid = useId();
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (tabs.length === 0) return null;

  function focusTab(i: number) {
    const idx = (i + tabs.length) % tabs.length;
    setActive(idx);
    btnRefs.current[idx]?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      focusTab(i + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusTab(i - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusTab(0);
    } else if (e.key === "End") {
      e.preventDefault();
      focusTab(tabs.length - 1);
    }
  }

  return (
    <div data-testid={testId}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        data-testid="tab-list"
        className="flex flex-wrap gap-1 border-b border-hairline"
      >
        {tabs.map((tab, i) => {
          const selected = i === active;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                btnRefs.current[i] = el;
              }}
              role="tab"
              id={`${uid}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`${uid}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              data-testid={`tab-${tab.id}`}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`relative inline-flex min-h-11 items-center rounded-t-md px-4 text-sm ${
                selected
                  ? "border-b-2 border-brand font-bold text-ink"
                  : "border-b-2 border-transparent font-medium text-muted hover:text-ink"
              }`}
            >
              {tab.label}
              {/* Botanical-green active indicator (the brand token). Rendered as
                  its own element so it is assertable as visible, layered over the
                  border so the underline reads crisply on the hairline. */}
              {selected && (
                <span
                  data-testid="tab-active-indicator"
                  aria-hidden
                  className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-brand"
                />
              )}
            </button>
          );
        })}
      </div>

      {tabs.map((tab, i) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${uid}-panel-${tab.id}`}
          aria-labelledby={`${uid}-tab-${tab.id}`}
          data-testid={`tabpanel-${tab.id}`}
          hidden={i !== active}
          className="pt-6"
        >
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
