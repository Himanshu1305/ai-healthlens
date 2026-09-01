/**
 * lib/review/apply.ts — apply a user's extraction-review corrections (pure).
 *
 * MULTIPAGE Part B, Phase 9. The user can correct a transcribed VALUE; they can
 * NEVER set a flag. Each correction updates the value and RECOMPUTES the flag in
 * code via the FROZEN flagging from the printed range (9.4), and records that the
 * value was user-corrected (9.3). A non-numeric correction is ignored — the value
 * stays exactly as extracted (9 edge).
 *
 * Pure and deterministic: no I/O, no clock. The route calls this, then persists
 * the result and re-triggers analysis.
 */
import { computeFlag } from "@/lib/pipeline/flagging";
import { parseNumeric } from "@/lib/pipeline/extract";
import type { ParameterMatch } from "@/lib/types";

export interface ReviewCorrection {
  index: number;
  value: string;
}

export type ReviewMatch = ParameterMatch & { userCorrected?: boolean };

export interface ApplyResult {
  matches: ReviewMatch[];
  /** How many corrections were actually applied (numeric + in range). */
  correctedCount: number;
}

/**
 * Return a NEW matches array with valid corrections applied. Each applied
 * correction: sets rawValue, recomputes canonicalValue (honouring any unit
 * conversion factor), recomputes the flag from the PRINTED range via the frozen
 * flagging, and marks userCorrected. Invalid indices and non-numeric values are
 * skipped without touching that row.
 */
export function applyReviewCorrections(
  matches: ReviewMatch[],
  corrections: ReviewCorrection[],
): ApplyResult {
  // Clone so the input is never mutated (the DB write uses the returned copy).
  const next: ReviewMatch[] = matches.map((m) => ({ ...m }));
  let correctedCount = 0;

  for (const c of corrections ?? []) {
    if (typeof c?.index !== "number" || c.index < 0 || c.index >= next.length) continue;
    const parsed = parseNumeric(String(c?.value ?? ""));
    if (parsed === null) continue; // non-numeric → ignored (value stays as extracted)

    const m = next[c.index];
    const canonicalValue = m.conversionFactor ? parsed * m.conversionFactor : parsed;
    m.rawValue = String(c.value).trim();
    m.canonicalValue = canonicalValue;
    // Flags are ALWAYS computed in code (9.4) — a user cannot set one directly.
    m.flag =
      m.refLow != null && m.refHigh != null
        ? computeFlag(
            canonicalValue,
            m.refLow,
            m.refHigh,
            m.criticalLow ?? undefined,
            m.criticalHigh ?? undefined,
          )
        : "unparsed";
    m.userCorrected = true;
    correctedCount++;
  }

  return { matches: next, correctedCount };
}
