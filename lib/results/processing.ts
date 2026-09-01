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
// Hard client-side stop: after 5 minutes we stop polling entirely and show the
// "check back later" state, so a genuinely failed/stuck report never polls
// forever. (The Edge Function typically completes in well under 90s.)
export const HARD_STOP_MS = 300000;

/** 0..3 — advances one stage every STAGE_MS, then holds (progress-bar shimmer). */
export function computeStageIndex(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) return 0;
  return Math.min(STAGE_COUNT - 1, Math.floor(elapsedMs / STAGE_MS));
}

export type PollDecision =
  | "complete"
  | "failed"
  | "review"
  | "stopped"
  | "timeout"
  | "polling";

/** Decide what the processing screen should do given the real status + elapsed. */
export function decidePoll(status: string, elapsedMs: number): PollDecision {
  if (status === "complete") return "complete";
  if (status === "failed") return "failed";
  // MULTIPAGE Part B — extraction finished; the report is paused for the user's
  // review. Navigate to the results route, which renders the review step.
  if (status === "review") return "review";
  // Hard stop first (it implies we are already past the 90s "slow" threshold):
  // stop polling and show the check-back-later state.
  if (elapsedMs >= HARD_STOP_MS) return "stopped";
  if (elapsedMs >= TIMEOUT_MS) return "timeout";
  return "polling";
}

/**
 * The URL the processing screen navigates to once the report is complete/review.
 *
 * REGRESSIONS finding A: the poller used to navigate to `/results/${id}` WITHOUT
 * the `?processing=true` hint. decideResultsView's escape for the ownership race
 * (an owned report whose session read hasn't resolved yet shows PROCESSING, not a
 * false `forbidden`) is keyed on that hint — so dropping it re-introduced the
 * "We couldn't load this report" error at the exact moment completion navigates.
 * We PRESERVE the hint iff it was present (i.e. this is the user's own post-upload
 * flow); a genuine cross-user visit has no hint and still resolves to `forbidden`.
 */
export function resultsHref(reportId: string, processingHint: boolean): string {
  return processingHint
    ? `/results/${reportId}?processing=true`
    : `/results/${reportId}`;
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
):
  | "failedOcr"
  | "failedExtraction"
  | "failedAnalysis"
  | "failedDocumentType"
  | "failedBody" {
  switch (failureStage) {
    case "ocr":
      return "failedOcr";
    case "extraction":
      return "failedExtraction";
    case "analysis":
      return "failedAnalysis";
    // The document gate (MULTIPAGE Part A): the upload isn't a lab report. A calm,
    // honest, document-specific message — never the "low-quality photo" wording.
    case "document_type":
      return "failedDocumentType";
    default:
      return "failedBody";
  }
}

/**
 * The title key for a failed report. A document-type rejection gets its own calm
 * title ("This doesn't look like a lab report."); every other failure keeps the
 * generic "we had trouble" title.
 */
export function failureTitleKey(
  failureStage: string | null | undefined,
): "failedDocumentTypeTitle" | "failedTitle" {
  return failureStage === "document_type" ? "failedDocumentTypeTitle" : "failedTitle";
}
