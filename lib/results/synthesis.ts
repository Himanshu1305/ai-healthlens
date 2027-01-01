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
import { getPatternPage } from "@/content/patterns/data";

/**
 * Session 3 Task 7 — combination-rule id → pattern-page slug. Curated (the ids
 * and slugs differ), so a fired Part B statement can offer a "Learn more →" link
 * to the matching pattern page. A rule with no matching pattern is simply absent.
 */
const RULE_ID_TO_PATTERN_SLUG: Record<string, string> = {
  "b12-mcv": "low-hemoglobin-high-mcv",
  "ferritin-hb": "low-hemoglobin-low-mcv",
  "tg-hdl": "high-ldl-high-triglycerides-low-hdl",
  "alt-ggt": "high-alt-high-ggt",
  "tsh-ft4": "high-tsh-normal-ft4",
  "creatinine-egfr": "high-creatinine-low-egfr",
  "normocytic-anaemia": "low-hemoglobin-normal-mcv",
  "hb-mcv-ferritin-iron-deficiency": "low-hemoglobin-low-mcv",
  "hb-mcv-macrocytic": "low-hemoglobin-high-mcv",
  "hb-rdw-anisocytosis": "low-hemoglobin-high-rdw",
  "wbc-neutrophils-neutrophilia": "high-wbc-high-neutrophils",
  "tsh-ft4-overt-hypothyroid": "high-tsh-low-ft4",
  "tsh-ft4-hyperthyroid": "low-tsh-high-ft4",
  "tsh-antitpo-autoimmune": "high-tsh-high-anti-tpo",
  "hba1c-tg-hdl-metabolic": "high-hba1c-high-triglycerides-low-hdl",
  "glucose-hba1c-acute-vs-chronic": "high-fasting-glucose-normal-hba1c",
  "alt-ast-bilirubin-hepatocellular": "high-alt-high-ast-high-bilirubin",
  "alp-ggt-cholestatic": "high-alp-high-ggt",
  "creatinine-normal-egfr-low": "normal-creatinine-low-egfr",
  // NIGHT5 Group D↔E — new rules link to the new pattern pages.
  "insulin-homair-s-glucose": "high-fasting-insulin-high-homa-ir",
  "urate-tg-glucose-hdl": "high-uric-acid-high-triglycerides",
  "anc-esr-hscrp": "low-anc-high-esr",
  "ldh-albumin-esr": "high-ldh-low-hemoglobin-high-esr",
  "alp-ggt-alt-ast-cholestatic": "high-alp-high-ggt-normal-transaminases",
  "vitd-ca-alp": "low-vitamin-d-low-calcium-high-alp",
  "ferritin-tg-ldl": "high-ferritin-high-triglycerides-high-ldl",
  "alt-ast-deritis-low": "low-albumin-high-bilirubin-high-de-ritis",
  "ggt-tg-glucose-alt-normal": "high-alt-high-ggt-high-triglycerides",
  // NIGHT6 Task 8 — rules 81–100 link to their pattern pages.
  "prolactin-lh-cycle": "high-prolactin-low-lh",
  "homocysteine-b12-folate": "high-homocysteine-low-b12-low-folate",
  "eosinophils-absolute-count": "high-eosinophils-high-absolute-eosinophil-count",
  "sodium-osmolality-low": "low-sodium-low-osmolality",
  "potassium-egfr-bicarbonate": "high-potassium-low-egfr",
  "prolactin-tsh": "high-tsh-high-prolactin",
  "ggt-isolated-alt-ast-normal": "high-ggt-normal-alt-ast",
  "shbg-insulin-tg": "low-shbg-high-fasting-insulin",
  "normocytic-normal-stores": "low-rbc-normal-mcv-low-reticulocyte",
  "ldh-urate-phosphate": "high-ldh-high-uric-acid-high-phosphorus",
  "albumin-crp-esr-protein": "low-albumin-high-crp-low-total-protein",
  "ana-esr-autoimmune-context": "high-ana-high-esr",
  "cortisol-glucose-stress": "high-cortisol-high-fasting-glucose",
  "alp-vitd-ca-pth": "high-alp-low-vitamin-d-low-calcium-high-pth",
  "testosterone-lh-fsh": "low-testosterone-high-lh",
  "tg-vldl-hdl-ldl-normal": "high-triglycerides-normal-ldl-low-hdl",
  "ferritin-tsat-tibc-rdw": "low-ferritin-low-serum-iron-high-tibc",
  "alt-ggt-ferritin-tg": "high-alt-high-ggt-high-triglycerides",
  "hscrp-esr-platelets-inflammation": "low-albumin-high-crp-low-total-protein",
  "egfr-creatinine-cystatin": "high-creatinine-low-egfr",
};

