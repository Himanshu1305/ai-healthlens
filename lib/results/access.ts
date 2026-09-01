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
  // MULTIPAGE Part B — a photographed report paused for the user to confirm/correct
  // the extracted values before analysis. Ownership-gated like terminal content.
  | "review"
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

  // 'review' shows the user their extracted values — health data — so it is
  // ownership-gated exactly like the terminal content, not the anonymous
  // processing animation.
  const terminal =
    input.status === "complete" || input.status === "failed" || input.status === "review";

  // Still processing → show the processing screen without requiring the
  // ownership read to have resolved (the fix for the false "couldn't load").
  if (!terminal) return "processing";

  // Terminal content is ownership-gated. BUT finding H: a report can COMPLETE in
  // the beat between our own upload redirect and this render, while the session
  // cookie is still propagating — so a report we DO own reads as "not owner" and
  // the terminal branch used to throw a false forbidden ("We couldn't load this
  // report"), even though the report is fine (and shows on the dashboard). When
  // the processing hint is present (only OUR own redirect sets it), show the
  // processing screen instead: the poller replaces to /results/[id] WITHOUT the
  // hint once the session resolves, and then renders results (or the real failure
  // state). It never leaks data — the processing screen shows only an animation,
  // and a genuine cross-user access (no hint) still gets forbidden.
  if (input.isOwnedReport && !input.isOwner) {
    return input.processingHint ? "processing" : "forbidden";
  }

  if (input.status === "failed") return "failed";
  if (input.status === "review") return "review";
  return "results";
}
