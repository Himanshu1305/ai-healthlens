/**
 * lib/upload/upload-error.ts — map an upload API response to the calm error the
 * upload page should show. Pure + testable (the client is a thin consumer).
 *
 * The two server-side blocks are DISTINCT and must never be conflated:
 *   - 402 report_limit_reached  → the free-tier 2-reports-EVER plan limit ("limit")
 *   - 429 rate_limited          → the per-user/per-IP upload rate limit ("rate")
 * Everything else is a generic transient failure ("upload").
 *
 * The rate-limit message is calm and actionable — most people who hit it are not
 * attackers, they are retrying a failed upload — so it never blames, never says
 * "abuse"/"blocked"/"banned"/"violation", and only asks the person to wait a
 * moment. It locks the submit action, not the page.
 *
 * NOTE (ratelimit session): wiring this into components/UploadForm.tsx is
 * intentionally deferred — that file is frozen this session (the founder is
 * manually testing the camera upload path). The message, the mapper, and their
 * tests are in place so the wiring is a one-line `err === 'rate'` branch when the
 * freeze lifts.
 */

/** The upload-form error kinds, incl. the new rate-limit kind. */
export type UploadErrorKind = "type" | "size" | "heic" | "upload" | "limit" | "rate";

/**
 * The error kind for an HTTP status from POST /api/reports:
 *   402 → "limit" (plan), 429 → "rate" (rate limit), any other non-2xx → "upload".
 */
export function uploadErrorKindForStatus(status: number): UploadErrorKind {
  if (status === 402) return "limit";
  if (status === 429) return "rate";
  return "upload";
}

/** A locale key + optional interpolation params for the rendered message. */
export interface UploadMessage {
  key: string;
  params?: Record<string, string | number>;
}

/**
 * The message to show for the rate-limit block. When the server told us how long
 * to wait, show the specific wait; otherwise the calm generic wait. Both are calm
 * and never punitive.
 */
export function rateLimitMessage(retryAfterSeconds?: number | null): UploadMessage {
  if (typeof retryAfterSeconds === "number" && Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
    return { key: "upload.errorRateWait", params: { seconds: Math.ceil(retryAfterSeconds) } };
  }
  return { key: "upload.errorRate" };
}
