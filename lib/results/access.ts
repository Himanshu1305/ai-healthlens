/**
 * lib/results/access.ts — what to render for /results/[id] (pure, testable).
 *
 * BUG 3: right after an upload the client redirects to /results/[id]?processing
 * =true. The report row exists (the POST inserts it before responding) and its
 * status is `queued`, so it SHOULD show the processing screen. The old page,
 * however, enforced ownership BEFORE checking status — and the session cookie
 * can still be propagating a beat after sign-in/upload, so `getUser()` returned
 * null, the ownership check threw "forbidden", and the error boundary showed
 * "We couldn't load this report" on a flow that actually succeeded.
 *
 * The rule this encodes:
 *   - A still-processing report shows the PROCESSING screen. That screen reveals
 *     no private data (just a status animation), so it must NOT depend on the
 *     ownership read having resolved.
 *   - Only TERMINAL content (real results, or the failure detail) is
 *     ownership-gated.
 *   - A genuinely missing report 404s — unless we were just redirected from our
 *     own upload (`processingHint`), where the row may lag the redirect by a
 *     beat; then we show processing and let the poller catch up.
 *   - A genuine failure (`status='failed'`) still surfaces the failure state,
 *     and a non-owner still gets `forbidden`. The fix does not mask real errors.
 */

export type ResultsView =
  | "not_found"
  | "processing"
  | "forbidden"
  | "failed"
  | "results";

export interface ResultsAccessInput {
  /** The report row was found (read via the service role, so RLS is not a factor). */
  reportExists: boolean;
  /** The report status, or null when the row was not found. */
  status: string | null;
  /** The report has an owner (owner_id is set) — an anonymous report does not. */
  isOwnedReport: boolean;
  /** The current session user is the report's owner. */
  isOwner: boolean;
  /** `?processing=true` — present only on our own post-upload redirect. */
  processingHint: boolean;
}

export function decideResultsView(input: ResultsAccessInput): ResultsView {
  if (!input.reportExists) {
    // Missing row: 404, unless our own upload just redirected here (row may lag).
    return input.processingHint ? "processing" : "not_found";
  }

  const terminal = input.status === "complete" || input.status === "failed";

  // Still processing → show the processing screen without requiring the
  // ownership read to have resolved (the fix for the false "couldn't load").
  if (!terminal) return "processing";

  // Terminal content is ownership-gated.
  if (input.isOwnedReport && !input.isOwner) return "forbidden";

  return input.status === "failed" ? "failed" : "results";
}
