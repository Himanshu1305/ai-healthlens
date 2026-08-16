import { getTranslations } from "next-intl/server";
import { CheckCircle, AlertTriangle, ShieldAlert } from "lucide-react";
import type { ValueBand, ValueBandSet } from "@/content/parameters/types";

/**
 * Day 8 exact-value bands. Server-rendered (content in the initial HTML so AI
 * crawlers read it). Renders an answer-first question heading, a REAL <table>
 * per band set (colour + icon + label — never red unless a band is a genuine
 * critical/panic level), an in-page table of contents, and per-band subsections
 * that name the exact searched values in prose. Parameters without an
 * authoritative banding render the honest fallback instead (handled by the page).
 */

type Tone = "good" | "warn" | "critical";

function toneOf(band: ValueBand): Tone {
  if (band.critical) return "critical";
  return /\b(usual|normal|optimal|desirable|protective|sufficien|acceptable|reassur)/i.test(
    band.label,
  )
    ? "good"
    : "warn";
}

const TONE_STYLE: Record<Tone, { cls: string; Icon: typeof CheckCircle }> = {
  good: { cls: "text-status-good", Icon: CheckCircle },
  warn: { cls: "text-status-warn", Icon: AlertTriangle },
  critical: { cls: "text-status-critical", Icon: ShieldAlert },
};

function num(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function rangeText(band: ValueBand): string {
  const u = band.unit;
  if (band.low === null && band.high !== null) return `Below ${num(band.high)} ${u}`;
  if (band.low !== null && band.high === null) return `${num(band.low)} ${u} and above`;
  if (band.low !== null && band.high !== null)
    return `${num(band.low)}–${num(band.high)} ${u}`;
  return u;
}

function anchorId(setIdx: number, bandIdx: number): string {
  return `band-${setIdx}-${bandIdx}`;
}

export async function ValueBands({
  sets,
  canonical,
  primaryExample,
}: {
  sets: ValueBandSet[];
  canonical: string;
  primaryExample: string;
}) {
  const t = await getTranslations("parameters");

  return (
    <section data-testid="value-bands" id="value-bands">
      <h2 className="mb-2 font-serif text-xl font-semibold text-ink">
        {t("valuesHeading", { name: canonical, value: primaryExample })}
      </h2>
      <p className="mb-4 leading-relaxed text-muted" data-testid="value-bands-lede">
        {t("valuesLede", { name: canonical })}
      </p>

      {/* In-page table of contents (anchor links to each band). */}
      <nav className="mb-6 rounded-lg border border-hairline bg-surface p-4" aria-label={t("onThisPage")}>
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">
          {t("onThisPage")}
        </p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {sets.flatMap((set, si) =>
            set.bands.map((band, bi) => (
              <li key={anchorId(si, bi)}>
                <a href={`#${anchorId(si, bi)}`} className="text-brand hover:underline">
                  {band.label}
                  {set.scopeLabel ? ` (${set.scopeLabel})` : ""}
                </a>
              </li>
            )),
          )}
        </ul>
      </nav>

      {sets.map((set, si) => (
        <div key={si} className="mb-6">
          {set.scopeLabel && (
            <h3 className="mb-2 font-serif text-base font-semibold text-ink" data-testid="band-scope">
              {set.scopeLabel}
            </h3>
          )}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm" data-testid="band-table">
              <caption className="sr-only">
                {t("bandTableCaption", { name: canonical })}
              </caption>
              <thead>
                <tr className="border-b border-hairline">
                  <th scope="col" className="py-2 pr-4 font-medium text-ink">{t("bandColResult")}</th>
                  <th scope="col" className="py-2 pr-4 font-medium text-ink">{t("bandColBand")}</th>
                  <th scope="col" className="py-2 font-medium text-ink">{t("bandColSource")}</th>
                </tr>
              </thead>
              <tbody>
                {set.bands.map((band, bi) => {
                  const tone = toneOf(band);
                  const { cls, Icon } = TONE_STYLE[tone];
                  return (
                    <tr key={bi} className="border-b border-hairline align-top">
                      <td className="py-2 pr-4 tabular-nums text-ink">
                        <a href={`#${anchorId(si, bi)}`} className="hover:underline">
                          {rangeText(band)}
                        </a>
                      </td>
                      <td className="py-2 pr-4">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${cls}`}>
                          <Icon className="size-4 shrink-0" aria-hidden />
                          <span>{band.label}</span>
                        </span>
                      </td>
                      <td className="py-2 text-muted">
                        {band.source.body}
                        {band.source.year ? ` (${band.source.year})` : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {/* Per-band subsections — each names the exact searched values in prose. */}
      <div className="space-y-6">
        {sets.flatMap((set, si) =>
          set.bands.map((band, bi) => (
            <div key={anchorId(si, bi)} id={anchorId(si, bi)} className="scroll-mt-20">
              <h3 className="mb-1 font-serif text-base font-semibold text-ink">
                {canonical} {rangeText(band)} — {band.label}
                {set.scopeLabel ? `, ${set.scopeLabel}` : ""}
              </h3>
              <p className="mb-1 leading-relaxed text-muted">
                {t("ifResultIs", { values: band.commonValues.slice(0, 4).join(", ") })}{" "}
                {band.whatItMeans}
              </p>
              <p className="mb-2 text-xs text-muted">
                {t("citation")}: [{band.source.body}
                {band.source.year ? `, ${band.source.year}` : ""}]
              </p>
              {band.discussWithDoctor.length > 0 && (
                <>
                  <p className="mb-1 text-sm font-medium text-ink">{t("bandDiscussTitle")}</p>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm text-muted">
                    {band.discussWithDoctor.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )),
        )}
      </div>
    </section>
  );
}
