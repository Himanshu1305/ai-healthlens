/**
 * lib/results/synthesis.ts — the report-level summary (Phase 1), PURE + testable.
 *
 * The founder's point: reading a value against its printed range is something a
 * reader can do with their eyes. The product's job is to READ THE WHOLE REPORT —
 * calmly, in order, connecting the values a doctor connects.
 *
 * DETERMINISM IS THE SAFETY BOUNDARY. Which parameters are named, which pairings
 * fire, and the order they appear in are ALL decided here, in code, with a
 * citation behind every pairing. A model (analysis v3) may only rephrase this
 * text — it may never SELECT which parameters appear (that is a clinical
 * judgement) and it may never add a value (anti-hallucination).
 *
 * THE T2 LINE. Part A/B describe what is outside the range and what a doctor
 * reads together, and WHY they are read together. They NEVER say what the pattern
 * MEANS clinically. `synthesis-safety.ts` enforces that line; this builder also
 * self-checks its own output as defense in depth.
 */
import { COMBINATION_RULES, type FlagPattern } from "@/lib/questions/combinations";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

export interface SynthParam {
  canonical: string;
  value: number;
  unit: string;
  flag: string;
  refLow: number | null;
  refHigh: number | null;
  /**
   * Redesign Phase 2 — the one-sentence, cited "what this does in the body" line
   * for this parameter (its `inPlainWords`, sourced from Content V2 for all 151
   * parameters). When present, Part A explains WHY the number matters, not just
   * that it is outside a range — the gap the founder flagged ("so what?"). It is
   * assembled EXISTING content, never invented meaning; the callers with content
   * access (results page, doctor PDF, compare) populate it. Absent (an unmatched
   * or unknown parameter) → Part A names it plainly, inventing nothing (2.4).
   */
  bodyRole?: string;
}

export interface PartBStatement {
  ruleId: string;
  /** The cited synthesis statement (what is read together + why). */
  text: string;
  /** The citing body (from the rule's source), e.g. "NCEP ATP III". */
  citation: string;
  /** Canonical names involved, in rule order. */
  params: string[];
}

export interface ReportSummary {
  /** "What stands out" — up to 4 sentences naming out-of-range values, ordered. */
  partA: string[];
  /** "What is read together" — cited cross-parameter statements. */
  partB: PartBStatement[];
  /** "What is steady" — one sentence on what is within range (may be ""). */
  partC: string;
  /** The deterministic ordered set of flagged names named in Part A. */
  orderedFlagged: string[];
  /** True when the summary carries anything worth showing. */
  hasContent: boolean;
}

/** Practical caps so a 40-parameter report never produces a wall of text. */
export const MAX_PART_A_SENTENCES = 4;
export const MAX_PART_B_STATEMENTS = 4;

function isLow(flag: string): boolean {
  return flag === "low" || flag === "critical_low" || flag === "borderline_low";
}
function isHigh(flag: string): boolean {
  return flag === "high" || flag === "critical_high" || flag === "borderline_high";
}
export function isFlagged(flag: string): boolean {
  return isLow(flag) || isHigh(flag);
}
function matchesPattern(flag: string, pattern: FlagPattern): boolean {
  switch (pattern) {
    case "low":
      return isLow(flag);
    case "high":
      return isHigh(flag);
    case "flagged":
      return isFlagged(flag);
    case "normal":
      return flag === "normal";
  }
}

/** Reflects the CODE-COMPUTED flag as calm directional language (never decides). */
function directionPhrase(flag: string): string {
  switch (flag) {
    case "critical_high":
      return "far above your lab's range";
    case "critical_low":
      return "far below your lab's range";
    case "high":
      return "above your lab's range";
    case "low":
      return "below your lab's range";
    case "borderline_high":
      return "a little above your lab's range";
    case "borderline_low":
      return "a little below your lab's range";
    default:
      return "within your lab's range";
  }
}

/** Shorter phrase for use inside a combined Part B sentence. */
function shortDirection(flag: string): string {
  if (flag === "critical_high") return "far above the range";
  if (flag === "critical_low") return "far below the range";
  if (flag === "high") return "above the range";
  if (flag === "low") return "below the range";
  if (flag === "borderline_high") return "just above the range";
  if (flag === "borderline_low") return "just below the range";
  if (flag === "normal") return "within the range";
  return "outside the usual reading";
}

