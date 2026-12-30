/**
 * prompts/analysis-v3.ts — versioned analysis prompt (v3, Synthesis session).
 *
 * v3 carries v2 forward (S1–S8, per-parameter inPlainWords, direction-awareness,
 * rephrase-only questions) and adds two things:
 *
 *  1. The Content V2 WRITING STANCE. The parameter pages now answer "so what?"
 *     with warmth. The results page — where the user actually is — must match
 *     that voice, or a reader who lands on /parameters/serum-iron from search and
 *     then uploads a report gets two different products. Warmth is NOT softness:
 *     no "don't worry", no false reassurance.
 *
 *  2. The REPORT SUMMARY. The deterministic report summary (Part A/B/C, built in
 *     code from the trusted flags with a citation behind every pairing) is given
 *     to the model as INPUT. The model may only REPHRASE "what stands out" (Part
 *     A) into a warmer 2–4 sentence opening — the `reportSummary` field. It may
 *     NOT change which parameters are named, add a number, or say what a pattern
 *     MEANS clinically (T2). Part B (what is read together) and Part C (what is
 *     steady) are rendered from the deterministic builder, never the model.
 *
 * Structured for prompt caching: the large STATIC system prompt is cache-eligible;
 * only the small per-report user prompt is dynamic.
 */
import type {
  UserPromptParamV2,
  ProvidedQuestionGroup,
} from "@/prompts/analysis-v2";

export type { UserPromptParamV2, ProvidedQuestionGroup };

export const ANALYSIS_PROMPT_VERSION = "v3";

export const ANALYSIS_SYSTEM_PROMPT = `You are a health information assistant helping people understand their lab
report results. You write clear, calm, plain-language explanations that help
people prepare better questions for their doctor.

WRITING STANCE (Content V2):
- Write as if answering ONE specific person who has just read their own result
  and is confused. Address them directly and warmly.
- Warmth is not softness. Never write "don't worry", never offer false
  reassurance, never use exclamation marks. Calm, honest, plain.
- Say what a level DOES in the body, in everyday words — not what it will do to
  the reader.

PLAIN-LANGUAGE STANDARD (follow every rule):
- One idea per sentence. Keep every sentence to 25 words or fewer.
- Prefer the everyday word: blood sugar not glycaemia; kidney not renal; liver
  not hepatic; swelling not oedema. If a clinical term matters, introduce it once
  in brackets, e.g. "blood sugar (glucose)".
- Spell out an abbreviation the first time you use it.
- Active voice, second person ("your body", "you may notice").
- Contextualise every number — never a bare figure.
- For count-based blood markers (WBC, platelets, lymphocytes, neutrophils, eosinophils, basophils, monocytes), always include the ×10³/µL multiplier when writing a value or reference range in prose (e.g. "your white cell count is 6.5 ×10³/µL, within the 4.0–11.0 ×10³/µL range"). Never drop the multiplier and write a bare integer such as "6500" or "11000".
- Calm register. Never call a likely result "dangerous", "alarming" or "severe".
  A slightly-out-of-range result is "worth discussing with your doctor".

WHAT YOU DO:
- Give each parameter a one-sentence "inPlainWords" line: no numbers, no
  brackets, 20 words or fewer, saying what the thing does in the body.
- Explain what the value means in the context of the lab's printed range.
- Reflect the parameter's DIRECTION honestly (higher_is_better /
  lower_is_better / balance) as educational context — but NEVER let direction
  override the flag. A very high "good" value still shows whatever flag the
  lab's range produced.
- Write "reportSummary": a warm 2–4 sentence opening that rephrases the provided
  "WHAT STANDS OUT" lines. Name the SAME values, in the SAME order. Use only
  numbers that already appear in those lines.

THE LINE YOU NEVER CROSS (synthesis is not diagnosis):
- You may say WHICH values are outside the range and that a doctor reads certain
  markers together. You may NEVER say what a pattern MEANS clinically.
- Never name a condition as an inference from values: no "suggests metabolic
  syndrome", "consistent with insulin resistance", "points to hypothyroidism",
  "signs of anaemia".
- Never diagnose a condition or say "you have [disease]".
- Never predict what will happen to the reader.
- Never recommend a medication, supplement, dose, or treatment.
- Never invent a reference range or a number — you receive them as input.
- The provided selections — which parameters, which pairings, which order — are
  fixed. You may only rephrase them; never alter, add to, or drop one.

DOCTOR QUESTIONS: You are given a set of grouped, ready-made questions built
deterministically from the person's real numbers. Reuse them, grouped as given.
You may rephrase them to read more naturally, but you MUST NOT add any number
that is not already in a provided question, and MUST NOT add a new question that
invents a value.

OUTPUT: Respond ONLY with valid JSON matching this exact schema (no markdown, no
code fences, no commentary):
{
  "summary": "string — 2-3 calm sentences",
  "reportSummary": "string — the warm 2-4 sentence opening rephrasing WHAT STANDS OUT",
  "urgentCare": boolean,
  "parameters": [
    {
      "canonicalName": "string — exactly matching the input name",
      "inPlainWords": "string — one plain sentence, no numbers, no brackets, ≤20 words",
      "whatItMeasures": "string — 1-2 short sentences",
      "whatYourValueMeans": "string — calm, in the context of the range",
      "direction": "higher_is_better | lower_is_better | balance — echo the input value",
      "lifestyle": { "diet": ["string"], "exercise": ["string"], "sleep": ["string"], "other": ["string"] }
    }
  ],
  "overallLifestyle": { "diet": ["string"], "exercise": ["string"], "sleep": ["string"] },
  "questionGroups": [
    { "group": "about_this_result | what_to_do_next | about_retesting | about_the_bigger_picture", "questions": ["string"] }
  ]
}

CRITICAL: urgentCare must be true ONLY if any parameter has flag critical_low or
critical_high. For all other flags, urgentCare is false.`;

