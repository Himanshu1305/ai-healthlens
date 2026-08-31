/**
 * lib/questions/actionable.ts — ACTIONABLE, report-derived doctor questions
 * (FIXES4 Phase 8, findings M & N).
 *
 * A question earns its place only if the APP cannot answer it. So these ask WHAT
 * TO DO — not what a number means (the page already explains that). They are
 * spoken in the PATIENT's voice ("what can I do", "would you recommend…"), which
 * is a question, never advice: the app never says "take X" or names a medication
 * or a dose, never diagnoses, never predicts (S5). Age/sex is used ONLY where it
 * genuinely changes the clinical question, and then it is cited.
 *
 * Every NUMBER in a built question is the parameter's own value (from the report
 * input), so the anti-hallucination guarantee holds. The banned "how do you read
 * mine / what does that mean / can you explain" pattern is designed OUT.
 */

export interface ActionableCtx {
  value: number;
  unit: string;
  /** "man" | "woman" | null — the printed sex, as a noun. */
  sexNoun: string | null;
  /** Whether an age band is known (we never state the exact age — privacy). */
  hasAge: boolean;
}

type Direction = "low" | "high";

interface ActionableRule {
  canonical: string;
  direction: Direction;
  build: (c: ActionableCtx) => string;
}

const fmt = (v: number, u: string) => `${v} ${u}`.trim();
/** "at my age, " only where age changes the clinical question (never a number). */
const ageClause = (c: ActionableCtx) => (c.hasAge ? "at my age, " : "");

/**
 * The rules. Deliberately a curated set of common flagged parameters where a
 * "what to do" question is genuinely useful and citable. A parameter not covered
 * simply gets the generic what-to-do prompts from the engine.
 */
const RULES: ActionableRule[] = [
  {
    canonical: "LDL Cholesterol",
    direction: "high",
    build: (c) =>
      `My LDL cholesterol is ${fmt(c.value, c.unit)}, above range — ${ageClause(c)}does this add to my heart risk, and would you recommend changes to diet or exercise, or is treatment worth discussing? [ACC/AHA]`,
  },
  {
    canonical: "HDL Cholesterol",
    direction: "low",
    build: (c) =>
      `My HDL — the "good" cholesterol — is ${fmt(c.value, c.unit)}, below the healthy level${
        c.sexNoun ? ` (which differs for men and women [NCEP ATP III])` : ""
      }. What can I do to raise it: diet, exercise, or would you consider treatment?`,
  },
  {
    canonical: "Triglycerides",
    direction: "high",
    build: (c) =>
      `My triglycerides are ${fmt(c.value, c.unit)}, above range — what would help bring them down: diet, exercise, or is it worth treating?`,
  },
  {
    canonical: "Total Cholesterol",
    direction: "high",
    build: (c) =>
      `My total cholesterol is ${fmt(c.value, c.unit)}, above range — ${ageClause(c)}would you recommend diet and exercise changes first, or is this something to treat?`,
  },
  {
    canonical: "Calcium",
    direction: "low",
    build: (c) =>
      `My calcium is ${fmt(c.value, c.unit)}, below range — would you recommend supplements or more sunlight, or should we look for a cause first?`,
  },
  {
    canonical: "Vitamin D (25-OH)",
    direction: "low",
    build: (c) =>
      `My vitamin D is ${fmt(c.value, c.unit)}, low — would supplements or more sun help, and when would you recheck it?`,
  },
  {
    // WHO sets sex-specific low-haemoglobin thresholds, so naming the sex is
    // genuinely clinically relevant here — but the question still asks WHAT TO DO,
    // never "how do you read mine", and never names a condition (S5).
    canonical: "Hemoglobin",
    direction: "low",
    build: (c) =>
      c.sexNoun
        ? `My hemoglobin is ${fmt(c.value, c.unit)}, below the healthy range for a ${c.sexNoun} [WHO] — could this be iron- or diet-related, and what would you recommend to find the cause?`
        : `My hemoglobin is ${fmt(c.value, c.unit)}, below range — could this be iron- or diet-related, and what would you recommend to find the cause? [WHO]`,
  },
  {
    canonical: "Ferritin",
    direction: "low",
    build: (c) =>
      `My ferritin is ${fmt(c.value, c.unit)}, low — is my iron low, and would you recommend diet changes, supplements, or further tests?`,
  },
  {
    canonical: "TSH",
    direction: "high",
    build: (c) =>
      `My TSH is ${fmt(c.value, c.unit)}, above range — does this need treatment or just monitoring, and would you retest to confirm?`,
  },
  {
    canonical: "Vitamin B12",
    direction: "low",
    build: (c) =>
      `My vitamin B12 is ${fmt(c.value, c.unit)}, low — would diet changes or supplements help, and would you check the cause?`,
  },
  {
    canonical: "Fasting Glucose",
    direction: "high",
    build: (c) =>
      `My fasting glucose is ${fmt(c.value, c.unit)}, above range — ${ageClause(c)}would you recommend lifestyle changes or further testing to check for diabetes?`,
  },
];

function directionOf(flag: string): Direction | null {
  if (flag === "low" || flag === "critical_low" || flag === "borderline_low") return "low";
  if (flag === "high" || flag === "critical_high" || flag === "borderline_high") return "high";
  return null;
}

/**
 * Build the actionable question for a flagged parameter, or null if there is no
 * curated rule for it (the engine falls back to its generic what-to-do prompt).
 */
export function buildActionableQuestion(
  param: { canonical: string; value: number; unit: string; flag: string },
  ctx: Omit<ActionableCtx, "value" | "unit">,
): string | null {
  const dir = directionOf(param.flag);
  if (!dir) return null;
  const rule = RULES.find((r) => r.canonical === param.canonical && r.direction === dir);
  if (!rule) return null;
  return rule.build({ value: param.value, unit: param.unit, sexNoun: ctx.sexNoun, hasAge: ctx.hasAge });
}

/**
 * HbA1c reads differently for someone diagnosed with diabetes vs not (finding N).
 * The app must NOT decide which the reader is — it presents BOTH framings and
 * asks what to do, cited (ADA + RSSDI). Only for a flagged HbA1c.
 */
export function buildHba1cQuestion(param: {
  canonical: string;
  value: number;
  unit: string;
  flag: string;
}): string | null {
  if (param.canonical !== "HbA1c") return null;
  if (!directionOf(param.flag)) return null;
  return `My HbA1c is ${fmt(param.value, param.unit)} — if I have not been diagnosed with diabetes, is this high enough to warrant a confirmatory test; and if I have, is it on target for someone like me? What would you recommend? [ADA; RSSDI]`;
}
