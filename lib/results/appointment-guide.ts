/**
 * lib/results/appointment-guide.ts — Session 4 Task 3. The "Prepare for your
 * appointment" guide, built DETERMINISTICALLY from the report (no model):
 *   A — what to bring (static)
 *   B — what to tell your doctor (report-specific: the flagged parameter names)
 *   C — your questions (the top patient-perspective questions already generated)
 *   D — what your doctor may check next (nextTests from the combination rules that
 *       fired)
 * Every string holds the T2 line: it names what came back outside range, never a
 * diagnosis, never a prescription, never a drug name.
 */
import { COMBINATION_RULES, type FlagPattern } from "@/lib/questions/combinations";

export interface AppointmentGuide {
  whatToBring: string[];
  whatToTell: string[];
  questions: string[];
  nextChecks: string[];
  /** The flagged parameter names, in plain English (for tests + Section B). */
  flaggedNames: string[];
}

export const APPOINTMENT_WHAT_TO_BRING: readonly string[] = [
  "Your lab report (the original)",
  "A list of all medications and supplements you take",
  "Any symptoms you have had and when they started",
  "Your previous reports if you have them",
];

const MENTION_LINES: readonly string[] = [
  "Mention if you have been unwell recently",
  "Mention any medications or supplements you started or stopped in the past few weeks",
];

function isLow(flag: string): boolean {
  return flag === "low" || flag === "critical_low" || flag === "borderline_low";
}
function isHigh(flag: string): boolean {
  return flag === "high" || flag === "critical_high" || flag === "borderline_high";
}
function isFlagged(flag: string): boolean {
  return isLow(flag) || isHigh(flag);
}
function matches(flag: string, pattern: FlagPattern): boolean {
  if (pattern === "low") return isLow(flag);
  if (pattern === "high") return isHigh(flag);
  if (pattern === "flagged") return isFlagged(flag);
  return flag === "normal";
}

/** Pattern families, so related rules (three lipid patterns) give one line. */
export function checkFamily(label: string): string {
  const l = label.toLowerCase();
  if (/lipid|cholesterol|hdl|ldl|triglycer/.test(l)) return "lipid";
  if (/sugar|glucose|insulin|hba1c|diabet/.test(l)) return "sugar";
  if (/thyroid|tsh/.test(l)) return "thyroid";
  if (/liver|\balt\b|\bast\b|bilirubin/.test(l)) return "liver";
  if (/kidney|creatinine|urea|egfr/.test(l)) return "kidney";
  return l;
}

export interface GuideParam {
  canonical: string;
  flag: string;
}

/**
 * FIX-9 — the canonical names that appear in a combination rule that FIRES on
 * these params ("what's read together"). The doctor PDF uses this, with the
 * flagged set, to decide which per-parameter care notes belong there — a note on
 * a within-range parameter the doctor isn't discussing is just noise.
 */
export function readTogetherNames(params: GuideParam[]): Set<string> {
  const flagByName = new Map(params.map((p) => [p.canonical, p.flag]));
  const names = new Set<string>();
  for (const rule of COMBINATION_RULES) {
    const fired = rule.params.every((rp) => {
      const f = flagByName.get(rp.canonical);
      return f != null && matches(f, rp.pattern);
    });
    if (fired) for (const rp of rule.params) names.add(rp.canonical);
  }
  return names;
}

/**
 * Build the guide for one report. `questions` are the already-generated patient-
 * perspective questions (top 4 used). The MOST RECENT report's params are passed;
 * in a comparison the caller supplies the newest.
 */
export function buildAppointmentGuide(input: {
  params: GuideParam[];
  questions: string[];
}): AppointmentGuide {
  const flaggedNames = input.params.filter((p) => isFlagged(p.flag)).map((p) => p.canonical);

  const whatToTell =
    flaggedNames.length > 0
      ? [
          `These results came back outside your lab's range: ${flaggedNames.join(", ")}.`,
          ...MENTION_LINES,
        ]
      : ["All your results are within your lab's range.", ...MENTION_LINES];

  // Section D — nextTests from the combination rules that fired on this report.
  const flagByName = new Map(input.params.map((p) => [p.canonical, p.flag]));
  const nextChecks: string[] = [];
  const fired_: Array<{ pattern: string; tests: string }> = [];
  for (const rule of COMBINATION_RULES) {
    const fired = rule.params.every((rp) => {
      const f = flagByName.get(rp.canonical);
      return f != null && matches(f, rp.pattern);
    });
    if (fired && rule.patternName && rule.nextTests) {
      fired_.push({ pattern: rule.patternName, tests: rule.nextTests });
    }
  }
  // 30 Dec 2026 — several lipid rules fired on one report and printed four
  // near-identical lines. Keep one line per pattern family, and drop a test list
  // already contained in a longer one.
  const byFamily = new Map<string, { pattern: string; tests: string }>();
  for (const f of fired_) {
    const key = checkFamily(f.pattern);
    const prev = byFamily.get(key);
    if (!prev || f.tests.length > prev.tests.length) byFamily.set(key, f);
  }
  const kept = [...byFamily.values()].filter(
    (f, _i, all) => !all.some((o) => o !== f && o.tests.length > f.tests.length && o.tests.includes(f.tests)),
  );
  for (const f of kept) nextChecks.push(`For ${f.pattern}, your doctor may want to check ${f.tests}.`);
  if (nextChecks.length === 0) {
    nextChecks.push("Your doctor will review your results alongside your symptoms and history.");
  }

  return {
    whatToBring: [...APPOINTMENT_WHAT_TO_BRING],
    whatToTell,
    questions: input.questions.slice(0, 4),
    nextChecks,
    flaggedNames,
  };
}
