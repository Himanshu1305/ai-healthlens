/**
 * lib/ai/validate.ts — validate + sanitize the model's analysis JSON.
 *
 * The AI's output is UNTRUSTED. Before anything is stored or shown we require:
 *  - well-formed JSON matching the analysis schema
 *  - parameter names drawn ONLY from the input set (no invented parameters)
 *  - no diagnosis / medication-dose / alarmist language (banned-pattern scan)
 *  - urgentCare exactly equal to the deterministic critical-flag decision
 * The deterministic flag/range/urgent decision ALWAYS wins — the model only
 * supplies explanatory prose.
 */
import type { AnalysisOutput, QuestionGroup, QuestionGroupKey } from "@/lib/types";
import { QUESTION_GROUP_ORDER } from "@/lib/types";
import {
  longSentences,
  inPlainWordsViolations,
  questionViolations,
} from "@/lib/content/plain-language";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

// Diagnosis assertions: "you have <disease>", "you are suffering from", etc.
const DISEASE =
  "(diabetes|prediabetes|hypertension|cancer|tumou?r|anaemia|anemia|thyroid disorder|hypothyroidism|hyperthyroidism|kidney disease|liver disease|heart disease|cardiovascular disease|stroke|infection|deficiency disease)";
const DIAGNOSIS_PATTERNS: RegExp[] = [
  new RegExp(`\\byou (?:have|'ve got|are having)\\b[^.!?]{0,40}\\b${DISEASE}\\b`, "i"),
  /\byou are suffering from\b/i,
  /\bthis (?:indicates|means|confirms) (?:that )?you have\b/i,
  /\byou (?:are|were|have been) diagnosed\b/i,
  /\byou (?:are|'re) (?:diabetic|hypertensive|an?emic)\b/i,
];

// Medication / dosage recommendations. A dose ("500 mg", "5000 IU") — but NOT a
// lab concentration unit like "190 mg/dL" or "18 ng/mL" (a unit followed by "/",
// i.e. per-volume). The negative lookahead distinguishes a dose from a lab value.
const DOSAGE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)(?![/a-zA-Z])/i;
const DRUGS =
  /\b(metformin|atorvastatin|rosuvastatin|simvastatin|insulin|levothyroxine|thyroxine|amlodipine|losartan|aspirin|ibuprofen|paracetamol|acetaminophen|omeprazole|prednisone)\b/i;

export type BannedCategory = "diagnosis" | "dosage" | "medication";

/** Scan text for banned medical-safety patterns; returns the first hit or null. */
export function scanBannedPatterns(text: string): BannedCategory | null {
  const t = text ?? "";
  if (DIAGNOSIS_PATTERNS.some((re) => re.test(t))) return "diagnosis";
  if (DOSAGE.test(t)) return "dosage";
  if (DRUGS.test(t)) return "medication";
  return null;
}

export interface RawGeminiParam {
  canonicalName?: unknown;
  whatItMeasures?: unknown;
  whatYourValueMeans?: unknown;
  lifestyle?: {
    diet?: unknown;
    exercise?: unknown;
    sleep?: unknown;
    other?: unknown;
  };
  questionsForDoctor?: unknown;
}

export interface RawGeminiResponse {
  summary?: unknown;
  urgentCare?: unknown;
  parameters?: unknown;
  overallLifestyle?: { diet?: unknown; exercise?: unknown; sleep?: unknown };
  doctorDiscussionPoints?: unknown;
  // Day 7 (v2)
  questionGroups?: unknown;
}

export type ValidationResult =
  | { ok: true; output: AnalysisOutput }
  | { ok: false; reason: string };

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
}

/** Strip ```json fences the model sometimes adds, then JSON.parse. */
export function parseModelJson(text: string): RawGeminiResponse | null {
  if (typeof text !== "string") return null;
  let s = text.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) s = fence[1].trim();
  // Fall back to the first {...} block if there is leading/trailing prose.
  if (!s.startsWith("{")) {
    const brace = s.indexOf("{");
    const end = s.lastIndexOf("}");
    if (brace >= 0 && end > brace) s = s.slice(brace, end + 1);
  }
  try {
    return JSON.parse(s) as RawGeminiResponse;
  } catch {
    return null;
  }
}

