/**
 * lib/questions/generate.ts — DETERMINISTIC, report-derived doctor questions.
 *
 * The numbers come from the report data (the database), NEVER from a model. The
 * engine decides WHICH values, WHICH combinations, and WHAT changed; a model may
 * later only rephrase (Phase 6). Every number that appears in a generated
 * question is guaranteed to exist in the input, because the question is built
 * from that input — asserted in tests (anti-hallucination).
 */
import type { QuestionGroup, QuestionGroupKey } from "@/lib/types";
import { COMBINATION_RULES, type FlagPattern } from "@/lib/questions/combinations";

export interface EngineParam {
  canonical: string;
  value: number;
  unit: string;
  flag: string;
  refLow: number | null;
  refHigh: number | null;
}

export interface PriorParam {
  canonical: string;
  value: number;
  unit: string;
}

export interface PriorReport {
  label?: string; // e.g. "six months ago"
  params: PriorParam[];
}

export interface PanelCoverage {
  panelName: string;
  tested: number;
  total: number;
}

export interface GenerateOptions {
  priorReports?: PriorReport[];
  coverage?: PanelCoverage[];
  /** Practical maximum number of questions (default 6 — FIXES2 finding 7). */
  max?: number;
  /** The patient's sex (from the report), for sex-specific, citable questions. */
  sex?: string | null;
  /** The patient's age band (from the report). Reserved for age-specific questions. */
  ageBand?: string | null;
}

// FIXES2 finding 7 — "too many questions and too basic". A doctor's appointment
// is short; a list of twelve is not usable. Cap tight so the FEW that appear are
// the ones worth the reader's limited consultation time.
const DEFAULT_MAX = 6;

/**
 * Parameters whose reference range is genuinely SEX-stratified by a named body —
 * so a "how do you read mine for a man/woman?" question is citable and NOT
 * something the app already answers (the page shows the lab's single printed
 * range, not whether the doctor applies a sex-specific interpretation). Kept
 * deliberately small: only where a real body publishes sex-specific thresholds.
 */
const SEX_SPECIFIC_RANGE: Array<{ canonical: string; body: string }> = [
  { canonical: "Hemoglobin", body: "WHO" }, // WHO anaemia thresholds differ by sex
  { canonical: "HDL Cholesterol", body: "NCEP ATP III" }, // sex-specific HDL cut-points
];

/** "Male" → "man", "Female" → "woman"; otherwise a lowercased printed value. */
function sexNoun(sex: string): string {
  const s = sex.trim().toLowerCase();
  if (s === "male") return "man";
  if (s === "female") return "woman";
  return s;
}

