import { getTranslations } from "next-intl/server";

/**
 * Day 8 (Phase 4.2) — an annotated SYNTHETIC lab report. Never a real patient
 * report and never a real lab's branding. Built as a real <table> with numbered
 * callout markers on each column, and a text legend explaining each zone (result,
 * unit, reference interval, method, flag) — every callout has a text label, so it
 * is accessible and not image-only. Responsive: the table scrolls inside its own
 * container at narrow widths, so the page never scrolls sideways.
 *
 * Flags render in amber (design-system status), never raw red — the "values in
 * red" page explains that real reports use red for out-of-range values.
 */

interface Row {
  test: string;
  result: string;
  unit: string;
  interval: string;
  method: string;
  flag?: string;
}

const ROWS: Row[] = [
  { test: "Haemoglobin", result: "10.8", unit: "g/dL", interval: "13.0–17.0", method: "Photometry", flag: "L" },
  { test: "Fasting Glucose", result: "105", unit: "mg/dL", interval: "70–100", method: "Hexokinase", flag: "H" },
  { test: "TSH", result: "2.4", unit: "µIU/mL", interval: "0.4–4.0", method: "CLIA" },
];

const COLS = [
  { n: 1, key: "test", head: "Test" },
  { n: 2, key: "result", head: "Result" },
  { n: 3, key: "unit", head: "Unit" },
  { n: 4, key: "interval", head: "Biological Reference Interval" },
  { n: 5, key: "method", head: "Method" },
  { n: 6, key: "flag", head: "Flag" },
] as const;

export async function DummyReport() {
  const t = await getTranslations("mechanics");

  return (
    <figure
      className="rounded-xl border border-hairline bg-surface p-4 sm:p-5"
      data-testid="dummy-report"
      aria-label={t("dummyReportAria")}
    >
      <figcaption className="mb-3 text-xs font-medium uppercase tracking-wide text-status-warn">
        {t("dummyReportCaption")}
      </figcaption>

      <p className="mb-3 font-serif text-sm font-semibold text-ink">
        {t("dummyReportLabName")}
      </p>

      <div className="mb-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" data-testid="dummy-report-table">
          <caption className="sr-only">{t("dummyReportTableCaption")}</caption>
          <thead>
            <tr className="border-b border-hairline">
              {COLS.map((c) => (
                <th key={c.key} scope="col" className="whitespace-nowrap py-2 pr-4 font-medium text-ink">
                  <span className="mr-1 inline-flex size-4 items-center justify-center rounded-full bg-brand/10 text-[10px] font-semibold text-brand">
                    {c.n}
                  </span>
                  {c.head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.test} className="border-b border-hairline align-top">
                <td className="whitespace-nowrap py-2 pr-4 text-ink">{r.test}</td>
                <td className="py-2 pr-4 tabular-nums text-ink">{r.result}</td>
                <td className="whitespace-nowrap py-2 pr-4 text-muted">{r.unit}</td>
                <td className="whitespace-nowrap py-2 pr-4 tabular-nums text-muted">{r.interval}</td>
                <td className="whitespace-nowrap py-2 pr-4 text-muted">{r.method}</td>
                <td className="py-2 font-medium text-status-warn">{r.flag ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Callout legend — each zone has a text label (accessible, not image-only). */}
      <ol className="space-y-1 text-sm text-muted" data-testid="report-callouts">
        {[
          t("calloutTest"),
          t("calloutResult"),
          t("calloutUnit"),
          t("calloutInterval"),
          t("calloutMethod"),
          t("calloutFlag"),
        ].map((text, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-semibold text-brand">
              {i + 1}
            </span>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}
