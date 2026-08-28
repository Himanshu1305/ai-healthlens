/**
 * lib/compare/build.ts — pure builder for the parameter-centric comparison of
 * the user's last 3 reports (Day 9). No I/O; unit-tested directly.
 *
 * Rules (all enforced here, asserted by tests):
 *  - One row per parameter, one column per report, NEWEST column first.
 *  - Exact canonical_value in each cell — never rounded, never reformatted,
 *    never a percentage change.
 *  - Unit shown once (returned on the row, rendered in the parameter column).
 *  - Trend arrow ↑/↓ compares a cell to the NEXT OLDER column that has a value.
 *    Direction only. The arrow is NEVER coloured. For a parameter with a Day-7
 *    direction of higher/lower_is_better, a neutral text label may say "moving
 *    toward range" / "moving away from range"; for `balance`, arrow only.
 *  - Missing value → null cell (rendered as "—").
 *  - Only parameters present in ≥1 of the three reports appear. No empty rows.
 *  - Grouped by panel; a group with any flagged cell is expanded by default.
 */
import { directionFor } from "@/content/parameters/directions";
import { formatDmy, panelLabel } from "@/lib/dashboard/report-card";

export interface CompareParamInput {
  canonical: string;
  category: string | null;
  value: number | null;
  unit: string | null;
  flag: string;
}

export interface CompareReportInput {
  id: string;
  report_date: string | null;
  created_at: string;
  /** Whose report (decrypted, display-only). Distinguishes family members' reports. */
  patientName?: string | null;
  params: CompareParamInput[];
}

export type Arrow = "up" | "down" | null;

export interface CompareCell {
  value: number | null;
  display: string; // exact value or "—"
  flag: string;
  arrow: Arrow;
  trendLabel: string | null;
}

export interface CompareRow {
  canonical: string;
  unit: string;
  cells: CompareCell[]; // one per column, newest first
  anyFlagged: boolean;
}

export interface CompareGroup {
  key: string;
  label: string;
  rows: CompareRow[];
  expanded: boolean;
}

export interface CompareColumn {
  id: string;
  label: string;
  isUpload: boolean;
  /** Whose report — shown under the date to tell family members' reports apart. */
  patientName?: string | null;
}

export interface Comparison {
  columns: CompareColumn[];
  groups: CompareGroup[];
  enough: boolean; // false when < 2 reports
  reportCount: number;
}

const FLAGGED = new Set([
  "low",
  "high",
  "borderline_low",
  "borderline_high",
  "critical_low",
  "critical_high",
]);

/**
 * Batch 2, Phase 4 — clinical reading order for the Lipid group. Within the
 * lipid panel, parameters are shown most-clinically-actionable first (LDL, HDL,
 * Triglycerides, …) rather than in report first-appearance order. Matched by
 * canonical name; anything not listed keeps its first-appearance order after the
 * ordered set (via a stable sort with an Infinity key).
 */
export const LIPID_CLINICAL_ORDER: string[] = [
  "LDL Cholesterol",
  "HDL Cholesterol",
  "Triglycerides",
  "Total Cholesterol",
  "Non-HDL Cholesterol",
  "VLDL Cholesterol",
  "TC/HDL Ratio",
  "Lipoprotein(a)",
  "Apolipoprotein B",
  "Apolipoprotein A1",
  "ApoB/ApoA1 Ratio",
];
const LIPID_ORDER_INDEX = new Map(LIPID_CLINICAL_ORDER.map((n, i) => [n, i]));

/** Sort key placing known lipid params in clinical order, others left as-is. */
function lipidOrderKey(canonical: string): number {
  return LIPID_ORDER_INDEX.has(canonical)
    ? LIPID_ORDER_INDEX.get(canonical)!
    : Number.POSITIVE_INFINITY;
}

export type CellTone = "good" | "warn" | "critical" | "muted";

/** Cell tone from a flag. RED is reserved for critical only. */
export function cellTone(flag: string): CellTone {
  if (flag === "critical_low" || flag === "critical_high") return "critical";
  if (flag === "normal") return "good";
  if (FLAGGED.has(flag)) return "warn";
  return "muted";
}

/** newest first by report_date (fallback created_at). */
function sortDesc(reports: readonly CompareReportInput[]): CompareReportInput[] {
  const key = (r: CompareReportInput) => new Date(r.report_date ?? r.created_at).getTime();
  return [...reports].sort((a, b) => key(b) - key(a));
}

function columnLabel(r: CompareReportInput): { label: string; isUpload: boolean } {
  return r.report_date
    ? { label: formatDmy(r.report_date), isUpload: false }
    : { label: `Uploaded ${formatDmy(r.created_at)}`, isUpload: true };
}

