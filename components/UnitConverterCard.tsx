"use client";

import { useTranslations } from "next-intl";
import { ArrowLeftRight } from "lucide-react";
import { useUnitSystem } from "@/components/UnitProvider";
import { getConversion, toSI, round } from "@/lib/units";

/**
 * Day 8 unit converter. Client island: shows representative values for a
 * parameter in both conventional and SI units, and toggles which unit is primary
 * for the table. The choice comes from UnitProvider so it persists across
 * navigation. Renders nothing when the parameter has no SI conversion.
 *
 * Display only — the canonical stored value is never changed.
 */
export function UnitConverterCard({
  canonical,
  samples,
}: {
  canonical: string;
  samples: number[];
}) {
  const t = useTranslations("parameters");
  const { system, toggle } = useUnitSystem();
  const conv = getConversion(canonical);
  if (!conv || samples.length === 0) return null;

  const primaryUnit = system === "si" ? conv.si : conv.conventional;
  const secondaryUnit = system === "si" ? conv.conventional : conv.si;

  const rows = samples.map((v) => {
    const siVal = toSI(v, conv)!;
    const primary =
      system === "si"
        ? `${round(siVal, conv.siPrecision)} ${conv.si}`
        : `${round(v, conv.conventionalPrecision)} ${conv.conventional}`;
    const secondary =
      system === "si"
        ? `${round(v, conv.conventionalPrecision)} ${conv.conventional}`
        : `${round(siVal, conv.siPrecision)} ${conv.si}`;
    return { key: v, primary, secondary };
  });

  return (
    <section
      className="rounded-xl border border-hairline bg-surface p-5"
      data-testid="unit-converter"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-serif text-lg font-semibold text-ink">
          {t("unitConverterTitle", { name: canonical })}
        </h2>
        <button
          type="button"
          onClick={toggle}
          data-testid="unit-toggle"
          data-system={system}
          aria-label={t("unitToggleTo", { unit: secondaryUnit })}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-hairline px-3 py-2 text-sm font-medium text-ink hover:border-brand/50"
        >
          <ArrowLeftRight className="size-4 shrink-0" aria-hidden />
          {t("unitToggleTo", { unit: secondaryUnit })}
        </button>
      </div>

      <p className="mb-3 text-sm text-muted">
        {t("unitShowing", { unit: primaryUnit })}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" data-testid="unit-table">
          <thead>
            <tr className="border-b border-hairline">
              <th scope="col" className="py-2 pr-4 font-medium text-ink">
                {t("unitColPrimary", { unit: primaryUnit })}
              </th>
              <th scope="col" className="py-2 font-medium text-muted">
                {t("unitColSecondary", { unit: secondaryUnit })}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key} className="border-b border-hairline">
                <td className="py-2 pr-4 tabular-nums font-medium text-ink" data-testid="unit-primary">
                  {r.primary}
                </td>
                <td className="py-2 tabular-nums text-muted" data-testid="unit-secondary">
                  {r.secondary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="pt-3 text-xs text-muted">
        {t("citation")}: [{conv.source.body}
        {conv.source.year ? `, ${conv.source.year}` : ""}]
      </p>
    </section>
  );
}
