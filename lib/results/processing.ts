/**
 * lib/results/processing.ts — narrated-wait logic (pure, testable).
 *
 * Day 4: stages are driven by the REAL report status (via Supabase Realtime with
 * a polling backstop) — the old time-based "mock completion" is gone. The stage
 * COPY lives in i18n (processing.prep / stage1..4); this only maps status → key
 * and decides the view.
 */
export const STAGE_COUNT = 4;
export const STAGE_MS = 4000;
export const TIMEOUT_MS = 90000;
export const POLL_INTERVAL_MS = 3000;

/** 0..3 — advances one stage every STAGE_MS, then holds (progress-bar shimmer). */
export function computeStageIndex(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
  return Math.min(STAGE_COUNT - 1, Math.floor(elapsedMs / STAGE_MS));
}

export type PollDecision = "complete" | "failed" | "timeout" | "polling";

/** Decide what the processing screen should do given the real status + elapsed. */
export function decidePoll(status: string, elapsedMs: number): PollDecision {
  if (status === "complete") return "complete";
  if (status === "failed") return "failed";
  if (elapsedMs >= TIMEOUT_MS) return "timeout";
  return "polling";
}

export type StageKey = "prep" | "stage1" | "stage2" | "stage3" | "stage4";

/** Map a real report status to the i18n stage-copy key. */
export function statusStageKey(status: string): StageKey {
  switch (status) {
    case "ocr":
      return "stage1"; // Reading your report…
    case "extracting":
      return "stage2"; // Finding your results…
    case "analyzing":
      return "stage3"; // Checking against your lab's reference ranges…
    case "queued":
    default:
      return "prep"; // Preparing your report…
  }
}

/** Map a failure_stage to the user-safe i18n message key (never internal errors). */
export function failureKey(
  failureStage: string | null | undefined,
): "failedOcr" | "failedExtraction" | "failedAnalysis" | "failedBody" {
  switch (failureStage) {
    case "ocr":
      return "failedOcr";
    case "extraction":
      return "failedExtraction";
    case "analysis":
      return "failedAnalysis";
    default:
      return "failedBody";
  }
}