/** Session 3 Task 7 — the published pattern-page slug for a rule id, or undefined. */
export function patternSlugForRule(ruleId: string): string | undefined {
  const slug = RULE_ID_TO_PATTERN_SLUG[ruleId];
  return slug && getPatternPage(slug) ? slug : undefined;
}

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
  /**
   * 1 Jan 2027 — a WORD result ("Trace") with the lab's expected word ("Absent").
   * Part A then says "shows Trace, where your lab expects Absent" instead of a
   * number it does not have.
   */
  word?: { value: string; expected: string };
}

export interface PartBStatement {
  ruleId: string;
  /** The cited synthesis statement (what is read together + why). */
  text: string;
  /** The citing body (from the rule's source), e.g. "NCEP ATP III". */
  citation: string;
  /** Canonical names involved, in rule order. */
  params: string[];
  /**
   * Session 3 Task 7 — the /patterns/[slug] page for this rule, when one exists,
   * so the summary can offer a "Learn more →" link. Absent when no pattern page
   * matches the rule.
   */
  patternPageSlug?: string;
}

export interface ReportSummary {
  /**
   * Session 3 Task 4 — a calm triage signal, one of three states computed
   * deterministically from the flags. It is a nudge toward a conversation, never
   * a medical alert: never red, never the words "urgent"/"danger"/"serious", and
   * never a diagnosis. `timely` (any critical flag) is amber at most.
   */
  triageLevel: "all-clear" | "routine" | "timely";
  triageText: string;
  /**
   * Session 1 Task 1 — the aggregate opener, e.g. "29 of 32 results are within
   * your lab's reference ranges." Gives the reader a sense of scale BEFORE Part A
   * names a single flagged value (is this 1 of 1 problems, or 1 of 30?). Built
   * deterministically from flaggedCount/comparableCount. Absent (undefined) when
   * there is nothing comparable to count (no parameter carries a range).
   */
  opener?: string;
  /** Session 1 Task 1 — count of flagged parameters that have a reference range. */
  flaggedCount: number;
  /** Session 1 Task 1 — total parameters with a range to compare against. */
  comparableCount: number;
  /**
   * Session 1 Task 2 — "What is reassuring": up to 3 named parameters that are
   * within range AND clinically meaningful to a reader (not trivial red-cell
   * indices like RDW/MCHC/MPV). Distinct from partC, which is one general
   * sentence. Each entry is "Your [parameter] ([value] [unit]) is within your
   * lab's range." Empty when no comparable, meaningful within-range value exists.
   */
  reassuring: string[];
  /**
   * Session 1 Task 3 — "What this report cannot determine": the limits of what
   * can be concluded from these values alone. Deterministic, code-assembled from
   * the combination rules that fired (their cannotConclude field) plus a global
   * sentence that always appears. Never invented; only existing cited content.
   */
  cannotDetermine: string[];
  /** "What stands out" — up to `cap` sentences naming out-of-range values, ordered. */
  partA: string[];
  /** FIX-7 — flagged parameters beyond the Part A cap (shown as cards below). 0 in
   *  the PDF (uncapped) and when nothing overflowed. Drives the "shown below ↓"
   *  anchor on the results screen. */
  partAOverflow: number;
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
export function buildSynthesisPartA(
  params: readonly SynthParam[],
  // FIX-7 — the cap is a display concern of the results SCREEN (the overflow
  // parameters sit in cards below). The doctor PDF passes Infinity so it lists
  // EVERY flagged parameter — there are no cards to scroll to in a PDF.
  cap: number = MAX_PART_A_SENTENCES,
): string[] {
  const ordered = orderFlaggedForSummary(params);
  if (ordered.length === 0) return [];
  const named = ordered.slice(0, cap);
  // FINDING 7 — Part A no longer appends the parameter's `bodyRole` one-liner:
  // that is verbatim the text the parameter CARD shows below, so the summary
  // was reading the report twice. Part A is now just the anchor (name + value
  // + where it sits); the "so what" comes from Part B (the pattern) — the thing
  // only visible by reading the whole report, which no single card can say.
  // FIX-7 — the "another N …" overflow line is NO LONGER appended here; it is a
  // structured count (partAOverflow) so the screen can render it as a clickable
  // anchor to the cards below, and the PDF (uncapped) omits it entirely.
  return named.map((p) =>
    p.word
      ? `Your ${p.canonical} shows ${p.word.value}, where your lab expects ${p.word.expected}.`
      : `Your ${p.canonical} is ${directionPhrase(p.flag)}, at ${fmt(p.value, p.unit)}.`,
  );
}

/** FIX-7 — how many flagged parameters were left out of Part A by the cap. */
export function partAOverflowCount(
  params: readonly SynthParam[],
  cap: number = MAX_PART_A_SENTENCES,
): number {
  return Math.max(0, orderFlaggedForSummary(params).length - cap);
}

/** Part B — "What is read together". Cited cross-parameter statements. */
export function buildSynthesisPartB(params: readonly SynthParam[]): PartBStatement[] {
  const byName = new Map(params.map((p) => [p.canonical, p]));
  const out: PartBStatement[] = [];
  for (const rule of COMBINATION_RULES) {
    if (out.length >= MAX_PART_B_STATEMENTS) break;
    // NIGHT23 Task 27 — reviewer-gated rules are wired but not surfaced yet.
    if (rule.reviewPending) continue;
    const matched = rule.params.map((rp) => {
      const p = byName.get(rp.canonical);
      return p && !p.word && matchesPattern(p.flag, rp.pattern) ? p : null;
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
      patternPageSlug: patternSlugForRule(rule.id),
    });
  }
  return out;
}

/**
 * Session 1 Task 2 — parameters a reader recognises and cares about, in the order
 * we would surface them as reassuring. Membership here IS the "clinically
 * meaningful" gate: a within-range value is only offered as reassurance if it is
 * on this list, so trivial indices (RDW, MCHC, MCH, MPV, MCV …) never appear.
 * Canonical names match the content model (see lib/questions/combinations.ts).
 */
export const REASSURING_PRIORITY: readonly string[] = [
  "HbA1c",
  "Fasting Glucose",
  "Creatinine",
  "eGFR",
  "TSH",
  "Free T4 (FT4)",
  "LDL Cholesterol",
  "HDL Cholesterol",
  "Total Cholesterol",
  "Triglycerides",
  "Hemoglobin",
  "Ferritin",
  "Vitamin D (25-OH)",
  "Vitamin B12",
  "Calcium",
  "Uric Acid",
  "CRP",
  "ALT (SGPT)",
  "AST (SGOT)",
  "Total Bilirubin",
  "Albumin",
  "Platelet Count",
  "WBC",
  "Sodium",
  "Potassium",
  "GGT",
  "ALP",
];
const REASSURING_INDEX = new Map(REASSURING_PRIORITY.map((n, i) => [n, i]));

/** Session 1 Task 2 — how many reassuring parameters the summary names at most. */
export const MAX_REASSURING = 3;

/**
 * Session 1 Task 2 — build the "What is reassuring" list. Deterministic: CODE
 * picks which within-range parameters are worth naming (the clinically-meaningful
 * set), preferring those with a cited bodyRole, capped at 3. Factual only — it
 * states the value sits within the lab's range, never that the reader is "fine".
 */
export function buildSynthesisReassuring(params: readonly SynthParam[]): string[] {
  const candidates = params.filter(
    (p) => p.flag === "normal" && isComparable(p) && REASSURING_INDEX.has(p.canonical),
  );
  const ordered = candidates
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      // Prefer parameters that carry a cited one-liner (bodyRole) — a reader
      // recognises them — then the curated priority order, then input order.
      const br = Number(Boolean(b.p.bodyRole)) - Number(Boolean(a.p.bodyRole));
      if (br !== 0) return br;
      const pr =
        (REASSURING_INDEX.get(a.p.canonical) ?? Infinity) -
        (REASSURING_INDEX.get(b.p.canonical) ?? Infinity);
      if (pr !== 0) return pr;
      return a.i - b.i;
    })
    .map((x) => x.p);
  return ordered
    .slice(0, MAX_REASSURING)
    .map((p) => `Your ${p.canonical} (${fmt(p.value, p.unit)}) is within your lab's range.`);
}

