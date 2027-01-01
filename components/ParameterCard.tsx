import Link from "next/link";
import { bandLabel, bandText } from "@/lib/i18n/band-labels";
import { foodLinkForResult } from "@/lib/results/food-link";
import { ChevronDown, HelpCircle } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { DirectionChip } from "@/components/DirectionChip";
import { RangeContextNote } from "@/components/RangeContextNote";
import { nativeRangeContext } from "@/content/i18n/range-context-text";
import { TumourMarkerBanner } from "@/components/TumourMarkerBanner";
import { ValueLine } from "@/components/ValueLine";
import { statusTone, type Tone } from "@/lib/results/summary";
import type { DisplayParam, AnalysisParam } from "@/lib/results/build";
import { buildCardModel } from "@/lib/results/parameter-card";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import { BandedScale } from "@/components/BandedScale";
import { valueBandScale } from "@/lib/results/value-band-scale";
import { FallbackOneLiner } from "@/components/FallbackOneLiner";
import { isBorderline } from "@/lib/results/borderline";
import { plainLabel } from "@/lib/results/glance";
import { printedNameIfDifferent } from "@/lib/results/build";
import { TUMOUR_MARKER_BANNER } from "@/content/parameters/types";

/**
 * ParameterCard — one card per parameter, IN RANGE OR NOT, carrying all of:
 *   - name + value with unit
 *   - the ValueLine (number line) — replaces stacked value/range/status text,
 *     cutting card height (Phase 3.3)
 *   - the one-liner: what this parameter IS (Content V2 `inPlainWords`) — the
 *     founder's point 1, on EVERY parameter regardless of flag
 *   - what this value means (AI prose, when the model wrote about it)
 *   - the direction chip where applicable (flagged + matched)
 *   - the "Learn about X" link, AFTER the inline explanation, never instead of it
 *
 * A NORMAL parameter renders the same elements as a flagged one (the founder's
 * hard requirement). Collapsing (Phase 4) saves space for readers who don't care;
 * it never strips explanation from readers who do — so this card is identical
 * whether it sits in the attention section or inside an expanded panel group.
 */
const TONE: Record<Tone, { border: string; bg: string }> = {
  good: { border: "border-hairline", bg: "" },
  warn: { border: "border-status-warn/30", bg: "bg-status-warn/5" },
  critical: { border: "border-status-critical/40", bg: "bg-status-critical/5" },
  muted: { border: "border-hairline", bg: "" },
};

function statusKey(flag: string): string {
  if (flag === "borderline_low" || flag === "borderline_high") return "status_borderline";
  if (flag === "critical_low") return "status_critical_low";
  if (flag === "critical_high") return "status_critical_high";
  if (flag === "low") return "status_low";
  if (flag === "high") return "status_high";
  if (flag === "normal") return "status_normal";
  return "status_unparsed";
}

