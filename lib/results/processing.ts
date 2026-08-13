/**
 * lib/results/processing.ts — narrated-wait logic (pure, testable).
 * The stage COPY lives in i18n (processing.stage1..4); this only computes the
 * stage index and the polling decision.
 */
export const STAGE_COUNT = 4;
export const STAGE_MS = 4000;
export const MOCK_AFTER_MS = 15000;
export const TIMEOUT_MS = 90000;
export const POLL_INTERVAL_MS = 3000;

/** 0..3 — advances one stage every STAGE_MS, then holds on the last stage. */
export function computeStageIndex(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
  return Math.min(STAGE_COUNT - 1, Math.floor(elapsedMs / STAGE_MS));
}

export type PollDecision = "complete" | "failed" | "timeout" | "mock" | "polling";

/**
 * Decide what the processing screen should do on a poll tick.
 * TODO: remove the "mock" branch once the real pipeline drives status.
 */
export function decidePoll(
  status: string,
  elapsedMs: number,
  mockFired: boolean,
): PollDecision {
  if (status === "complete") return "complete";
  if (status === "failed") return "failed";
  if (elapsedMs >= TIMEOUT_MS) return "timeout";
  if (
    !mockFired &&
    elapsedMs >= MOCK_AFTER_MS &&
    (status === "queued" || status === "ocr")
  ) {
    return "mock";
  }
  return "polling";
}