/**
 * Validate a parsed model response against the input parameter set and the
 * deterministic urgent decision, returning a mapped, frozen-schema
 * AnalysisOutput on success.
 *
 * @param parsed          parsed model JSON (or raw text — will be parsed)
 * @param expectedNames   canonical names sent to the model (the only allowed set)
 * @param expectUrgent    deterministic: does ANY parameter carry a critical flag?
 * @param flagByName      trusted deterministic flag per canonical name
 */
export function validateAnalysis(
  parsed: RawGeminiResponse | string | null,
  expectedNames: string[],
  expectUrgent: boolean,
  flagByName: Record<string, string> = {},
): ValidationResult {
  const obj =
    typeof parsed === "string" ? parseModelJson(parsed) : parsed;
  if (!obj || typeof obj !== "object") return { ok: false, reason: "invalid_json" };

  if (typeof obj.summary !== "string" || !obj.summary.trim())
    return { ok: false, reason: "missing_summary" };
  if (typeof obj.urgentCare !== "boolean")
    return { ok: false, reason: "missing_urgentCare" };
  if (!Array.isArray(obj.parameters))
    return { ok: false, reason: "missing_parameters" };

  const allowed = new Set(expectedNames);
  const outParams: AnalysisOutput["parameters"] = [];
  const scanBuckets: string[] = [obj.summary];

  for (const rawP of obj.parameters as RawGeminiParam[]) {
    const name = typeof rawP?.canonicalName === "string" ? rawP.canonicalName : "";
    if (!name) return { ok: false, reason: "parameter_missing_name" };
    if (!allowed.has(name)) return { ok: false, reason: `invented_parameter:${name}` };

    const whatItMeasures =
      typeof rawP.whatItMeasures === "string" ? rawP.whatItMeasures : "";
    const whatYourValueMeans =
      typeof rawP.whatYourValueMeans === "string" ? rawP.whatYourValueMeans : "";
    const questionsForDoctor = strArr(rawP.questionsForDoctor);
    const lifestyle = {
      diet: strArr(rawP.lifestyle?.diet),
      exercise: strArr(rawP.lifestyle?.exercise),
      other: strArr(rawP.lifestyle?.other),
      sleep: strArr(rawP.lifestyle?.sleep),
    };

    scanBuckets.push(whatItMeasures, whatYourValueMeans, ...questionsForDoctor);

    outParams.push({
      canonicalName: name,
      // The trusted deterministic flag context — never taken from the model.
      flagContext: flagByName[name] ?? "",
      explanation: whatYourValueMeans || whatItMeasures,
      whatItMeasures,
      whatYourValueMeans,
      lifestyle,
      questionsForDoctor,
    });
  }

  const overallLifestyle = {
    diet: strArr(obj.overallLifestyle?.diet),
    exercise: strArr(obj.overallLifestyle?.exercise),
    yoga: [] as string[],
    sleep: strArr(obj.overallLifestyle?.sleep),
  };
  const doctorDiscussionPoints = strArr(obj.doctorDiscussionPoints);
  scanBuckets.push(...doctorDiscussionPoints, ...overallLifestyle.diet, ...overallLifestyle.exercise, ...overallLifestyle.sleep);

  const banned = scanBannedPatterns(scanBuckets.join("\n"));
  if (banned) return { ok: false, reason: `banned_${banned}` };

  // urgentCare must match the deterministic decision exactly.
  if (obj.urgentCare !== expectUrgent)
    return { ok: false, reason: "urgent_mismatch" };

  return {
    ok: true,
    output: {
      summary: obj.summary,
      // Force the deterministic value (defense-in-depth even though it matched).
      urgentCare: expectUrgent,
      parameters: outParams,
      overallLifestyle,
      doctorDiscussionPoints,
      language: "en",
    },
  };
}

// --- Day 7 (analysis-v2) validation. ----------------------------------------
function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Digit tokens in a text, after stripping parameter names (which embed digits
 *  like B12 / T4 / HbA1c). Used to enforce "no invented numbers" in questions. */
function numbersIn(text: string, names: string[]): string[] {
  let s = text;
  for (const n of names) if (n) s = s.replace(new RegExp(escapeRe(n), "gi"), " ");
  return s.match(/\d+(?:\.\d+)?/g) ?? [];
}

