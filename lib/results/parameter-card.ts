/**
 * lib/results/parameter-card.ts — the PURE decision model for a parameter card
 * (Phase 3). Kept in a `.ts` module so vitest can prove the rules directly
 * (lesson #10): what the card shows for a flagged vs an in-range vs an unparsed
 * parameter. The `.tsx` component renders exactly this; Playwright asserts the
 * text is actually VISIBLE on screen (the check previous sessions missed).
 *
 * THE FOUNDER'S POINT 1 + 3, as a hard rule: the one-liner (what the parameter
 * IS) and the "what this value means" text render for an IN-RANGE parameter
 * exactly as they do for a flagged one. RESULTSFIX broadened only the AI prose;
 * the one-liner (`inPlainWords`, which Content V2 wrote for all 151 parameters
 * and which is NOT in the analysis for an in-range value the model never wrote
 * about) was still never shown here. This model sources it from CONTENT, so MCV
 * — in range, no analysis entry — still gets its one-liner.
 */
import type { Direction } from "@/lib/types";
import type { DisplayParam, AnalysisParam } from "@/lib/results/build";
import { cardExplanation } from "@/lib/results/build";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { extraOneLinerFor } from "@/content/parameters/one-liners";
import { curatedOneLinerFor } from "@/content/parameters/curated-one-liners";
import { getParameterPageUrl } from "@/lib/results/parameter-page-links";

export interface CardModel {
  /** The value could not be compared to a range at all. */
  isUnparsed: boolean;
  /** An out-of-range verdict (low / high / borderline / critical), not "normal". */
  realFlagged: boolean;
  /** Flagged AND matched — gates the direction chip (educational, density-aware). */
  enrich: boolean;
  /**
   * What the parameter IS — the one-sentence, cited `inPlainWords` from content.
   * Present for EVERY matched parameter, in range or not. "" for an unmatched row
   * (no dictionary entry → nothing to invent).
   */
  oneLiner: string;
  /** The one-liner is the checked sentence for a test with no guide page (Tier 1.5). */
  isCurated: boolean;
  /**
   * What THIS value means — the model's prose, when it wrote about this parameter
   * (matched, non-unparsed). "" when the model did not (e.g. an in-range value it
   * skipped) — the one-liner still carries the meaning that matters.
   */
  valueMeaning: string;
  /** Educational direction chip — flagged + matched only (never replaces the flag). */
  direction?: Direction;
  /** Cited "the range means different things for different people" note (e.g. HbA1c). */
  rangeContextNote?: string;
  /** "Learn about X" link — every matched parameter with a page; supplementary. */
  learnUrl: string | null;
  /** Part B — a tumour marker: render the C4 banner + the C1 framing per-card. */
  isTumourMarker: boolean;
  /** C1 — what the marker cannot tell you, shown on the card for a tumour marker. */
  cannotTellYou?: string;
}

export function buildCardModel(p: DisplayParam, a: AnalysisParam | undefined): CardModel {
  const isUnparsed = p.flag === "unparsed";
  const realFlagged = p.flag !== "normal" && !isUnparsed;
  const enrich = realFlagged && p.matched;
  // Look the content up by canonical UNCONDITIONALLY: a row can be un-matched to
  // the dictionary yet its printed name still resolves to a content page (e.g. an
  // "HbA1c" row with a null parameter_id). Such a row should still get its
  // one-liner, its range-context note and its "Learn about" link — the founder's
  // point 1 is "the one-liner for EVERY parameter". A name with no page (e.g.
  // "Unknown Assay") resolves to null → nothing is invented.
  const page = getParameterPageByCanonical(p.canonical);
  // Finding 9: a parameter seeded in the dictionary WITHOUT a full page (the
  // Absolute Monocyte/Eosinophil/Basophil counts) still needs its one-liner. Fall
  // back to the page-less one-liner map; only when BOTH are absent is the card
  // truly without a description (then the component shows an honest note).
  // Then the curated sentence (Tier 1.5), which outranks any cached Gemini one.
  const pageLine = page?.inPlainWords || extraOneLinerFor(p.canonical) || "";
  const curated = pageLine ? null : curatedOneLinerFor(p.canonical);
  const oneLiner = pageLine || curated || "";
  return {
    isUnparsed,
    realFlagged,
    enrich,
    oneLiner,
    isCurated: curated !== null,
    valueMeaning: cardExplanation(p, a),
    // The direction chip stays flagged-only for density (unchanged behaviour).
    direction: enrich ? page?.direction : undefined,
    rangeContextNote: page?.rangeContext?.note,
    learnUrl: page ? getParameterPageUrl(p.canonical) : null,
    isTumourMarker: page?.isTumourMarker === true,
    cannotTellYou: page?.cannotTellYou,
  };
}
