"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Check, HelpCircle } from "lucide-react";

/**
 * PanelGroup — a collapsible group of WITHIN-RANGE parameter cards (Phase 4).
 * Collapsed by default on BOTH viewports (a reader goes to within-range results
 * deliberately; the out-of-range results are already expanded above).
 *
 * The header answers the implicit question "what will I find if I click this?"
 * (the progressive-disclosure rule): panel name + count + "all within range" —
 * nothing that needs the reader. This is why within-range results can collapse
 * without hiding anything that warrants attention.
 *
 * Expanding shows the SAME full card, one-liner included — the children are the
 * real ParameterCards (server-rendered, passed in). Collapsing toggles visibility
 * only; it never strips explanation. Never used for a flagged or critical value.
 */
export function PanelGroup({
  label,
  count,
  children,
  statusLabel,
  tone = "good",
  testId = "panel-group",
  countText,
}: {
  label: string;
  count: number;
  children: ReactNode;
  /** e.g. "all within range". */
  statusLabel: string;
  /** "good" (within range, green tick) or "muted" (couldn't compare). Never red. */
  tone?: "good" | "muted";
  testId?: string;
  /** The "N results" words in the reader's language; absent → English. */
  countText?: string;
}) {
  const [open, setOpen] = useState(false);
  const countLabel = countText ?? (count === 1 ? "1 result" : `${count} results`);
  const Icon = tone === "muted" ? HelpCircle : Check;
  const iconCls = tone === "muted" ? "text-muted" : "text-status-good";

  return (
    <section data-testid={testId} data-open={open} className="rounded-lg border border-hairline">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        data-testid="panel-group-toggle"
        className="flex min-h-11 w-full items-center justify-between gap-3 p-card text-left"
      >
        <span className="flex items-center gap-2">
          <Icon className={`size-4 shrink-0 ${iconCls}`} aria-hidden />
          <span className="font-medium text-ink">{label}</span>
        </span>
        <span className="flex items-center gap-2 text-sm text-muted">
          <span className="tabular-nums">
            {countLabel}, {statusLabel}
          </span>
          <ChevronDown
            aria-hidden
            className={`size-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {/* Body rendered in the DOM; visibility toggles on expand. */}
      <div data-testid="panel-group-body" className={`${open ? "block" : "hidden"} space-y-block p-card pt-0`}>
        {children}
      </div>
    </section>
  );
}