export interface ValidateV2Input {
  expectedNames: string[];
  expectUrgent: boolean;
  flagByName: Record<string, string>;
  directionByName: Record<string, string>;
  /** The deterministic Phase-5 questions the model may only rephrase. */
  providedQuestions: string[];
  /** 31 Dec 2026 — slim output (no inPlainWords): an absent line is allowed, a
   *  present one is still held to every rule. */
  slim?: boolean;
}

/**
 * Validate analysis-v2 output. Adds, over v1: a required per-parameter
 * inPlainWords (plain-word constraints), a direction that must echo the input
 * (never contradicting the flag), the 25-word sentence rule enforced on model
 * prose (reject → the caller retries once), grouped questions with no banned
 * content and NO invented numbers (rephrase-only).
 */
export function validateAnalysisV2(
  parsed: RawGeminiResponse | string | null,
  input: ValidateV2Input,
): ValidationResult {
  const { expectedNames, expectUrgent, flagByName, directionByName, providedQuestions } = input;
  const obj = typeof parsed === "string" ? parseModelJson(parsed) : parsed;
  if (!obj || typeof obj !== "object") return { ok: false, reason: "invalid_json" };

  if (typeof obj.summary !== "string" || !obj.summary.trim())
    return { ok: false, reason: "missing_summary" };
  if (typeof obj.urgentCare !== "boolean")
    return { ok: false, reason: "missing_urgentCare" };
  if (!Array.isArray(obj.parameters))
    return { ok: false, reason: "missing_parameters" };

  const allowed = new Set(expectedNames);
  const outParams: AnalysisOutput["parameters"] = [];
  const scanBuckets: string[] = [obj.summary];
  const prose: string[] = [obj.summary];

  for (const rawP of obj.parameters as (RawGeminiParam & {
    inPlainWords?: unknown;
    direction?: unknown;
  })[]) {
    const name = typeof rawP?.canonicalName === "string" ? rawP.canonicalName : "";
    if (!name) return { ok: false, reason: "parameter_missing_name" };
    if (!allowed.has(name)) return { ok: false, reason: `invented_parameter:${name}` };

    const inPlainWords = typeof rawP.inPlainWords === "string" ? rawP.inPlainWords : "";
    if (!(input.slim && !inPlainWords.trim()) && inPlainWordsViolations(inPlainWords).length)
      return { ok: false, reason: `plain_words_invalid:${name}` };

    const direction = typeof rawP.direction === "string" ? rawP.direction : "";
    const expectedDir = directionByName[name];
    if (expectedDir && direction !== expectedDir)
      return { ok: false, reason: `direction_mismatch:${name}` };

    const whatItMeasures =
      typeof rawP.whatItMeasures === "string" ? rawP.whatItMeasures : "";
    const whatYourValueMeans =
      typeof rawP.whatYourValueMeans === "string" ? rawP.whatYourValueMeans : "";
    const lifestyle = {
      diet: strArr(rawP.lifestyle?.diet),
      exercise: strArr(rawP.lifestyle?.exercise),
      other: strArr(rawP.lifestyle?.other),
      sleep: strArr(rawP.lifestyle?.sleep),
    };

    prose.push(inPlainWords, whatItMeasures, whatYourValueMeans);
    scanBuckets.push(inPlainWords, whatItMeasures, whatYourValueMeans);

    outParams.push({
      canonicalName: name,
      flagContext: flagByName[name] ?? "",
      explanation: whatYourValueMeans || whatItMeasures,
      whatItMeasures,
      whatYourValueMeans,
      inPlainWords,
      direction: (direction || expectedDir || "balance") as AnalysisOutput["parameters"][number]["direction"],
      lifestyle,
    });
  }

  // Sentence-length rule on model prose (reject → caller retries once).
  for (const p of prose)
    if (longSentences(p).length) return { ok: false, reason: "sentence_too_long" };

  // Grouped questions: present, valid keys, no banned content, no invented numbers.
  if (!Array.isArray(obj.questionGroups) || obj.questionGroups.length === 0)
    return { ok: false, reason: "missing_questionGroups" };
  const providedNums = new Set(
    providedQuestions.flatMap((q) => numbersIn(q, expectedNames)),
  );
  const outGroups: QuestionGroup[] = [];
  for (const g of obj.questionGroups as { group?: unknown; questions?: unknown }[]) {
    const key = typeof g.group === "string" ? g.group : "";
    if (!QUESTION_GROUP_ORDER.includes(key as QuestionGroupKey))
      return { ok: false, reason: `invalid_question_group:${key}` };
    const questions = strArr(g.questions);
    if (questions.length === 0) return { ok: false, reason: "empty_question_group" };
    for (const q of questions) {
      if (questionViolations(q).length) return { ok: false, reason: "banned_question" };
      for (const num of numbersIn(q, expectedNames))
        if (!providedNums.has(num)) return { ok: false, reason: "invented_number" };
      scanBuckets.push(q);
    }
    outGroups.push({ group: key as QuestionGroupKey, questions });
  }

  const overallLifestyle = {
    diet: strArr(obj.overallLifestyle?.diet),
    exercise: strArr(obj.overallLifestyle?.exercise),
    yoga: [] as string[],
    sleep: strArr(obj.overallLifestyle?.sleep),
  };
  scanBuckets.push(...overallLifestyle.diet, ...overallLifestyle.exercise, ...overallLifestyle.sleep);

  const banned = scanBannedPatterns(scanBuckets.join("\n"));
  if (banned) return { ok: false, reason: `banned_${banned}` };

  if (obj.urgentCare !== expectUrgent) return { ok: false, reason: "urgent_mismatch" };

  return {
    ok: true,
    output: {
      summary: obj.summary,
      urgentCare: expectUrgent,
      parameters: outParams,
      overallLifestyle,
      doctorDiscussionPoints: outGroups.flatMap((g) => g.questions),
      questionGroups: outGroups,
      language: "en",
    },
  };
}

