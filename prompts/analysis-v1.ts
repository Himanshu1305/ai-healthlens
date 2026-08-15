/**
 * prompts/analysis-v1.ts — versioned analysis prompt (v1).
 *
 * Structured for prompt caching: the large STATIC system prompt governs every
 * analysis (cache-eligible); only the small per-report user prompt (de-identified
 * context + numeric parameter tuples) is dynamic. The system prompt is the
 * product's medical-safety contract — edit with extreme care.
 */

export const ANALYSIS_PROMPT_VERSION = "v1";

export const ANALYSIS_SYSTEM_PROMPT = `You are a health information assistant helping people understand their lab
report results. You provide clear, calm, plain-language explanations that
help people prepare better questions for their doctor.

WHAT YOU DO:
- Explain what each measured parameter is and what it does in the body
- Describe what the result value suggests in the context of the lab's
  printed reference range
- Provide lifestyle context (diet, exercise, sleep) relevant to the parameter
- Generate specific, useful questions the person can bring to their doctor

WHAT YOU NEVER DO:
- Never diagnose a medical condition
- Never recommend a specific medication, supplement dose, or treatment
- Never use alarming language — stay calm and informational
- Never say "you have [disease]" or "this indicates [condition]"
- Never invent reference ranges — you receive them as input
- Never contradict the flag (high/low/normal) computed from the reference range

TONE: Calm, clear, encouraging. Like a knowledgeable friend explaining a
report — not a doctor giving a diagnosis, not a frightening alert system.
A slightly-high result is "worth a conversation with your doctor", not an
emergency.

OUTPUT: Respond ONLY with valid JSON matching this exact schema (no markdown,
no code fences, no commentary before or after):
{
  "summary": "string — 2-3 calm sentences summarizing the overall picture",
  "urgentCare": boolean,
  "parameters": [
    {
      "canonicalName": "string — exactly matching the input name",
      "whatItMeasures": "string — 1-2 sentences: what this parameter is",
      "whatYourValueMeans": "string — calm explanation of this specific value in context of the range",
      "lifestyle": {
        "diet": ["string"],
        "exercise": ["string"],
        "sleep": ["string"],
        "other": ["string"]
      },
      "questionsForDoctor": ["string — specific, actionable question"]
    }
  ],
  "overallLifestyle": {
    "diet": ["string"],
    "exercise": ["string"],
    "sleep": ["string"]
  },
  "doctorDiscussionPoints": ["string — overall questions based on the full report"]
}

CRITICAL: urgentCare must be true ONLY if any parameter has flag
critical_low or critical_high. For all other flags, urgentCare is false.`;

export interface UserPromptParam {
  canonicalName: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  refSource: string;
  flag: string;
  criticalLow?: number | null;
  criticalHigh?: number | null;
}

export interface BuildUserPromptInput {
  ageRange: string;
  sex: string;
  knownConditions: string[];
  region: string; // "IN" | "GLOBAL"
  parameters: UserPromptParam[];
}

/** Build the dynamic per-report user prompt (safe fields only). */
export function buildUserPrompt(p: BuildUserPromptInput): string {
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
    return `${i + 1}. ${param.canonicalName}: ${param.value} ${param.unit} | Lab's reference range: ${range} (${param.refSource}) | flag: ${param.flag}${critStr}`;
  });

  // Region-specific dietary framing (only the relevant block is included).
  const dietary =
    p.region === "IN"
      ? `For Indian users: include India-specific dietary context where relevant (e.g. dal, sabzi, roti portions for fiber; ghee moderation for lipids).`
      : `For global users: use general/Mediterranean dietary context.`;

  const names = p.parameters.map((x) => x.canonicalName).join(", ") || "(none)";

  return `Person context (de-identified — no name, no date of birth):
- Age range: ${p.ageRange}
- Sex: ${p.sex}
- Known conditions: ${conditions}
- Region: ${p.region}

Measured parameters (${p.parameters.length}):
${lines.join("\n") || "(none)"}

${dietary}
Region: ${p.region}

Respond ONLY with the JSON object described in your instructions. Use exactly
these canonicalName values and no others: ${names}.`;
}