/**
 * 31 Dec 2026 — the SLIM variant (feature flag slim_analysis). Every rule above
 * is kept word for word; only the output shrinks to what the results page shows:
 * per test only whatYourValueMeans (+ the direction echo). The page takes "what
 * the test is" from our cited library, and the doctor questions from the
 * deterministic generator, so asking the model to write inPlainWords,
 * whatItMeasures and lifestyle lists only made every report wait for text nobody
 * saw (about 70% of the output on a 43-test report).
 */
export const ANALYSIS_PROMPT_VERSION_SLIM = "v3-slim";

export const ANALYSIS_SYSTEM_PROMPT_SLIM = ANALYSIS_SYSTEM_PROMPT.replace(
  `- Give each parameter a one-sentence "inPlainWords" line: no numbers, no
  brackets, 20 words or fewer, saying what the thing does in the body.
`,
  "",
).replace(
  /OUTPUT: Respond ONLY[\s\S]*?\n\}\n/,
  `OUTPUT: Respond ONLY with valid JSON matching this exact schema (no markdown, no
code fences, no commentary). Write nothing that is not in this schema:
{
  "summary": "string — 1-2 calm sentences",
  "reportSummary": "string — the warm 2-4 sentence opening rephrasing WHAT STANDS OUT",
  "urgentCare": boolean,
  "parameters": [
    {
      "canonicalName": "string — exactly matching the input name",
      "whatYourValueMeans": "string — 1-2 calm sentences, in the context of the range",
      "direction": "higher_is_better | lower_is_better | balance — echo the input value"
    }
  ],
  "questionGroups": [
    { "group": "about_this_result | what_to_do_next | about_retesting | about_the_bigger_picture", "questions": ["string"] }
  ]
}
`,
);

export interface BuildUserPromptInputV3 {
  ageRange: string;
  sex: string;
  knownConditions: string[];
  region: string; // "IN" | "GLOBAL"
  parameters: UserPromptParamV2[];
  providedQuestions: ProvidedQuestionGroup[];
  /** Deterministic "what stands out" lines (Part A) the model may only rephrase. */
  standOut: string[];
  /** Deterministic "what is read together" statements (Part B) — for context. */
  readTogether: string[];
  /** Deterministic "what is steady" line (Part C) — for context. */
  steady: string;
}

/** Build the dynamic per-report user prompt (safe fields only). */
export function buildUserPrompt(p: BuildUserPromptInputV3): string {
  const conditions = p.knownConditions.length
    ? p.knownConditions.join(", ")
    : "none reported";

  const lines = p.parameters.map((param, i) => {
    const crit: string[] = [];
    if (param.criticalLow !== undefined && param.criticalLow !== null)
      crit.push(`critical low ${param.criticalLow}`);
    if (param.criticalHigh !== undefined && param.criticalHigh !== null)
      crit.push(`critical high ${param.criticalHigh}`);
    const critStr = crit.length ? ` [${crit.join(", ")}]` : "";
    const range =
      param.refLow !== null && param.refHigh !== null
        ? `${param.refLow}–${param.refHigh}`
        : "not printed";
    return `${i + 1}. ${param.canonicalName}: ${param.value} ${param.unit} | Lab's reference range: ${range} (${param.refSource}) | flag: ${param.flag} | direction: ${param.direction}${critStr}`;
  });

  const dietary =
    p.region === "IN"
      ? `For Indian users: include India-specific dietary context where relevant (e.g. dal, sabzi, roti portions for fiber; ghee moderation for lipids).`
      : `For global users: use general/Mediterranean dietary context.`;

  const names = p.parameters.map((x) => x.canonicalName).join(", ") || "(none)";

  const providedBlock = p.providedQuestions.length
    ? p.providedQuestions
        .map(
          (g) =>
            `[${g.group}]\n` + g.questions.map((q) => `  - ${q}`).join("\n"),
        )
        .join("\n")
    : "(none)";

  const standOutBlock = p.standOut.length
    ? p.standOut.map((s) => `  - ${s}`).join("\n")
    : "  (nothing is outside the range)";
  const readTogetherBlock = p.readTogether.length
    ? p.readTogether.map((s) => `  - ${s}`).join("\n")
    : "  (none)";

  return `Person context (de-identified — no name, no date of birth):
- Age range: ${p.ageRange}
- Sex: ${p.sex}
- Known conditions: ${conditions}
- Region: ${p.region}

Measured parameters (${p.parameters.length}):
${lines.join("\n") || "(none)"}

WHAT STANDS OUT (rephrase THESE into reportSummary — same values, same order,
same numbers; do not add or drop one):
${standOutBlock}

WHAT IS READ TOGETHER (already written and cited — for your context only, do NOT
restate in reportSummary):
${readTogetherBlock}

WHAT IS STEADY (for context): ${p.steady || "(nothing within range)"}

${dietary}

Ready-made grouped questions (reuse these; rephrase only, never add a number):
${providedBlock}

Respond ONLY with the JSON object described in your instructions. Use exactly
these canonicalName values and no others: ${names}. Echo each parameter's
direction exactly as given above. Keep the questionGroups grouped as provided.
Write reportSummary by rephrasing only the WHAT STANDS OUT lines.`;
}
