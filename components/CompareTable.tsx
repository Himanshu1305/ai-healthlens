"use client";

import { Fragment, useState } from "react";
import { Check, TriangleAlert, OctagonAlert, HelpCircle, ChevronDown } from "lucide-react";
import { cellTone, type Comparison, type CompareCell, type CellTone } from "@/lib/compare/build";

const TONE: Record<CellTone, { text: string; Icon: typeof Check; label: string }> = {
  good: { text: "text-status-good", Icon: Check, label: "within range" },
  warn: { text: "text-status-warn", Icon: TriangleAlert, label: "outside range" },
  critical: { text: "text-status-critical", Icon: OctagonAlert, label: "critical" },
  muted: { text: "text-muted", Icon: HelpCircle, label: "not read" },
};

function Cell({ cell }: { cell: CompareCell }) {
  if (cell.value === null) {
    return (
      <td className="px-3 py-2 text-center text-muted tabular-nums">
        <span aria-label="not tested in this report">—</span>
      </td>
    );
  }
  const tone = cellTone(cell.flag);
  const c = TONE[tone];
  const Icon = c.Icon;
  const flagged = tone === "warn" || tone === "critical";
  return (
    <td className="px-3 py-2 align-top tabular-nums">
      <span className="inline-flex items-center gap-1">
        <span className={flagged ? `font-medium ${c.text}` : "text-ink"}>{cell.display}</span>
        {/* Trend arrow — direction only, NEVER coloured. */}
        {cell.arrow && (
          <span
            className="text-muted"
            aria-label={cell.arrow === "up" ? "higher than the older report" : "lower than the older report"}
          >
            {cell.arrow === "up" ? "↑" : "↓"}
          </span>
        )}
        {flagged && <Icon className={`size-3.5 shrink-0 ${c.text}`} aria-hidden />}
        {flagged && <span className="sr-only">{c.label}</span>}
      </span>
      {cell.trendLabel && (
        <span className="block pt-0.5 text-xs text-muted">{cell.trendLabel}</span>
      )}
    </td>
  );
}

export function CompareTable({
  comparison,
  oneLiners = {},
}: {
  comparison: Comparison;
  /** Redesign Phase 7: canonical → the one-liner (what this parameter IS). Shown
   * under each row so the comparison explains, not just tabulates. Always visible
   * (education, not gated interpretation). */
  oneLiners?: Record<string, string>;
}) {
  const { columns, groups } = comparison;
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(groups.filter((g) => !g.expanded).map((g) => g.key)),
  );

  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <div
      className="overflow-x-auto rounded-xl border border-hairline"
      data-testid="compare-scroll"
    >
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-surface text-left">
            <th className="sticky left-0 z-10 bg-surface px-3 py-2 font-medium text-ink">
              Parameter
            </th>
            {columns.map((col) => (
              <th
                key={col.id}
                className="whitespace-nowrap px-3 py-2 font-medium text-ink tabular-nums"
              >
                <span className="block">{col.label}</span>
                {col.patientName && (
                  <span
                    className="block text-xs font-normal text-muted"
                    data-testid="compare-patient-name"
                  >
                    {col.patientName}
                  </span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const isCollapsed = collapsed.has(group.key);
            return (
              <Fragment key={group.key}>
                <tr className="border-t border-hairline bg-paper">
                  <td colSpan={columns.length + 1} className="p-0">
                    <button
                      type="button"
                      onClick={() => toggle(group.key)}
                      aria-expanded={!isCollapsed}
                      data-testid="compare-group-toggle"
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-muted hover:text-ink"
                    >
                      <ChevronDown
                        className={`size-4 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                        aria-hidden
                      />
                      {group.label}
                    </button>
                  </td>
                </tr>
                {!isCollapsed &&
                  group.rows.map((row) => (
                    <Fragment key={row.canonical}>
                      {/* Value row — parameter name + unit, then the value in each
                          report's column. Name and value come BEFORE the one-liner
                          explanation, which renders in its own row below (finding 1). */}
                      <tr
                        className="border-t border-hairline align-top"
                        data-testid="compare-row"
                      >
                        <th
                          scope="row"
                          className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-normal text-ink"
                        >
                          <span className="block font-medium">{row.canonical}</span>
                          {row.unit && <span className="block text-xs text-muted">{row.unit}</span>}
                        </th>
                        {row.cells.map((cell, i) => (
                          <Cell key={i} cell={cell} />
                        ))}
                      </tr>
                      {/* One-liner (what this parameter IS) — a full-width row BELOW
                          the values, so the reader sees the name and number first,
                          then the elaboration. Always visible (education, not gated). */}
                      {oneLiners[row.canonical] && (
                        <tr className="align-top" data-testid="compare-oneliner-row">
                          <td
                            colSpan={columns.length + 1}
                            className="px-3 pb-2 pt-0"
                          >
                            <span
                              data-testid="compare-oneliner"
                              className="block whitespace-normal text-xs font-normal text-ink/70"
                            >
                              {oneLiners[row.canonical]}
                            </span>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