function fmt(value: number, unit: string): string {
  return `${value} ${unit}`.trim();
}

/** Priority for Part A: critical first, then furthest outside as a proportion. */
function criticalRank(flag: string): number {
  return flag === "critical_low" || flag === "critical_high" ? 0 : 1;
}

/**
 * Distance outside the range as a proportion of the range width. Larger = further
 * out. Returns 0 when the range is unusable (those sort last among flagged).
 */
export function proportionalDistance(p: SynthParam): number {
  const { refLow, refHigh, value, flag } = p;
  if (refLow === null || refHigh === null) return 0;
  const width = refHigh - refLow;
  if (!Number.isFinite(width) || width <= 0) return 0;
  if (isHigh(flag)) return (value - refHigh) / width;
  if (isLow(flag)) return (refLow - value) / width;
  return 0;
}

/**
 * Deterministic ordering of flagged parameters: critical first, then furthest
 * outside the range (proportional). Stable for equal keys (input order).
 */
export function orderFlaggedForSummary(params: readonly SynthParam[]): SynthParam[] {
  return params
    .filter((p) => isFlagged(p.flag))
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      const cr = criticalRank(a.p.flag) - criticalRank(b.p.flag);
      if (cr !== 0) return cr;
      const dd = proportionalDistance(b.p) - proportionalDistance(a.p);
      if (dd !== 0) return dd;
      return a.i - b.i;
    })
    .map((x) => x.p);
}

/**
 * Part A — "What stands out". One entry per named flagged parameter (ordered),
 * capped. Each entry leads with the reader's VALUE against the range — the anchor
 * the founder asked for ("the parameter name and value should be before the
 * explanation") — and only THEN states what the parameter does in the body (its
 * cited `bodyRole`, when the caller supplied it):
 *
 *   "Your Hemoglobin is a little below your lab's range, at 11.4 g/dL.
 *    Hemoglobin is what carries oxygen from your lungs to the rest of your body."
 *
 * With no bodyRole (an unmatched parameter) it is just the value sentence —
 * inventing nothing (2.4). Keeping one entry per parameter preserves the cap so a
 * 40-parameter report never becomes a wall of text.
 */
export function buildSynthesisPartA(params: readonly SynthParam[]): string[] {
  const ordered = orderFlaggedForSummary(params);
  if (ordered.length === 0) return [];
  const named = ordered.slice(0, MAX_PART_A_SENTENCES);
  const sentences = named.map((p) => {
    // FINDING 7 — Part A no longer appends the parameter's `bodyRole` one-liner:
    // that is verbatim the text the parameter CARD shows below, so the summary
    // was reading the report twice. Part A is now just the anchor (name + value
    // + where it sits); the "so what" comes from Part B (the pattern) — the thing
    // only visible by reading the whole report, which no single card can say.
    return `Your ${p.canonical} is ${directionPhrase(p.flag)}, at ${fmt(p.value, p.unit)}.`;
  });
  const remaining = ordered.length - named.length;
  if (remaining > 0) {
    sentences.push(
      `Another ${remaining} ${remaining === 1 ? "value is" : "values are"} outside your lab's range, listed below.`,
    );
  }
  return sentences;
}

