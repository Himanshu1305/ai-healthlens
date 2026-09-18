"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import type { NavPanel } from "@/lib/nav-panels";

/**
 * Mobile Parameters accordion (N3, N7) — the PRIMARY mobile pattern, never a
 * fallback. Tap "Parameters" to expand the panels; tap a panel to expand its
 * parameters. Only one panel is open at a time. Interaction is tap, never hover.
 * Every row is ≥44px (A2). State lives in this component, so it survives a re-render
 * (A4). Toggle buttons stopPropagation so they don't trip the parent panel's
 * click-to-close; parameter links call onNavigate to close the whole menu.
 */
export function ParametersAccordion({
  panels,
  onNavigate,
}: {
  panels: NavPanel[];
  onNavigate: () => void;
}) {
  const t = useTranslations("nav");
  const [open, setOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div data-testid="mobile-parameters-accordion">
      <button
        type="button"
        data-testid="mobile-nav-parameters"
        aria-expanded={open}
        onClick={(e) => {
          stop(e);
          setOpen((o) => !o);
        }}
        className="flex min-h-11 w-full items-center justify-between rounded-md px-2 text-ink hover:bg-surface"
      >
        <span>{t("parameters")}</span>
        <ChevronDown
          className={`size-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul className="space-y-1 pt-1 pl-2" data-testid="mobile-panel-list">
          {/* A direct path to the full list, at the top of the expanded accordion
              (BIGBATCH 1.2) — matches the desktop mega menu. */}
          <li>
            <Link
              href="/parameters"
              data-testid="mega-all-parameters"
              onClick={onNavigate}
              className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand hover:bg-surface"
            >
              {t("allParameters")}
            </Link>
          </li>
          {/* The pattern + condition hubs (matches the desktop mega menu). */}
          <li>
            <Link
              href="/patterns"
              data-testid="mobile-nav-patterns"
              onClick={onNavigate}
              className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand hover:bg-surface"
            >
              Patterns
            </Link>
          </li>
          <li>
            <Link
              href="/conditions"
              data-testid="mobile-nav-conditions"
              onClick={onNavigate}
              className="flex min-h-11 items-center rounded-md px-2 text-sm font-medium text-brand hover:bg-surface"
            >
              Conditions
            </Link>
          </li>
          {panels.map((p) => {
            const isOpen = activePanel === p.key;
            return (
              <li key={p.key}>
                <button
                  type="button"
                  data-testid={`mobile-panel-${p.slug}`}
                  aria-expanded={isOpen}
                  onClick={(e) => {
                    stop(e);
                    setActivePanel(isOpen ? null : p.key);
                  }}
                  className="flex min-h-11 w-full items-center justify-between rounded-md px-2 font-serif text-ink hover:bg-surface"
                >
                  <span>{p.name}</span>
                  <ChevronDown
                    className={`size-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
                {isOpen && (
                  <ul
                    className="space-y-1 pt-1 pl-3"
                    data-testid={`mobile-panel-params-${p.slug}`}
                  >
                    {p.params.map((pr) => (
                      <li key={pr.slug}>
                        <Link
                          href={`/parameters/${pr.slug}`}
                          data-testid="mobile-param-link"
                          onClick={onNavigate}
                          className="flex min-h-11 items-center rounded-md px-2 text-sm text-ink hover:bg-surface"
                        >
                          {pr.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
