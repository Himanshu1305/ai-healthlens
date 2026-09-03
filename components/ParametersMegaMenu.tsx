"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { NavPanel } from "@/lib/nav-panels";

/**
 * Desktop-only Parameters mega menu (N3, N7). Hover (or click/focus) the trigger to
 * open a two-column panel: panels on the left, the hovered panel's parameters on the
 * right. Closes on outside click and Escape, returning focus to the trigger (A3).
 * Arrow keys move between panels. The parameter column scrolls WITHIN its container
 * so a long panel (CBC has 21) never pushes the page (journey step 15). The whole
 * menu is `hidden md:block` — at 390px the accordion is used instead, never this.
 */
export function ParametersMegaMenu({ panels }: { panels: NavPanel[] }) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (panels.length === 0) {
    return (
      <Link href="/parameters" className="text-muted hover:text-ink">
        {t("parameters")}
      </Link>
    );
  }

  const activePanel = panels[active] ?? panels[0];

  function onPanelKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, panels.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    }
  }

  return (
    <div
      className="relative hidden md:block"
      ref={containerRef}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        ref={triggerRef}
        type="button"
        data-testid="nav-parameters"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 text-muted hover:text-ink"
      >
        {t("parameters")}
        <ChevronDown className="size-4" aria-hidden />
      </button>

      {open && (
        <nav
          role="navigation"
          aria-label="Parameters menu"
          data-testid="parameters-mega-menu"
          className="absolute left-0 z-30 flex w-[640px] max-w-[90vw] translate-y-2 overflow-hidden rounded-xl border border-hairline bg-surface shadow-lg"
        >
          {/* Left column — panels. */}
          <ul
            className="max-h-[60vh] w-56 shrink-0 overflow-y-auto border-r border-hairline p-2"
            onKeyDown={onPanelKeyDown}
          >
            {panels.map((p, i) => (
              <li key={p.key}>
                <button
                  type="button"
                  data-testid={`mega-panel-${p.slug}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  aria-current={i === active}
                  className={`flex min-h-11 w-full items-center rounded-md px-3 text-left font-serif text-sm ${
                    i === active ? "bg-paper text-brand" : "text-ink hover:text-brand"
                  }`}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>

          {/* Right column — the active panel's parameters (scrolls within container). */}
          <div className="flex min-w-0 flex-1 flex-col">
            <ul
              data-testid="mega-params"
              className="grid max-h-[52vh] grid-cols-2 gap-x-2 overflow-y-auto p-2"
            >
              {activePanel.params.map((pr) => (
                <li key={pr.slug}>
                  <Link
                    href={`/parameters/${pr.slug}`}
                    data-testid="mega-param-link"
                    onClick={() => setOpen(false)}
                    className="flex min-h-11 items-center rounded-md px-3 text-sm text-ink hover:bg-paper"
                  >
                    {pr.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="border-t border-hairline p-2 text-right">
              <Link
                href="/parameters"
                data-testid="mega-view-all"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-brand hover:underline"
              >
                {t("viewAllParameters")}
              </Link>
            </div>
          </div>
        </nav>
      )}
    </div>
  );
}