function isLow(flag: string): boolean {
  return flag === "low" || flag === "critical_low" || flag === "borderline_low";
}
function isHigh(flag: string): boolean {
  return flag === "high" || flag === "critical_high" || flag === "borderline_high";
}
function isFlagged(flag: string): boolean {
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

/** Severity ordering: critical > (low/high) > borderline. */
function severity(flag: string): number {
  if (flag.startsWith("critical")) return 0;
  if (flag === "low" || flag === "high") return 1;
  if (flag.startsWith("borderline")) return 2;
  return 3;
}

function fmt(value: number, unit: string): string {
  return `${value} ${unit}`.trim();
}

/**
 * Comparison-derived, CROSS-REPORT doctor questions (Session B, Phase 3.3).
 *
 * These are the ONLY questions gated behind Pro — derived from comparing the
 * current report against a previous one (what changed over time). Per-parameter,
 * single-report questions (from `generateReportQuestions`) are part of the core
 * promise and remain FREE. Every number here exists in the input.
 */
export function generateComparisonQuestions(
  params: EngineParam[],
  priorReports: PriorReport[],
): QuestionGroup[] {
  const byName = new Map(params.map((p) => [p.canonical, p]));
  const changedNames: string[] = [];
  let when = "";
  for (const prior of priorReports) {
    if (prior.label) when = prior.label;
    for (const pp of prior.params) {
      const cur = byName.get(pp.canonical);
      if (!cur) continue;
      if (cur.value === pp.value) continue; // identical → nothing changed
      if (!changedNames.includes(cur.canonical)) changedNames.push(cur.canonical);
    }
  }
  if (changedNames.length === 0) return [];
  // FINDING 12 — do NOT read every changed value back to the doctor ("My X has
  // changed from A to B — what would you suggest?"): the doctor can see the
  // numbers, so that is report-reading, not a question. Ask the thing the app
  // CANNOT answer — which of the changes matter for THIS person, given their
  // history — and name WHICH tests moved (not the values), as ONE question.
  // Finding 11 — first person throughout ("my last report", not "your").
  const suffix = when ? ` since ${when}` : "";
  const named = changedNames.slice(0, 3).join(", ");
  const overflow = changedNames.length > 3 ? ", among others" : "";
  // Finding 6: a DISTINCT bucket, so this gated cross-report set never renders a
  // second "About retesting" heading beside the free single-report questions.
  return [
    {
      group: "about_changes",
      questions: [
        `A few of my results have moved${suffix} — ${named}${overflow}. Which of these changes matter for someone like me, and do any need attention now?`,
      ],
    },
  ];
}

/**
 * Build grouped, ordered, report-derived questions. Ordered most-important-first
 * so if the user asks only two, they ask the right two.
 *
 * NOTE: the FREE single-report set never restates cross-report value changes
 * (finding 12). Cross-report "what changed" is produced once, without reading
 * values back, by `generateComparisonQuestions` (the gated set).
 */
export function generateReportQuestions(
  params: EngineParam[],
  opts: GenerateOptions = {},
): QuestionGroup[] {
  const max = opts.max ?? DEFAULT_MAX;
  const byName = new Map(params.map((p) => [p.canonical, p]));

  const flagged = params
    .filter((p) => isFlagged(p.flag))
    .sort((a, b) => severity(a.flag) - severity(b.flag));

  const aboutThis: string[] = [];
  const whatNext: string[] = [];
  const retest: string[] = [];
  const bigger: string[] = [];

  // 1) Cross-parameter combination questions (high value — read together).
  for (const rule of COMBINATION_RULES) {
    const matched = rule.params.map((rp) => {
      const p = byName.get(rp.canonical);
      return p && matchesPattern(p.flag, rp.pattern) ? p : null;
    });
    if (matched.every((m) => m !== null)) {
      const vals = (matched as EngineParam[]).map((p) => ({ value: p.value, unit: p.unit }));
      aboutThis.push(rule.question(vals));
    }
  }

  // 2) Sex-specific questions for flagged values, ONLY where a named body
  //    publishes a sex-specific threshold (finding 7 + Phase 4). These ask
  //    something the page does NOT answer — whether the doctor reads the range
  //    differently for this person — and name the real number. The old
  //    "what does that mean for me specifically?" questions (which simply asked
  //    the app to re-explain a value it already explains) are removed.
  const sex = (opts.sex ?? "").trim();
  if (sex) {
    for (const p of flagged) {
      const entry = SEX_SPECIFIC_RANGE.find((e) => e.canonical === p.canonical);
      if (!entry) continue;
      aboutThis.push(
        `My ${p.canonical} is ${fmt(p.value, p.unit)}. The usual range for this test differs between men and women — how do you read mine for a ${sexNoun(sex)} [${entry.body}]?`,
      );
    }
  }

  // 3) What to do next — one calm, non-prescriptive prompt when anything is flagged.
  if (flagged.length > 0) {
    whatNext.push(
      `Given my out-of-range results, is there anything you would suggest I do or change?`,
    );
    whatNext.push(
      `Which of these results matters most for someone like me, and which can I set aside for now?`,
    );
  }

  // 4) Retest — a single, genuinely useful prompt when anything is flagged.
  //    FINDING 12: the per-parameter "My X has changed from A to B — what would
  //    you suggest?" questions are REMOVED here (they read a number the doctor
  //    can already see). Cross-report change is handled once, without enumerating
  //    values, by generateComparisonQuestions (the gated set).
  if (flagged.length > 0) {
    retest.push(`Which of my results should be repeated, and when?`);
  }

  // 5) Bigger picture — coverage (partial panels), informational not a recommendation.
  for (const cov of opts.coverage ?? []) {
    if (cov.tested < cov.total) {
      bigger.push(
        `My ${cov.panelName} was only partly done (${cov.tested} of ${cov.total} tests) — is it worth completing the rest?`,
      );
    }
  }

  // All-normal report: no manufactured per-value questions — one calm prompt.
  if (flagged.length === 0 && aboutThis.length === 0) {
    aboutThis.push(
      `All my results are within range — is there anything in them you would still want to keep an eye on?`,
    );
  }

  const rawGroups: { group: QuestionGroupKey; questions: string[] }[] = [
    { group: "about_this_result", questions: aboutThis },
    { group: "what_to_do_next", questions: whatNext },
    { group: "about_retesting", questions: retest },
    { group: "about_the_bigger_picture", questions: bigger },
  ];

  // Enforce a sane practical maximum, most-important-first (groups already in
  // importance order; questions within a group already ordered by severity).
  let budget = max;
  const out: QuestionGroup[] = [];
  for (const g of rawGroups) {
    if (budget <= 0) break;
    const take = g.questions.slice(0, budget);
    if (take.length === 0) continue;
    budget -= take.length;
    out.push({ group: g.group, questions: take });
  }
  return out;
}
