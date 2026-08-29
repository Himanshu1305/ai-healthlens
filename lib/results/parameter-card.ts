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
}

export function buildCardModel(p: DisplayParam, a: AnalysisParam | undefined): CardModel {
  const isUnparsed = p.flag === "unparsed";
  const realFlagged = p.flag !== "normal" && !isUnparsed;
  const enrich = realFlagged && p.matched;
  const page = p.matched ? getParameterPageByCanonical(p.canonical) : null;
  return {
    isUnparsed,
    realFlagged,
    enrich,
    oneLiner: page?.inPlainWords ?? "",
    valueMeaning: cardExplanation(p, a),
    direction: enrich ? page?.direction : undefined,
    rangeContextNote: page?.rangeContext?.note,
    learnUrl: page ? getParameterPageUrl(p.canonical) : null,
  };
}
