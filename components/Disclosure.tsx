"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Day 7 (D3) progressive disclosure. On mobile the body is collapsed behind a
 * tap target to cut scroll; on desktop it is always shown. The body is ALWAYS
 * rendered in the DOM (server-rendered, never lazy-loaded) so crawlers and AI
 * engines read the full content whether or not a human expands it. Only the
 * visual display toggles — this is a density affordance, not a data-fetch.
 */
export function Disclosure({
  title,
  children,
  testId,
  defaultOpen = false,
  level = 2,
}: {
  title: string;
  children: ReactNode;
  testId?: string;
  defaultOpen?: boolean;
  level?: 2 | 3;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Heading = level === 3 ? "h3" : "h2";
  const titleCls =
    level === 3
      ? "font-serif text-base font-semibold text-ink"
      : "font-serif text-xl font-semibold text-ink";

  return (
    <section className="mb-section" data-testid={testId} data-disclosure>
      {/* Mobile: a real button (≥44px) that toggles the body. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left sm:hidden"
      >
        <span className={titleCls}>{title}</span>
        <ChevronDown
          aria-hidden
          className={`size-5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Desktop: a plain heading, always expanded. */}
      <Heading className={`hidden sm:block ${titleCls}`}>{title}</Heading>

      {/* Body: always in the HTML; only its visibility toggles on mobile. */}
      <div
        data-disclosure-body
        className={`${open ? "block" : "hidden"} sm:block`}
      >
        {children}
      </div>
    </section>
  );
}
