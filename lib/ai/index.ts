/**
 * lib/ai/index.ts — analysis orchestrator (Day 4: real Gemini call).
 *
 * Flow: build the PII-safe context via the frozen allowlist constructor → route
 * a model by extraction confidence → call it with the static system prompt +
 * dynamic user prompt → validate the untrusted JSON (schema, no invented
 * parameters, no diagnosis/dosage language, urgentCare matches the deterministic
 * critical decision) → one corrective retry → else fail. The deterministic
 * flag/range/urgent decision ALWAYS wins; the model only supplies prose.
 */
import type { AnalysisOutput, ParameterMatch } from "@/lib/types";
import { buildSanitizedContext, type SanitizeInput } from "@/lib/pipeline/pii-strip";
import { parseNumeric } from "@/lib/pipeline/extract";
import { routeModel, type ModelTier } from "@/lib/ai/router";
import { callGeminiWithSystem, type GeminiKeyUsed } from "@/lib/ai/providers/gemini";
import { callOpenAI } from "@/lib/ai/providers/openai";
import {
  validateAnalysisV3,
  type ValidationResult,
} from "@/lib/ai/validate";
import {
  ANALYSIS_SYSTEM_PROMPT,
  ANALYSIS_PROMPT_VERSION,
  ANALYSIS_SYSTEM_PROMPT_SLIM,
  ANALYSIS_PROMPT_VERSION_SLIM,
  buildUserPrompt,
  type UserPromptParamV2,
} from "@/prompts/analysis-v3";
import { directionFor } from "@/content/parameters/directions";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";
import { buildReportSummary, type SynthParam } from "@/lib/results/synthesis";

export interface AnalysisMeta {
  model_used: string;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number;
  /** Which Gemini key served the analysis call — 'fallback' means failover fired. */
  gemini_key_used: GeminiKeyUsed;
  /** 31 Dec 2026 — the concrete model that served the call, when reported. */
  model_version?: string;
}

export const MOCK_META: AnalysisMeta = {
  model_used: "mock",
  tokens_in: 0,
  tokens_out: 0,
  cost_usd: 0,
  gemini_key_used: "primary",
};

export interface AnalysisResult {
  output: AnalysisOutput;
  meta: AnalysisMeta;
  promptVersion: string;
}

export class AnalysisFailedError extends Error {
  constructor(public reason: string) {
    super(`analysis_failed:${reason}`);
    this.name = "AnalysisFailedError";
  }
}

/** One model invocation: returns text + token usage + (for Gemini) which key
 *  served it. `keyUsed` is optional so non-Gemini providers/mocks can omit it. */
export type CallModel = (
  system: string,
  user: string,
  tier: ModelTier,
) => Promise<{
  text: string;
  tokensIn: number;
  tokensOut: number;
  keyUsed?: GeminiKeyUsed;
  modelVersion?: string;
}>;

/** Rough cost estimate (INR) per the Day-4 pricing note. */
/**
 * US$ per 1M tokens, [input, output]. Deliberately the STANDARD list price of
 * the `*-latest` aliases (Gemini Flash: $1.50 in / $7.50 out from 1 Jan 2027;
 * the intro price until then is half), so the stored figure never understates
 * spend. Earlier versions multiplied all tokens by 0.15 per 1K, which stored
 * roughly 40x the real cost in reports.cost_usd.
 */
export const PRICE_PER_MILLION_USD: Record<ModelTier, readonly [number, number]> = {
  "gemini-flash": [1.5, 7.5],
  "gemini-pro": [4, 20],
  "openai-mini": [0.4, 1.6],
};

/** Estimated cost of one model call in US dollars. */
export function estimateCost(tier: ModelTier, tokensIn: number, tokensOut: number): number {
  const [pin, pout] = PRICE_PER_MILLION_USD[tier] ?? PRICE_PER_MILLION_USD["gemini-pro"];
  return (tokensIn * pin + tokensOut * pout) / 1_000_000;
}

