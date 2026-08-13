/**
 * lib/ai/router.ts — model routing (pure, deterministic).
 *
 * High-confidence extractions go to the cheap/fast model; low confidence (or a
 * failed model) escalates. OpenAI is the last resort. If all three have failed,
 * the caller marks the report 'failed'.
 */
export type ModelTier = "gemini-flash" | "gemini-pro" | "openai-mini";

export interface RouteDecision {
  model: ModelTier;
  reason: string;
}

const CONFIDENCE_THRESHOLD = 0.7;

export function routeModel(
  avgConfidence: number,
  failedModels: ModelTier[] = [],
): RouteDecision {
  const conf =
    Number.isFinite(avgConfidence) && avgConfidence >= 0 ? avgConfidence : 0;
  const failed = new Set(failedModels);

  if (!failed.has("gemini-flash") && conf >= CONFIDENCE_THRESHOLD) {
    return { model: "gemini-flash", reason: "high confidence" };
  }
  if (!failed.has("gemini-pro")) {
    return {
      model: "gemini-pro",
      reason: failed.has("gemini-flash")
        ? "gemini-flash failed"
        : "low confidence",
    };
  }
  if (!failed.has("openai-mini")) {
    return { model: "openai-mini", reason: "both Gemini models failed" };
  }
  throw new Error("all-models-exhausted");
}
