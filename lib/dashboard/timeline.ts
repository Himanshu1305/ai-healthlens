/** lib/dashboard/timeline.ts — group reports into year buckets (pure). */
export interface ReportRow {
  id: string;
  created_at: string;
  report_type: string;
  status: string;
}

export interface YearGroup {
  year: number;
  reports: ReportRow[];
}

/** Newest-first, grouped by calendar year (year headings, newest year first). */
export function groupReportsByYear(reports: readonly ReportRow[]): YearGroup[] {
  const sorted = [...reports].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  const map = new Map<number, ReportRow[]>();
  for (const r of sorted) {
    const y = new Date(r.created_at).getFullYear();
    if (!map.has(y)) map.set(y, []);
    map.get(y)!.push(r);
  }
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, rs]) => ({ year, reports: rs }));
}