/** Part B — "What is read together". Cited cross-parameter statements. */
export function buildSynthesisPartB(params: readonly SynthParam[]): PartBStatement[] {
  const byName = new Map(params.map((p) => [p.canonical, p]));
  const out: PartBStatement[] = [];
  for (const rule of COMBINATION_RULES) {
    if (out.length >= MAX_PART_B_STATEMENTS) break;
    const matched = rule.params.map((rp) => {
      const p = byName.get(rp.canonical);
      return p && matchesPattern(p.flag, rp.pattern) ? p : null;
    });
    if (!matched.every((m) => m !== null)) continue;
    const involved = matched as SynthParam[];
    // Name each value with its CODE-COMPUTED direction, joined plainly.
    const clause = involved
      .map((p, i) => {
        const lead = i === 0 ? `Your ${p.canonical} is` : `your ${p.canonical} is`;
        return `${lead} ${shortDirection(p.flag)} at ${fmt(p.value, p.unit)}`;
      })
      .join(", and ");
    let text = `${clause}. Doctors usually read ${rule.groupLabel} together, ${rule.readTogether} [${rule.source.body}].`;
    // FIXES3 Phase 10 — the pattern layer. NAME the pattern doctors use, cited,
    // and say it describes the SHAPE of the result, not a diagnosis (permitted:
    // "this is the pattern doctors call X"; forbidden: "you have X"). Then the
    // tests a doctor usually runs next — a genuinely better question than "what
    // does this mean?". Both are things only visible reading the report whole.
    if (rule.patternName && rule.patternSource) {
      text += ` Doctors call this pattern ${rule.patternName} — it describes the shape of the result, not a diagnosis [${rule.patternSource.body}].`;
    }
    if (rule.nextTests && rule.nextTestsSource) {
      const nt = rule.nextTests.charAt(0).toUpperCase() + rule.nextTests.slice(1);
      text += ` ${nt} are the usual next tests when this pattern appears, to understand the cause [${rule.nextTestsSource.body}].`;
    }
    out.push({
      ruleId: rule.id,
      text,
      citation: rule.source.body,
      params: involved.map((p) => p.canonical),
    });
  }
  return out;
}

/** Part C — "What is steady". One calm sentence on within-range values. */
export function buildSynthesisPartC(params: readonly SynthParam[]): string {
  const total = params.length;
  const normal = params.filter((p) => p.flag === "normal").length;
  if (total === 0 || normal === 0) return "";
  if (normal === total) {
    return total === 1
      ? "Your one result is within your lab's range."
      : `All ${total} of your results are within your lab's range.`;
  }
  return `${normal} of your ${total} results are within your lab's range.`;
}

/**
 * Build the whole report summary deterministically. `analysisSummary`, when a
 * model has rephrased Part A into a calmer opening, is NOT used here — this is
 * the source of truth the model is constrained to. See lib/ai for the v3 path.
 */
export function buildReportSummary(params: readonly SynthParam[]): ReportSummary {
  const partA = buildSynthesisPartA(params);
  const partB = buildSynthesisPartB(params);
  const partC = buildSynthesisPartC(params);
  const orderedFlagged = orderFlaggedForSummary(params).map((p) => p.canonical);
  return {
    partA,
    partB,
    partC,
    orderedFlagged,
    hasContent: partA.length > 0 || partB.length > 0 || partC.trim().length > 0,
  };
}

/**
 * The model-rephrased warm opening (analysis v3, `reportSummary`), read safely
 * from an untyped analysis object. Older analyses (v2) have no such field, so
 * this returns undefined and the page falls back to the deterministic Part A —
 * an older report is never missing a summary, only its optional warm rephrase.
 * Null-safe for a missing analysis row or a malformed shape (Phase 1B).
 */
export function reportSummaryOpening(analysis: unknown): string | undefined {
  if (!analysis || typeof analysis !== "object") return undefined;
  const v = (analysis as { reportSummary?: unknown }).reportSummary;
  return typeof v === "string" && v.trim().length > 0 ? v : undefined;
}

/**
 * Self-check: assert the builder's own output never trips the T2/T3 lines. Pure;
 * returns the violations (empty = clean). Used in tests + as a build-time guard.
 */
export function summarySafetyViolations(summary: ReportSummary): string[] {
  const out: string[] = [];
  const texts = [...summary.partA, ...summary.partB.map((b) => b.text), summary.partC];
  for (const t of texts) {
    for (const v of diagnosticInferenceViolations(t)) out.push(`T2: ${v}`);
    for (const v of predictionViolations(t)) out.push(`T3: ${v}`);
  }
  // Every Part B statement must carry its citation marker (T7).
  for (const b of summary.partB)
    if (!b.text.includes(`[${b.citation}]`)) out.push(`T7: Part B ${b.ruleId} missing citation`);
  return out;
}