export async function ParameterCard({
  p,
  analysisParam,
  fallbackDescription,
  locale,
  translate,
  unknownTestText,
}: {
  p: DisplayParam;
  analysisParam: AnalysisParam | undefined;
  /** NIGHT23 Task 6 — a cached Tier-2 one-liner for a parameter with no content
   *  page. null/absent → Tier 3 (the rewritten ask-your-doctor message). */
  fallbackDescription?: string | null;
  /** NIGHT4 — the reader's locale (from rmr_lang_pref, resolved on the results
   *  page). Absent → the English default; only static UI labels localise, never
   *  the lab's own values/ranges/names. */
  locale?: string;
  /** English sentence → the reader's language, once it has been written. */
  translate?: (english: string) => string;
  /** The "we don't know this test" line in the reader's language. */
  unknownTestText?: (name: string) => string;
}) {
  const loc = locale ?? "en";
  const t = await getTranslations({ locale: loc, namespace: "results" });
  const tp = await getTranslations({ locale: loc, namespace: "parameters" });
  const ts = await getTranslations({ locale: loc, namespace: "scale" });
  const directionLabels = {
    higher_is_better: tp("directionHigher"),
    lower_is_better: tp("directionLower"),
    balance: tp("directionBalance"),
  } as const;

  const m = buildCardModel(p, analysisParam);
  const say = translate ?? ((s: string) => s);
  const plain = plainLabel(p.canonical);
  const printedName = printedNameIfDifferent(p.rawName, p.canonical);
  const foodLink = p.isQualitative ? null : foodLinkForResult(p.canonical, p.flag);
  const tone = statusTone(p.flag);
  const collapsible = !m.isTumourMarker;
  const Shell = collapsible ? "details" : "div";
  const Head = collapsible ? "summary" : "div";
  const c = TONE[tone];
  // RANGES Phase 3 — every band the lab printed, shown as plain text beneath the
  // value line (never as extra markers — the visual stays simple). Empty for a
  // simple single-band range, which the ValueLine already shows.
  const bands = parseDisplayBands(p.refText);
  // NIGHT1B task-13 — the published (KDIGO/ADA/…) scale for this parameter, used
  // only when the lab printed no bands of its own and the value is placeable.
  const authoredScale = p.isQualitative
    ? null
    : valueBandScale(p.canonical, p.value, p.enteredByHand ? p.unit : undefined);
  // FIX-6 — a one-sided printed range must read "<high" / ">low", never "—–55":
  // the two-bound rangeLabel template renders a null bound as an empty side plus a
  // bare dash. Pick the matching template from the bounds the lab actually printed.
  const hasBound = (n: number | null) => n !== null && Number.isFinite(n);
  // 30 Dec 2026 — one scale only: when named bands are shown, the dot goes there.
  const hasBandScale =
    !p.isQualitative &&
    (bands.length > 0 || Boolean(authoredScale && authoredScale.activeIndex >= 0));
  const rangeLabelText = !p.hasRange
    ? undefined
    : !hasBound(p.refLow) && hasBound(p.refHigh)
      ? t("rangeLabelMax", { high: p.refHigh as number, unit: p.unit })
      : hasBound(p.refLow) && !hasBound(p.refHigh)
        ? t("rangeLabelMin", { low: p.refLow as number, unit: p.unit })
        : t("rangeLabel", { low: p.refLow as number, high: p.refHigh as number, unit: p.unit });
  // An unreadable value has no real number to print (build.ts stores 0); a
  // no-range value IS numeric, so we still show it.
  const showValue = !(m.isUnparsed && p.unparsedReason === "unreadable");
  // FINAL task-2 — what to print in the value slot:
  //   - qualitative → the printed word ("Non-Reactive"), no unit, no ValueLine
  //   - detection limit → displayValue "<0.005"/">10000" WITH the unit
  //   - ordinary numeric → the number + unit, exactly as before
  const valueLabel = p.isQualitative
    ? p.displayValue ?? ""
    : `${p.displayValue ?? p.value}${p.unit ? ` ${p.unit}` : ""}`;

  return (
    // 31 Dec 2026 — every card (except a tumour marker, which is never collapsed)
    // folds to its name + value with the arrow, so the reader can move on.
    <Shell
      data-testid="parameter-card"
      data-flag={p.flag}
      {...(collapsible ? { open: true } : {})}
      className={`group flex flex-col gap-2 rounded-lg border p-card ${c.border} ${c.bg}`}
    >
      {/* Part B — a tumour marker leads with the calm C4 banner and the C1 framing
          (what it cannot tell you), PER CARD, so a reader scanning cards never has
          to have read a page-level banner. Calm tone, never red. For a CRITICAL
          tumour marker this sits ALONGSIDE the urgent message (rendered first in
          the critical section), never instead of it (C5). */}
      {m.isTumourMarker && (
        <div className="flex flex-col gap-2" data-testid="card-tumour-lead">
          <TumourMarkerBanner text={say(TUMOUR_MARKER_BANNER)} />
          {m.cannotTellYou && (
            <p data-testid="card-cannot-tell-you" className="text-sm text-ink/80">
              {say(m.cannotTellYou)}
            </p>
          )}
        </div>
      )}

      {/* Row 1 — name + value (the fold header) */}
      <Head
        data-testid={collapsible ? "card-toggle" : undefined}
        className={`flex items-baseline justify-between gap-3${collapsible ? " cursor-pointer list-none [&::-webkit-details-marker]:hidden" : ""}`}
      >
        <h3 className="font-medium text-ink">
          {p.canonical}
          {/* Dec 2026 — plain words next to the lab name, only when they add meaning. */}
          {plain && (
            <span data-testid="card-plain-label" className="font-normal text-muted"> · {say(plain)}</span>
          )}
        </h3>
        {(showValue || p.isQualitative) && (
          <span
            className="whitespace-nowrap tabular-nums font-semibold text-ink"
            data-numeric
            data-testid="card-value"
          >
            {valueLabel}
          </span>
        )}
        {collapsible && (
          <ChevronDown
            data-testid="card-chevron"
            className="size-4 shrink-0 self-center text-muted transition-transform group-open:rotate-180"
            aria-hidden
          />
        )}
      </Head>

      {/* 31 Dec 2026 — the name exactly as the lab printed it, when ours differs
          enough that the reader could not find the test in their report. */}
      {(printedName || p.page) && (
        <p data-testid="card-printed-name" className="text-xs text-muted">
          {printedName && (
            <>
              {t("printedNameLabel" as "blurb_normal")}: <span className="text-ink/70" lang="en" dir="ltr">{printedName}</span>
            </>
          )}
          {printedName && p.page ? " · " : null}
          {p.page ? (
            <span data-testid="card-page">{t("pageOfReport" as "blurb_normal", { n: p.page } as never)}</span>
          ) : null}
        </p>
      )}

      {/* Row 2 — the number line (or an honest note for an unparsed value). The
          ValueLine renders the range + the colour/icon/text status label itself.
          FINAL task-2: a QUALITATIVE result (e.g. "Non-Reactive") is a word, not a
          measurement — it gets NO ValueLine and NO flag/status (there is no scale
          to place it on). A detection-limit value ("<0.005") is still numeric, so
          it keeps its ValueLine + flag against the lab's range. */}
      {p.isQualitative ? (
        // 1 Jan 2027 — a word result compared with the lab's expected word.
        p.refText && (p.flag === "normal" || p.flag === "high") ? (
          <span
            data-testid="card-word-status"
            className={`inline-flex items-center gap-1.5 text-sm font-medium ${p.flag === "high" ? "text-status-warn" : "text-muted"}`}
          >
            {t((p.flag === "high" ? "status_wordDiffers" : "status_wordMatch") as "status_normal", {
              expected: p.refText.replace(/\s+/g, " ").trim(),
            } as never)}
          </span>
        ) : null
      ) : m.isUnparsed ? (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
          <HelpCircle className="size-4 shrink-0" aria-hidden />
          {t(
            (p.unparsedReason === "calculated"
              ? "status_calculated"
              : p.unparsedReason === "no_range"
                ? "status_no_range"
                : "status_unparsed") as "status_normal",
          )}
        </span>
      ) : (
        <ValueLine
          parameterName={p.canonical}
          value={p.value}
          unit={p.unit}
          refLow={p.hasRange ? p.refLow : null}
          refHigh={p.hasRange ? p.refHigh : null}
          flag={p.flag}
          statusLabel={
            p.middleBand
              ? t("status_inBand" as "status_normal", { band: p.middleBand } as never)
              : t(statusKey(p.flag) as "status_normal")
          }
          rangeLabel={rangeLabelText}
          noRangeLabel={t("blurb_no_range" as "blurb_normal")}
          hideTrack={hasBandScale}
        />
      )}

      {/* 31 Dec 2026 — the range came from the lab's own age/sex table. */}
      {p.rangeFromTable && !p.isQualitative && (
        <p data-testid="card-range-from-table" className="text-xs text-muted">
          {t("rangeFromTableNote" as "blurb_normal")}
        </p>
      )}

      {/* Session 3 Task 5 — borderline context. Only on a borderline flag: a calm,
          medically-accurate note that reference ranges cover 95% of healthy people.
          Never shown on high/low/critical/normal. Informational, never alarming. */}
      {isBorderline(p.flag) && !p.middleBand && (
        <p data-testid="borderline-context" className="text-sm text-muted">
          {t("borderlineContext" as "blurb_normal")}
        </p>
      )}

      {/* RANGES Phase 3 + FIX-1 — every band the lab printed, now as a labelled
          scale that marks where the reader's own value falls (not just a flat
          list). Shown whenever the lab printed named bands; a simple single-range
          param has bands.length === 0 and keeps only the ValueLine above. */}
      {bands.length > 0 && !p.isQualitative && (
        <BandedScale
          bands={bands.map((b) => ({ ...b, label: bandLabel(b.label, loc), text: bandText(b.text, loc) }))}
          activeIndex={bandIndexForValue(bands, p.value)}
          value={p.value}
          unit={p.unit}
          yourResultLabel={ts("yourResult")}
          scaleLabel={ts("scale")}
        />
      )}

      {/* NIGHT1B task-13 — when the lab printed NO named bands of its own, but a
          published scale exists for this parameter (KDIGO eGFR, ADA fasting
          glucose, …), show THAT scale and mark where the value falls. Display only:
          the label names the published range, never a diagnosis. */}
      {bands.length === 0 && !p.isQualitative && authoredScale && authoredScale.activeIndex >= 0 && (
        <BandedScale
          bands={authoredScale.bands.map((b) => ({ ...b, label: bandLabel(b.label, loc), text: bandText(b.text, loc) }))}
          value={p.value}
          unit={p.unit}
          activeIndex={authoredScale.activeIndex}
          sourceNote={authoredScale.source}
          yourResultLabel={ts("yourResult")}
          scaleLabel={ts("scale")}
        />
      )}

      {/* NIGHT1B task-3 — the printed assay method as calm secondary metadata.
          Only when the lab actually printed one; never invented, never "N/A". */}
      {p.method && (
        <p data-testid="param-method" className="text-xs text-muted">
          {t("methodLabel" as "blurb_normal")}: <span className="text-ink/70">{p.method}</span>
        </p>
      )}

      {/* 30 Dec 2026 — the lab's own printed note for this test, verbatim and
          labelled as the lab's words (never rewritten, never translated). */}
      {p.labNote && (
        <div data-testid="param-lab-note" className="rounded-lg border border-hairline bg-white p-3 text-sm">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            {t("labNoteLabel" as "blurb_normal")}
          </p>
          <p className="text-ink/80" lang="en" dir="ltr">
            “{p.labNote}”
          </p>
        </div>
      )}

      {/* Cited range-context note (e.g. HbA1c), when the parameter carries one. */}
      {m.rangeContextNote && (
        <RangeContextNote note={nativeRangeContext(loc, p.canonical) ?? say(m.rangeContextNote)} />
      )}

      {/* Direction chip (educational; never red, never replaces the flag).
          31 Dec 2026 — moved up, next to the value, so "lower is generally
          better" is read before the explanation. */}
      {m.direction && (
        <DirectionChip direction={m.direction} labels={directionLabels} className="self-start" />
      )}

      {/* The one-liner: WHAT THIS PARAMETER IS — every parameter, in range or not
          (the founder's point 1 + finding 9). When neither a content page nor a
          page-less one-liner exists, an honest note is shown rather than a blank —
          so no card on the page is ever without an explanation. */}
      {/* NIGHT23 Task 6 — three-tier display. Tier 1: content-page one-liner.
          Tier 1.5: curated sentence (content/parameters/curated-one-liners.ts).
          Tier 2: cached Gemini fallback. Tier 3: rewritten ask-your-doctor message
          (never the old flat dead-end). The value + range above render regardless,
          so nothing here blocks on the fallback. */}
      {m.oneLiner ? (
        <p data-testid="param-oneliner" data-tier={1} data-source={m.isCurated ? "curated" : "page"} className="text-sm text-ink/80">
          {say(m.oneLiner)}
        </p>
      ) : (
        <FallbackOneLiner canonical={p.canonical}
          initialDescription={fallbackDescription ? say(fallbackDescription) : fallbackDescription}
          unknownText={unknownTestText?.(p.canonical)}
        />
      )}
      {!m.oneLiner && <span className="sr-only" data-testid="param-oneliner-fallback" />}

      {/* What THIS value means — the model's prose, when present. */}
      {m.valueMeaning && (
        <p data-testid="ai-explanation" className="text-sm text-ink/70">
          {say(m.valueMeaning)}
        </p>
      )}

      {/* Session 1 Task 5 — "What this test alone cannot tell you". For a regular
          parameter this sits below the explanation (a tumour marker already leads
          with its own cited version at the top). Informational, never alarming. */}
      {!m.isTumourMarker && m.cannotTellYou && (
        <div data-testid="card-cannot-tell-you" className="rounded-md bg-ink/[0.03] p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink/70">
            <HelpCircle className="size-3.5 text-muted" aria-hidden />
            {t("cannotTellYouLabel")}
          </p>
          <p className="text-sm text-ink/70">{say(m.cannotTellYou)}</p>
        </div>
      )}


      {/* Dec 2026 — "Foods rich in X" for a LOW result with a cited nutrient hub. */}
      {foodLink && (
        <Link
          href={foodLink.href}
          data-testid="foods-rich-in-link"
          className="inline-flex self-start text-sm font-medium text-brand hover:underline"
        >
          {t("foodsRichIn", { nutrient: foodLink.nutrient })} →
        </Link>
      )}

      {/* "Learn about X" — supplementary, AFTER the inline explanation. */}
      {m.learnUrl && (
        <Link
          href={m.learnUrl}
          data-testid="learn-about-link"
          className="inline-flex self-start text-sm font-medium text-brand hover:underline"
        >
          {t("learnAbout", { name: p.canonical })} →
        </Link>
      )}
    </Shell>
  );
}
