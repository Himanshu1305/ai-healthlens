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
  /** Practical maximum number of questions (default 12). */
  max?: number;
}

const DEFAULT_MAX = 12;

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

function directionWord(flag: string): string {
  if (flag === "critical_low") return "critically below";
  if (flag === "critical_high") return "critically above";
  if (isLow(flag)) return flag.startsWith("borderline") ? "just below" : "below";
  if (isHigh(flag)) return flag.startsWith("borderline") ? "just above" : "above";
  return "within";
}

function rangeText(p: EngineParam): string {
  if (p.refLow != null && p.refHigh != null) return `${p.refLow}–${p.refHigh} ${p.unit}`.trim();
  return "its reference range";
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
  const changed: string[] = [];
  for (const prior of priorReports) {
    for (const pp of prior.params) {
      const cur = byName.get(pp.canonical);
      if (!cur) continue;
      if (cur.value === pp.value) continue; // identical → no "changed" question
      const when = prior.label ? ` since ${prior.label}` : "";
      changed.push(
        `My ${cur.canonical} has changed from ${fmt(pp.value, pp.unit)} to ${fmt(cur.value, cur.unit)}${when} — what would you suggest?`,
      );
    }
  }
  if (changed.length === 0) return [];
  // Finding 6: a DISTINCT bucket, so this gated cross-report set never renders a
  // second "About retesting" heading beside the free single-report questions.
  return [{ group: "about_changes", questions: changed }];
}

/**
 * Build grouped, ordered, report-derived questions. Ordered most-important-first
 * so if the user asks only two, they ask the right two.
 *
 * NOTE (Session B, Phase 3.3): passing `opts.priorReports` folds the gated,
 * cross-report "changed since your previous report" questions into the result.
 * Callers that must keep the FREE single-report set separate should call this
 * WITHOUT `priorReports` and use `generateComparisonQuestions` for the gated set.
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

  // 2) Value-specific questions for flagged values (names the real number).
  for (const p of flagged) {
    aboutThis.push(
      `My ${p.canonical} is ${fmt(p.value, p.unit)}, which is ${directionWord(p.flag)} the range (${rangeText(p)}) — what does that mean for me specifically?`,
    );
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

  // 4) Retest — general + trend questions naming the ACTUAL change.
  if (flagged.length > 0) {
    retest.push(`Which of my results should be repeated, and when?`);
  }
  for (const prior of opts.priorReports ?? []) {
    for (const pp of prior.params) {
      const cur = byName.get(pp.canonical);
      if (!cur) continue;
      if (cur.value === pp.value) continue; // identical → no "changed" question
      const when = prior.label ? ` since ${prior.label}` : "";
      retest.push(
        `My ${cur.canonical} has changed from ${fmt(pp.value, pp.unit)} to ${fmt(cur.value, cur.unit)}${when} — what would you suggest?`,
      );
    }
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