const defaultCallModel: CallModel = async (system, user, tier) => {
  if (tier === "gemini-flash" || tier === "gemini-pro") {
    const model = tier === "gemini-flash" ? "flash" : "pro";
    return callGeminiWithSystem(system, user, model);
  }
  // OpenAI fallback carries no usage metadata from our lightweight client, and no
  // Gemini key concept — it is recorded as 'primary' (no failover applies).
  const text = await callOpenAI(`${system}\n\n${user}`);
  return { text, tokensIn: 0, tokensOut: 0, keyUsed: "primary" as const };
};

export interface AnalyzeOptions {
  callModel?: CallModel;
  referenceYear?: number;
  /** 31 Dec 2026 — write only the fields the page shows (flag slim_analysis). */
  slim?: boolean;
  /** 31 Dec 2026 — low thinking on the explanation call (benchmark test only). */
  thinking?: "low";
}

/**
 * Analyze a canonicalized report. `region` steers dietary framing ("IN" |
 * "GLOBAL"). The trusted flags/ranges come from `matches`; the model supplies
 * only explanatory text.
 */
export async function analyzeReport(
  matches: ParameterMatch[],
  ctx: SanitizeInput,
  avgConfidence: number,
  region: string,
  opts: AnalyzeOptions = {},
): Promise<AnalysisResult> {
  const callModel: CallModel =
    opts.callModel ??
    (opts.thinking
      ? async (system, user, tier) =>
          tier === "gemini-flash" || tier === "gemini-pro"
            ? callGeminiWithSystem(system, user, tier === "gemini-flash" ? "flash" : "pro", undefined, { thinking: opts.thinking })
            : defaultCallModel(system, user, tier)
      : defaultCallModel);

  // 1. PII-safe allowlist gate (FROZEN). Only allowlisted canonical names with
  //    numeric values + sanitized units survive — this is the AI boundary.
  const sanitized = buildSanitizedContext(matches, {
    ...ctx,
    referenceYear: opts.referenceYear ?? ctx.referenceYear,
  });
  const allowedNames = new Set(sanitized.parameters.map((p) => p.name));

  // Build the prompt params from the TRUSTED matches, gated by the allowlist.
  const flagByName: Record<string, string> = {};
  const directionByName: Record<string, string> = {};
  const promptParams: UserPromptParamV2[] = [];
  const engineParams: EngineParam[] = [];
  for (const m of matches) {
    if (!m.canonicalName || !allowedNames.has(m.canonicalName)) continue;
    const value = m.canonicalValue ?? parseNumeric(m.rawValue);
    if (value === null) continue;
    const direction = directionFor(m.canonicalName);
    flagByName[m.canonicalName] = m.flag;
    directionByName[m.canonicalName] = direction;
    const unit = m.canonicalUnit || m.unit || "";
    promptParams.push({
      canonicalName: m.canonicalName,
      value,
      unit,
      refLow: m.refLow,
      refHigh: m.refHigh,
      refSource: m.refSource,
      flag: m.flag,
      direction,
      criticalLow: m.criticalLow,
      criticalHigh: m.criticalHigh,
    });
    engineParams.push({
      canonical: m.canonicalName,
      value,
      unit,
      flag: m.flag,
      refLow: m.refLow,
      refHigh: m.refHigh,
    });
  }

  // urgentCare is deterministic from ALL trusted matches (safety never hidden).
  const expectUrgent = matches.some(
    (m) => m.flag === "critical_low" || m.flag === "critical_high",
  );
  const expectedNames = promptParams.map((p) => p.canonicalName);

  // Phase 5: deterministic questions (numbers from data). The model may only
  // rephrase these — it must not add numbers of its own.
  const providedQuestionGroups = generateReportQuestions(engineParams);
  const providedQuestions = providedQuestionGroups.flatMap((g) => g.questions);

  // Synthesis session: the deterministic report summary (Part A/B/C). The model
  // may only REPHRASE Part A ("what stands out") into `reportSummary`; it may not
  // change which parameters are named, add a number, or infer a condition.
  const synthParams: SynthParam[] = engineParams.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    flag: p.flag,
    refLow: p.refLow,
    refHigh: p.refHigh,
  }));
  const reportSummary = buildReportSummary(synthParams);
  // Numbers permitted in reportSummary: those in the stand-out lines + every
  // parameter value/range. A rephrase may use only these (anti-hallucination).
  const allowedSummaryNumbers = [
    ...reportSummary.partA.flatMap((s) => s.match(/\d+(?:\.\d+)?/g) ?? []),
    ...promptParams.flatMap((p) =>
      [p.value, p.refLow, p.refHigh].filter((n): n is number => n !== null).map(String),
    ),
  ];

  const builtPrompt = buildUserPrompt({
    ageRange: sanitized.ageRange,
    sex: sanitized.sex,
    knownConditions: sanitized.knownConditions,
    region: region === "IN" ? "IN" : "GLOBAL",
    parameters: promptParams,
    providedQuestions: providedQuestionGroups,
    standOut: reportSummary.partA,
    readTogether: reportSummary.partB.map((b) => b.text),
    steady: reportSummary.partC,
  });
  // Slim output has no lifestyle lists, so the dietary-context line is dropped
  // (it would only invite diet advice into the value explanation).
  const userPrompt = opts.slim ? builtPrompt.replace(/^For (Indian|global) users:[^\n]*\n?/m, "") : builtPrompt;

  // 2. Route + call, escalating on model failure.
  const systemPrompt = opts.slim ? ANALYSIS_SYSTEM_PROMPT_SLIM : ANALYSIS_SYSTEM_PROMPT;
  const failed: ModelTier[] = [];
  let text = "";
  let tier: ModelTier = routeModel(avgConfidence, failed).model;
  let tokensIn = 0;
  let tokensOut = 0;
  // Which Gemini key served the request. Defaults to primary; a transport
  // failover inside the provider flips this to 'fallback'.
  let geminiKeyUsed: GeminiKeyUsed = "primary";
  let modelVersion: string | undefined;

  for (let modelAttempt = 0; modelAttempt < 3; modelAttempt++) {
    tier = routeModel(avgConfidence, failed).model;
    try {
      const r = await callModel(systemPrompt, userPrompt, tier);
      text = r.text;
      tokensIn = r.tokensIn;
      tokensOut = r.tokensOut;
      geminiKeyUsed = r.keyUsed ?? "primary";
      modelVersion = r.modelVersion;
      break;
    } catch (err) {
      console.warn(`[analyze] model ${tier} failed: ${(err as Error)?.message}`);
      failed.push(tier);
      if (failed.length >= 3) {
        throw new AnalysisFailedError("all_models_failed");
      }
    }
  }

  // 3. Validate; one corrective retry on the SAME model before failing.
  const v3Input = {
    expectedNames,
    expectUrgent,
    flagByName,
    directionByName,
    providedQuestions,
    allowedSummaryNumbers,
    slim: !!opts.slim,
  };
  let result: ValidationResult = validateAnalysisV3(text, v3Input);
  if (!result.ok) {
    const corrective =
      userPrompt +
      `\n\nYour previous response was rejected (${result.reason}). Respond again with ONLY valid JSON matching the schema, using exactly these canonicalName values: ${expectedNames.join(", ") || "(none)"}, and set urgentCare to ${expectUrgent}.`;
    try {
      const retry = await callModel(systemPrompt, corrective, tier);
      text = retry.text;
      tokensIn += retry.tokensIn;
      tokensOut += retry.tokensOut;
      geminiKeyUsed = retry.keyUsed ?? geminiKeyUsed;
      result = validateAnalysisV3(text, v3Input);
    } catch (err) {
      console.warn(`[analyze] retry model call failed: ${(err as Error)?.message}`);
    }
  }

  if (!result.ok) {
    throw new AnalysisFailedError(result.reason);
  }

  return {
    output: result.output,
    meta: {
      model_used: tier,
      tokens_in: tokensIn,
      tokens_out: tokensOut,
      cost_usd: estimateCost(tier, tokensIn, tokensOut),
      gemini_key_used: geminiKeyUsed,
      ...(modelVersion ? { model_version: modelVersion } : {}),
    },
    promptVersion: opts.slim ? ANALYSIS_PROMPT_VERSION_SLIM : ANALYSIS_PROMPT_VERSION,
  };
}
