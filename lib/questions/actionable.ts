/**
 * lib/questions/actionable.ts — ACTIONABLE, report-derived doctor questions
 * (FIXES4 Phase 8; rewritten in Session 3 Task 8 to the patient perspective).
 *
 * Session 3 Task 8 — the question leads with the patient's EXPERIENCE, not the
 * number. It names what the test measures in plain words and lets the doctor
 * bring in the values. NO unit or figure ever appears in a question (the reader
 * does not experience a number — they experience a result "coming back low").
 * Direction and severity are conveyed in words ("a little below", "well below").
 *
 * It is a question, never advice: the app never says "take X", never names a
 * medication or dose, never diagnoses, never predicts (S5). Age/sex is used only
 * where it genuinely changes the clinical question, and then it is cited.
 */

export interface ActionableCtx {
  /** "man" | "woman" | null — the printed sex, as a noun. */
  sexNoun: string | null;
  /** Whether an age band is known (we never state the exact age — privacy). */
  hasAge: boolean;
}

type Direction = "low" | "high";

interface ActionableRule {
  canonical: string;
  direction: Direction;
  build: (c: ActionableCtx, level: string) => string;
}

/** "at my age, " only where age changes the clinical question (never a number). */
const ageClause = (c: ActionableCtx) => (c.hasAge ? "at my age, " : "");

/**
 * The rules. Deliberately a curated set of common flagged parameters where a
 * "what to do" question is genuinely useful and citable. A parameter not covered
 * simply gets the generic what-to-do prompts from the engine. `level` is a plain
 * phrase ("below range", "a little below range", "well below range").
 */
const RULES: ActionableRule[] = [
  {
    canonical: "LDL Cholesterol",
    direction: "high",
    build: (c, level) =>
      `My LDL — the "bad" cholesterol — came back ${level} — ${ageClause(c)}what does that usually mean for my heart health, and what would you suggest I look into? [ACC/AHA]`,
  },
  {
    canonical: "HDL Cholesterol",
    direction: "low",
    build: (c, level) =>
      `My HDL — the "good" cholesterol — came back ${level}${
        c.sexNoun ? ` (the healthy level differs for men and women [NCEP ATP III])` : ""
      }. What does that usually mean, and is there anything I could do about it?`,
  },
  {
    canonical: "Triglycerides",
    direction: "high",
    build: (_c, level) =>
      `My triglycerides — a blood fat — came back ${level}. What does that usually mean, and what would you suggest I look into?`,
  },
  {
    canonical: "Total Cholesterol",
    direction: "high",
    build: (c, level) =>
      `My total cholesterol came back ${level} — ${ageClause(c)}what does that usually mean, and would you suggest lifestyle changes first?`,
  },
  {
    canonical: "Calcium",
    direction: "low",
    build: (_c, level) =>
      `My calcium came back ${level}. What does that usually mean, and would you want to look for a cause?`,
  },
  {
    canonical: "Vitamin D (25-OH)",
    direction: "low",
    build: (_c, level) =>
      `My vitamin D came back ${level}. What does that usually mean, and how is it usually addressed?`,
  },
  {
    // WHO sets sex-specific low-haemoglobin thresholds, so naming the sex is
    // genuinely clinically relevant here — but the question still asks WHAT TO DO,
    // never names a condition (S5), and carries no number.
    canonical: "Hemoglobin",
    direction: "low",
    build: (c, level) =>
      c.sexNoun
        ? `My haemoglobin came back ${level} for a ${c.sexNoun} [WHO] — could this be iron- or diet-related, and what would you want to check?`
        : `My haemoglobin came back ${level} [WHO] — could this be iron- or diet-related, and what would you want to check?`,
  },
  {
    canonical: "Ferritin",
    direction: "low",
    build: (_c, level) =>
      `My iron store result came back ${level}. What does that usually mean, and should I be doing anything about it?`,
  },
  {
    canonical: "TSH",
    direction: "high",
    build: (_c, level) =>
      `My thyroid result (TSH) came back ${level}. Does that usually need treatment or just monitoring, and would you retest to confirm?`,
  },
  {
    canonical: "Vitamin B12",
    direction: "low",
    build: (_c, level) =>
      `My vitamin B12 came back ${level}. What does that usually mean, and would you want to check the cause?`,
  },
  {
    canonical: "Fasting Glucose",
    direction: "high",
    build: (c, level) =>
      `My fasting sugar came back ${level} — ${ageClause(c)}what does that usually mean, and would you want further testing?`,
  },
];

function directionOf(flag: string): Direction | null {
  if (flag === "low" || flag === "critical_low" || flag === "borderline_low") return "low";
  if (flag === "high" || flag === "critical_high" || flag === "borderline_high") return "high";
  return null;
}

/** A plain severity/direction phrase — never a number (Session 3 Task 8). */
export function levelPhrase(flag: string): string {
  const dir = directionOf(flag);
  if (!dir) return "outside range";
  const side = dir === "low" ? "below range" : "above range";
  if (flag.startsWith("borderline")) return `a little ${side}`;
  if (flag.startsWith("critical")) return `well ${side}`;
  return side;
}

/**
 * Build the actionable question for a flagged parameter, or null if there is no
 * curated rule for it (the engine falls back to its generic what-to-do prompt).
 * Takes no value/unit — the question never carries a number (Session 3 Task 8).
 */
export function buildActionableQuestion(
  param: { canonical: string; flag: string },
  ctx: ActionableCtx,
): string | null {
  const dir = directionOf(param.flag);
  if (!dir) return null;
  const rule = RULES.find((r) => r.canonical === param.canonical && r.direction === dir);
  if (!rule) return null;
  return rule.build(ctx, levelPhrase(param.flag));
}

/**
 * HbA1c reads differently for someone diagnosed with diabetes vs not (finding N).
 * The app must NOT decide which the reader is — it presents BOTH framings and
 * asks what to do, cited (ADA + RSSDI). Only for a flagged HbA1c. No number.
 */
export function buildHba1cQuestion(param: { canonical: string; flag: string }): string | null {
  if (param.canonical !== "HbA1c") return null;
  if (!directionOf(param.flag)) return null;
  return `My long-term sugar result (HbA1c) came back ${levelPhrase(
    param.flag,
  )} — if I have not been diagnosed with diabetes, is this high enough to warrant a confirmatory test; and if I have, is it on target for someone like me? What would you recommend? [ADA; RSSDI]`;
}