/**
 * Session 1 Task 3 — the global limitation, always appended. Factual: it names
 * what the summary does NOT account for (symptoms, medications, history) and
 * hands interpretation to the doctor. Never a diagnosis, never a prediction.
 */
export const GLOBAL_CANNOT_DETERMINE =
  "This summary is based on the values in your report. It does not account for your symptoms, medications, or medical history — your doctor interprets results with all of that context.";

/**
 * Session 1 Task 3 — build "What this report cannot determine" from the Part B
 * rules that fired (their cannotConclude, in fire order) plus the global sentence
 * that always ends the list. Deduplicated, order-preserving.
 */
export function buildCannotDetermine(partB: readonly PartBStatement[]): string[] {
  const byId = new Map(COMBINATION_RULES.map((r) => [r.id, r]));
  const out: string[] = [];
  for (const b of partB) {
    const rule = byId.get(b.ruleId);
    if (rule?.cannotConclude) out.push(rule.cannotConclude);
  }
  out.push(GLOBAL_CANNOT_DETERMINE);
  // Deduplicate while preserving first-appearance order.
  return [...new Set(out)];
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
 * A parameter is COMPARABLE when the lab printed a range to read it against
 * (refLow or refHigh). Session 1 Task 1 counts only these in the opener — a
 * qualitative result or a parameter with no printed range is not "N of M".
 */
function isComparable(p: SynthParam): boolean {
  return p.refLow !== null || p.refHigh !== null;
}

/**
 * Session 1 Task 1 — the deterministic aggregate opener. No model involvement;
 * the wording is fixed and only the counts vary. Returns undefined when there is
 * nothing comparable to count (the page then opens straight into Part A/C).
 */
export function buildSummaryOpener(
  flaggedCount: number,
  comparableCount: number,
): string | undefined {
  if (comparableCount === 0) return undefined;
  if (flaggedCount === 0)
    return `All ${comparableCount} results with a reference range are within your lab's ranges.`;
  if (flaggedCount === 1)
    return `1 of ${comparableCount} results is outside your lab's reference range.`;
  return `${flaggedCount} of ${comparableCount} results are outside your lab's reference ranges.`;
}

/**
 * Session 3 Task 4 — the calm worry-triage signal. Deterministic from flags:
 *   timely   — any critical_high / critical_low is present
 *   routine  — 1+ flagged (borderline/low/high) but nothing critical
 *   all-clear — nothing flagged
 * Borderline-only reports are `routine`, never `timely` (the spec's edge case).
 * The wording carries no "urgent/danger/serious/alarming", no "you have", no
 * diagnosis and no prediction — it holds the T2 line.
 */
export const TRIAGE_TEXT: Record<ReportSummary["triageLevel"], string> = {
  "all-clear":
    "All results with a reference range are within your lab's ranges. Worth keeping for your next routine check-up.",
  routine:
    "Some results are worth mentioning at your next routine appointment. There is no need to rush.",
  timely:
    "One or more results are significantly outside your lab's range. Consider contacting your doctor this week rather than waiting for your next routine appointment.",
};

export function buildTriage(params: readonly SynthParam[]): {
  level: ReportSummary["triageLevel"];
  text: string;
} {
  const hasCritical = params.some(
    (p) => p.flag === "critical_high" || p.flag === "critical_low",
  );
  const anyFlagged = params.some((p) => isFlagged(p.flag));
  const level: ReportSummary["triageLevel"] = hasCritical
    ? "timely"
    : anyFlagged
      ? "routine"
      : "all-clear";
  return { level, text: TRIAGE_TEXT[level] };
}

/**
 * Build the whole report summary deterministically. `analysisSummary`, when a
 * model has rephrased Part A into a calmer opening, is NOT used here — this is
 * the source of truth the model is constrained to. See lib/ai for the v3 path.
 */
export function buildReportSummary(
  params: readonly SynthParam[],
  // FIX-7 — the doctor PDF passes { partACap: Infinity } to list every flagged
  // parameter; the results screen uses the default cap + the overflow anchor.
  opts: { partACap?: number } = {},
): ReportSummary {
  const cap = opts.partACap ?? MAX_PART_A_SENTENCES;
  const partA = buildSynthesisPartA(params, cap);
  const partAOverflow = partAOverflowCount(params, cap);
  const partB = buildSynthesisPartB(params);
  const partC = buildSynthesisPartC(params);
  const orderedFlagged = orderFlaggedForSummary(params).map((p) => p.canonical);
  // Session 1 Task 1 — aggregate counts over COMPARABLE parameters only.
  const comparable = params.filter(isComparable);
  const comparableCount = comparable.length;
  const flaggedCount = comparable.filter((p) => isFlagged(p.flag)).length;
  const opener = buildSummaryOpener(flaggedCount, comparableCount);
  const reassuring = buildSynthesisReassuring(params);
  const cannotDetermine = buildCannotDetermine(partB);
  const triage = buildTriage(params);
  return {
    triageLevel: triage.level,
    triageText: triage.text,
    opener,
    flaggedCount,
    comparableCount,
    reassuring,
    cannotDetermine,
    partA,
    partAOverflow,
    partB,
    partC,
    orderedFlagged,
    hasContent:
      partA.length > 0 || partB.length > 0 || partC.trim().length > 0 || reassuring.length > 0,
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
  const texts = [
    ...summary.partA,
    ...summary.partB.map((b) => b.text),
    summary.partC,
    // Session 1 Tasks 2 & 3 — the new summary strings are held to the same line.
    ...summary.reassuring,
    ...summary.cannotDetermine,
    // Session 3 Task 4 — the triage signal is held to the same T2/T3 line.
    summary.triageText,
  ];
  for (const t of texts) {
    for (const v of diagnosticInferenceViolations(t)) out.push(`T2: ${v}`);
    for (const v of predictionViolations(t)) out.push(`T3: ${v}`);
  }
  // Every Part B statement must carry its citation marker (T7).
  for (const b of summary.partB)
    if (!b.text.includes(`[${b.citation}]`)) out.push(`T7: Part B ${b.ruleId} missing citation`);
  return out;
}
