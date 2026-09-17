"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";

export interface BrowserParam {
  canonical: string;
  slug: string;
  aka: string[];
}
export interface BrowserGroup {
  key: string;
  name: string;
  slug: string; // panel pillar slug
  params: BrowserParam[];
}

/**
 * ParametersBrowser — NAV_UX Fix 2. A two-level, panel-grouped index of the
 * English /parameters page: a stack of bordered panel cards (Level 1) that each
 * toggle their parameter list open/closed inline beneath the card (Level 2).
 *
 * Multiple panels open at once (never single-select); an "Expand all / Collapse
 * all" control; and the filter box works across every panel — a collapsed panel
 * that contains a match auto-expands, and a term found in several panels expands
 * all of them. All panels start collapsed. The parameter tiles keep the exact
 * previous design, link and URL (/parameters/[slug]); the panel heading still
 * links to the pillar (/parameters/panels/[slug]).
 */
export function ParametersBrowser({ groups }: { groups: BrowserGroup[] }) {
  const t = useTranslations("parameters");
  const [q, setQ] = useState("");
  const [openKeys, setOpenKeys] = useState<Set<string>>(new Set());

  const query = q.trim().toLowerCase();
  const filtering = query.length > 0;

  // Per-panel matches for the current filter (empty query → all params).
  const perPanel = useMemo(
    () =>
      groups.map((g) => {
        const matched = filtering
          ? g.params.filter(
              (p) =>
                p.canonical.toLowerCase().includes(query) ||
                p.aka.some((a) => a.toLowerCase().includes(query)),
            )
          : g.params;
        return { group: g, matched };
      }),
    [groups, query, filtering],
  );

  const anyMatch = perPanel.some((p) => p.matched.length > 0);

  const toggle = (key: string) =>
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const allKeys = groups.map((g) => g.key);
  const allOpen = allKeys.length > 0 && allKeys.every((k) => openKeys.has(k));
  const toggleAll = () => setOpenKeys(allOpen ? new Set() : new Set(allKeys));

  return (
    <div className="pt-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("indexFilterPlaceholder")}
          aria-label={t("indexFilterLabel")}
          data-testid="parameters-filter"
          className="w-full flex-1 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm text-ink outline-none placeholder:text-muted focus:border-brand/50"
        />
        {/* Expand all / Collapse all — right-aligned beside the filter. Disabled
            while filtering, when the open set is driven by the matches instead. */}
        <button
          type="button"
          onClick={toggleAll}
          disabled={filtering}
          data-testid="panels-toggle-all"
          aria-pressed={allOpen}
          className="shrink-0 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink hover:border-brand/50 disabled:opacity-50"
        >
          {/* English-only page (Fix 2 scope) — literal labels, so no new keys are
              added to the parameters namespace (which enforces cross-locale parity). */}
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>

      {filtering && !anyMatch ? (
        <p className="text-muted" data-testid="parameters-nomatch">
          {t("indexNoMatch")}
        </p>
      ) : (
        <div className="space-y-3">
          {perPanel.map(({ group: g, matched }) => {
            // While filtering, a panel with a match is force-open; otherwise the
            // manual open set decides. Panels with no match stay collapsed.
            const open = filtering ? matched.length > 0 : openKeys.has(g.key);
            const shown = filtering ? matched : g.params;
            const count = filtering ? matched.length : g.params.length;
            const regionId = `panel-region-${g.key}`;
            return (
              <div
                key={g.key}
                data-testid="panel-card"
                data-panel={g.key}
                data-open={open ? "true" : "false"}
                className={[
                  "overflow-hidden rounded-xl border bg-surface",
                  open ? "border-brand/60" : "border-hairline",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() => toggle(g.key)}
                  disabled={filtering}
                  aria-expanded={open}
                  aria-controls={regionId}
                  data-testid={`panel-card-button-${g.key}`}
                  className={[
                    "flex w-full items-center justify-between gap-3 px-5 py-4 text-left",
                    open ? "border-l-2 border-brand bg-brand/10" : "hover:bg-paper",
                    filtering ? "cursor-default" : "",
                  ].join(" ")}
                >
                  <span className="flex flex-col">
                    <span className="font-serif text-lg font-semibold text-ink">{g.name}</span>
                    <span className="text-sm text-muted" data-testid={`panel-count-${g.key}`}>
                      {count} {count === 1 ? "parameter" : "parameters"}
                    </span>
                  </span>
                  <ChevronDown
                    aria-hidden
                    className={`size-5 shrink-0 text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
                  />
                </button>

                {/* Level 2 — the parameter list, animated open/closed with the
                    grid-rows 0fr↔1fr technique (smooth, no fixed max-height). */}
                <div
                  id={regionId}
                  className={`grid transition-all duration-200 ease-in-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                >
                  {/* `inert` while collapsed keeps the clipped tiles out of the tab
                      order + a11y tree (the grid/overflow trick alone would leave
                      them focusable). */}
                  <div className="overflow-hidden" {...(open ? {} : { inert: true })}>
                    <div className="space-y-3 px-5 pb-5">
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {shown.map((p) => (
                          <li key={p.slug}>
                            <Link
                              href={`/parameters/${p.slug}`}
                              className="flex flex-col rounded-lg border border-hairline bg-surface px-3 py-2 hover:border-brand/50"
                            >
                              <span className="text-sm font-medium text-ink">{p.canonical}</span>
                              {p.aka.length > 0 && (
                                <span className="text-xs text-muted">{p.aka.slice(0, 4).join(", ")}</span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <p className="text-sm">
                        <Link
                          href={`/parameters/panels/${g.slug}`}
                          data-testid={`panel-pillar-${g.key}`}
                          className="font-medium text-brand hover:underline"
                        >
                          {g.name} →
                        </Link>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
