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
import type { AnalysisOutput } from "@/lib/types";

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

// Medication / dosage recommendations.
const DOSAGE = /\b\d+(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)\b/i;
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
