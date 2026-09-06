/**
 * lib/pipeline/lab-comments.ts — CONTENT_NIGHT Task 9B (Option B).
 *
 * Peripheral-smear / morphology comments (e.g. RBCs "Normocytic Normochromic",
 * Platelets "Adequate in number & Normal in morphology") are genuine qualitative
 * findings with NO number, unit or reference range, so dedupe's isEmptyRow drops
 * them from the results cards — correctly, there is nothing to plot on a ValueLine.
 *
 * But a doctor would want them. This collects those dropped qualitative rows into
 * `AnalysisOutput.labComments`, which the DOCTOR PDF renders verbatim in a "Lab
 * comments" section. They are NEVER given a flag, a ValueLine, a summary count, or
 * a doctor question — they are not in `report_parameters` at all, so every
 * patient-facing surface ignores them by construction.
 */
import type { ParameterMatch } from "@/lib/types";

export interface LabComment {
  /** The row's printed name, e.g. "RBCs". */
  name: string;
  /** The qualitative finding, verbatim as printed, e.g. "Normocytic Normochromic". */
  text: string;
}

/** Does the match carry a numeric value, a unit, or a reference range? */
function hasNumericContext(m: ParameterMatch): boolean {
  const hasValue = m.canonicalValue !== null && Number.isFinite(m.canonicalValue as number);
  const hasUnit = !!(m.unit && String(m.unit).trim());
  const hasRange = m.refLow !== null || m.refHigh !== null;
  return hasValue || hasUnit || hasRange;
}

/**
 * Collect qualitative morphology/comment rows from the matched set. A row qualifies
 * when it is flagged qualitative, carries non-empty printed text, and has NO numeric
 * value / unit / range (so it would be dropped from the results cards). Order-
 * preserving and de-duplicated by (name, text); returns [] when there are none.
 */
export function collectLabComments(matches: ParameterMatch[]): LabComment[] {
  const out: LabComment[] = [];
  const seen = new Set<string>();
  for (const m of matches ?? []) {
    if (!m) continue;
    if (!(m.qualityFlags ?? []).includes("qualitative")) continue;
    const text = (m.rawValue ?? "").trim();
    if (!text) continue;
    if (hasNumericContext(m)) continue; // it renders as a normal parameter — leave it
    const name = (m.rawName ?? "").trim() || "Comment";
    const key = `${name.toLowerCase()}|${text.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, text });
  }
  return out;
}