/** Disambiguate columns that would render the same label (same date). */
function disambiguate(cols: CompareColumn[]): CompareColumn[] {
  const counts = new Map<string, number>();
  for (const c of cols) counts.set(c.label, (counts.get(c.label) ?? 0) + 1);
  const seen = new Map<string, number>();
  return cols.map((c) => {
    if ((counts.get(c.label) ?? 0) <= 1) return c;
    const n = (seen.get(c.label) ?? 0) + 1;
    seen.set(c.label, n);
    return { ...c, label: `${c.label} (${n})` };
  });
}

function trendLabelFor(direction: string, arrow: Arrow): string | null {
  if (!arrow || direction === "balance") return null;
  const improving =
    (direction === "higher_is_better" && arrow === "up") ||
    (direction === "lower_is_better" && arrow === "down");
  return improving ? "moving toward range" : "moving away from range";
}

export function buildComparison(reportsIn: readonly CompareReportInput[]): Comparison {
  const reports = sortDesc(reportsIn).slice(0, 3);
  const enough = reports.length >= 2;

  const columns: CompareColumn[] = disambiguate(
    reports.map((r) => {
      const { label, isUpload } = columnLabel(r);
      const name = (r.patientName ?? "").trim();
      return { id: r.id, label, isUpload, patientName: name || null };
    }),
  );

  // Collect parameters keyed by canonical, preserving first-appearance order.
  interface Acc {
    canonical: string;
    category: string | null;
    unit: string;
    perColumn: Array<{ value: number | null; flag: string }>;
  }
  const byCanonical = new Map<string, Acc>();
  reports.forEach((r, colIdx) => {
    for (const p of r.params) {
      const name = (p.canonical ?? "").trim();
      if (!name) continue;
      let acc = byCanonical.get(name);
      if (!acc) {
        acc = {
          canonical: name,
          category: p.category ?? null,
          unit: (p.unit ?? "").trim(),
          perColumn: reports.map(() => ({ value: null as number | null, flag: "unparsed" })),
        };
        byCanonical.set(name, acc);
      }
      if (!acc.category && p.category) acc.category = p.category;
      if (!acc.unit && p.unit) acc.unit = p.unit.trim();
      acc.perColumn[colIdx] = { value: p.value, flag: p.flag };
    }
  });

  // Build rows with trend arrows (compare to the next older column with a value).
  const rows: Array<{ groupKey: string; row: CompareRow }> = [];
  for (const acc of byCanonical.values()) {
    const direction = directionFor(acc.canonical);
    let anyFlagged = false;
    const cells: CompareCell[] = acc.perColumn.map((c, i) => {
      if (c.value === null) {
        return { value: null, display: "—", flag: c.flag, arrow: null, trendLabel: null };
      }
      if (FLAGGED.has(c.flag)) anyFlagged = true;
      // Next older column (j > i) that has a value.
      let arrow: Arrow = null;
      for (let j = i + 1; j < acc.perColumn.length; j++) {
        const older = acc.perColumn[j].value;
        if (older === null) continue;
        arrow = c.value > older ? "up" : c.value < older ? "down" : null;
        break;
      }
      return {
        value: c.value,
        display: String(c.value),
        flag: c.flag,
        arrow,
        trendLabel: trendLabelFor(direction, arrow),
      };
    });
    rows.push({
      groupKey: (acc.category ?? "other").toLowerCase() || "other",
      row: { canonical: acc.canonical, unit: acc.unit, cells, anyFlagged },
    });
  }

  // Group by panel, preserving first-appearance order of groups + rows.
  const groupOrder: string[] = [];
  const grouped = new Map<string, CompareRow[]>();
  for (const { groupKey, row } of rows) {
    if (!grouped.has(groupKey)) {
      grouped.set(groupKey, []);
      groupOrder.push(groupKey);
    }
    grouped.get(groupKey)!.push(row);
  }
  const groups: CompareGroup[] = groupOrder.map((key) => {
    const groupRows = grouped.get(key)!;
    // Phase 4: within the Lipid group, present parameters in clinical order
    // (LDL first). Stable sort keeps non-lipid/unknown rows in their original
    // first-appearance order; other groups are unaffected.
    const orderedRows = [...groupRows].sort(
      (a, b) => lipidOrderKey(a.canonical) - lipidOrderKey(b.canonical),
    );
    const expanded = orderedRows.some((r) => r.anyFlagged);
    return { key, label: panelLabel(key), rows: orderedRows, expanded };
  });

  return { columns, groups, enough, reportCount: reports.length };
}