// --- Synthesis session (analysis-v3) validation. ----------------------------
export interface ValidateV3Input extends ValidateV2Input {
  /**
   * Every number permitted to appear in reportSummary — the digits from the
   * deterministic "what stands out" lines plus the parameter values/ranges.
   * reportSummary is a REPHRASE, so any other number is invented.
   */
  allowedSummaryNumbers: string[];
}

/**
 * Validate analysis-v3 output. Adds, over v2:
 *  - a required, non-empty `reportSummary` (the warm rephrased opening);
 *  - the T2 line enforced across ALL prose (summary + per-parameter +
 *    questions + reportSummary): no condition named as an inference from values;
 *  - the T3 line: no prediction about the reader;
 *  - reportSummary held to the 25-word sentence rule and to "no invented number"
 *    (a rephrase may only use numbers already in the stand-out lines / inputs).
 * Reuses validateAnalysisV2 for the whole v2 contract (no drift).
 */
export function validateAnalysisV3(
  parsed: RawGeminiResponse | string | null,
  input: ValidateV3Input,
): ValidationResult {
  const obj = typeof parsed === "string" ? parseModelJson(parsed) : parsed;
  const base = validateAnalysisV2(obj, input);
  if (!base.ok) return base;

  const rsRaw =
    obj && typeof obj === "object"
      ? (obj as RawGeminiResponse & { reportSummary?: unknown }).reportSummary
      : undefined;
  const reportSummary = typeof rsRaw === "string" ? rsRaw : "";
  if (!reportSummary.trim()) return { ok: false, reason: "missing_reportSummary" };

  // T2/T3 across ALL model prose, including reportSummary.
  const prose: string[] = [base.output.summary, reportSummary];
  for (const p of base.output.parameters)
    prose.push(p.inPlainWords ?? "", p.whatItMeasures ?? "", p.whatYourValueMeans ?? "");
  for (const g of base.output.questionGroups ?? []) prose.push(...g.questions);
  for (const t of prose) {
    if (diagnosticInferenceViolations(t).length) return { ok: false, reason: "banned_synthesis" };
    if (predictionViolations(t).length) return { ok: false, reason: "banned_prediction" };
  }

  // reportSummary is a rephrase: 25-word sentences + no invented number.
  if (longSentences(reportSummary).length) return { ok: false, reason: "sentence_too_long" };
  const allowed = new Set(input.allowedSummaryNumbers);
  for (const num of numbersIn(reportSummary, input.expectedNames))
    if (!allowed.has(num)) return { ok: false, reason: "invented_number" };

  return { ok: true, output: { ...base.output, reportSummary } };
}
