/**
 * lib/manual/matches.ts — hand-entered rows → CandidateRow[], and the range rules
 * applied to the canonicalised result.
 *
 * Canonicalisation and flagging are the upload pipeline's own. On top of them,
 * for typed values only:
 *   1. A range the reader typed (from their lab) decides the flag, in their unit.
 *   2. With no typed range, a dictionary range applies ONLY when the typed unit
 *      is the dictionary's unit (or was converted to it). A missing or unfamiliar
 *      unit is never flagged against a dictionary range.
 */
import type { CandidateRow, ParameterMatch } from "@/lib/types";
import { flagFromBounds } from "@/lib/pipeline/canonicalize";
import { normalizeUnit } from "@/lib/pipeline/extract";
import type { ManualRow } from "@/lib/manual/schema";
import { sameUnit, unitKey } from "@/lib/manual/units";

/** Stored in report_parameters.quality_flags: never relabel these rows' units. */
export const MANUAL_QUALITY_FLAG = "manual_entry";

export function manualCandidates(rows: ManualRow[]): CandidateRow[] {
  return rows.map((r, i) => {
    const unit = normalizeUnit(r.unit ?? "");
    const qualityFlags = [MANUAL_QUALITY_FLAG];
    if (!unit) qualityFlags.push("missing_unit");
    if (r.low === null && r.high === null) qualityFlags.push("missing_range");
    return {
      rawName: r.name,
      rawValue: String(r.value),
      unit,
      printedRangeLow: r.low ?? undefined,
      printedRangeHigh: r.high ?? undefined,
      confidence: 1,
      sourceLocation: `manual:${String(i).padStart(2, "0")}`,
      qualityFlags,
    };
  });
}

/** May a dictionary range (in `canonicalUnit`) be compared with this value? */
function unitAllowsDictionaryRange(m: ParameterMatch): boolean {
  if (m.conversionFactor !== null) return true;
  if (sameUnit(m.unit, m.canonicalUnit)) return true;
  // A dimensionless result (a ratio, pH) carries no unit to type.
  return !unitKey(m.unit) && ["ratio", "ph"].includes(unitKey(m.canonicalUnit));
}

export function applyManualRangeRules(matches: ParameterMatch[]): ParameterMatch[] {
  return matches.map((m) => {
    const low = m.printedRangeLow ?? null;
    const high = m.printedRangeHigh ?? null;
    const value = Number(m.rawValue);

    if (low !== null || high !== null) {
      return {
        ...m,
        canonicalValue: value,
        conversionFactor: null,
        refLow: low,
        refHigh: high,
        criticalLow: null,
        criticalHigh: null,
        refSource: "printed_range",
        flag: flagFromBounds(value, low, high),
      };
    }

    if (m.refSource !== "none" && unitAllowsDictionaryRange(m)) return m;

    return {
      ...m,
      canonicalValue: value,
      conversionFactor: null,
      refLow: null,
      refHigh: null,
      criticalLow: null,
      criticalHigh: null,
      refSource: "none",
      flag: "unparsed",
    };
  });
}
