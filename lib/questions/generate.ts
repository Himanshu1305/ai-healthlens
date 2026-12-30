/**
 * lib/questions/generate.ts — DETERMINISTIC, report-derived doctor questions.
 *
 * The numbers come from the report data (the database), NEVER from a model. The
 * engine decides WHICH values, WHICH combinations, and WHAT changed; a model may
 * later only rephrase (Phase 6). Every number that appears in a generated
 * question is guaranteed to exist in the input, because the question is built
 * from that input — asserted in tests (anti-hallucination).
 */
import { checkFamily } from "@/lib/results/appointment-guide";

/** Plain group names for families of related combination rules. */
const FAMILY_LABEL: Record<string, string> = {
  lipid: "the cholesterol markers",
  sugar: "the blood-sugar markers",
  thyroid: "the thyroid markers",
  liver: "the liver markers",
  kidney: "the kidney markers",
};
import type { QuestionGroup, QuestionGroupKey } from "@/lib/types";
import { COMBINATION_RULES, type FlagPattern } from "@/lib/questions/combinations";
import { buildActionableQuestion, buildHba1cQuestion } from "@/lib/questions/actionable";
import { patternSlugForRule } from "@/lib/results/synthesis";
import { getPatternPage } from "@/content/patterns/data";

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
  //    Session 3 Task 8: the question leads with the patient's EXPERIENCE and a
  //    PLAIN description of what came back flagged together (the rule's groupLabel),
  //    never the numbers — the doctor can see those. Four templates: a connection
  //    question per fired pattern, then one next-steps, one lifestyle (only when
  //    the pattern has a food/lifestyle angle) and one timeline question.
  const firedRules = COMBINATION_RULES.filter((rule) =>
    rule.params.every((rp) => {
      const p = byName.get(rp.canonical);
      return p != null && matchesPattern(p.flag, rp.pattern);
    }),
  );
  // 30 Dec 2026 — one question per family: three lipid rules used to give three
  // near-identical questions ("the LDL and HDL…", "the non-HDL and HDL…", "the
  // cholesterol ratios"). Related labels collapse into one plain group name.
  const seenFamilies = new Set<string>();
  for (const rule of firedRules) {
    const fam = checkFamily(rule.groupLabel);
    if (seenFamilies.has(fam)) continue;
    seenFamilies.add(fam);
    const label = FAMILY_LABEL[fam] ?? rule.groupLabel;
    aboutThis.push(
      `Some of my results came back flagged together — ${label}. Could these be connected, and is there something I should look into?`,
    );
  }
  if (firedRules.length > 0) {
    const first = firedRules[0];
    const firstLabel = FAMILY_LABEL[checkFamily(first.groupLabel)] ?? first.groupLabel;
    whatNext.push(
      `What would the next step usually be when ${firstLabel} show up flagged together?`,
    );
    const slug = patternSlugForRule(first.id);
    const pattern = slug ? getPatternPage(slug) : null;
    if (pattern && (pattern.foodHubSlug || pattern.lifestyleNote)) {
      whatNext.push(
        `Is there anything I could try in terms of diet or activity that might help with ${firstLabel}?`,
      );
    }
    bigger.push(`Is this the kind of thing that changes quickly, or is it usually slow-moving?`);
  }

  // 2) ACTIONABLE, report-derived questions (FIXES4 M): WHAT TO DO, in the
  //    patient's voice, using age/sex ONLY where it changes the clinical question
  //    (cited). This REPLACES the old "how do you read mine for a man?" pattern,
  //    which asked the doctor to explain the range — something the doctor can
  //    already see, and a waste of consultation time (the founder's complaint).
  const sex = (opts.sex ?? "").trim();
  const actionCtx = {
    sexNoun: sex ? sexNoun(sex) : null,
    hasAge: !!(opts.ageBand ?? "").trim(),
  };
  for (const p of flagged) {
    // HbA1c reads differently for a diagnosed vs undiagnosed reader — present
    // BOTH, never decide which the reader is (finding N).
    const hba1c = buildHba1cQuestion({ canonical: p.canonical, flag: p.flag });
    if (hba1c) {
      whatNext.push(hba1c);
      continue;
    }
    const q = buildActionableQuestion({ canonical: p.canonical, flag: p.flag }, actionCtx);
    if (q) whatNext.push(q);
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
