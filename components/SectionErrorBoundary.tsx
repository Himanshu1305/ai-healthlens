"use client";

import { Component, type ReactNode } from "react";

/**
 * SectionErrorBoundary — a per-section React error boundary for the results page.
 *
 * WHY THIS EXISTS. The results page renders AI-produced output. If ONE field or
 * ONE parameter's rendering throws (during render or client hydration), a page
 * without a boundary goes fully blank ("Application error: a client-side
 * exception has occurred") — which is exactly what happened to the founder's
 * report. Wrapping the summary and each parameter card in its own boundary means
 * a future bug in one place degrades THAT section to a calm message, while the
 * rest of the page — other parameters, the summary, the questions — keeps
 * rendering. The whole page must never go blank again because of one bad field.
 *
 * The fallback is calm (S1–S8), never technical, and never uses the critical-red
 * token — it is a muted, hairline-bordered note. `message` is already translated
 * by the server component (the boundary stays copy-agnostic).
 *
 * When healthy it renders `children` DIRECTLY — no wrapper element — so it adds
 * zero DOM and cannot affect layout/spacing.
 *
 * MONITORING (interim). On catch it logs a greppable `[results-render-error]`
 * line with the report id and section. Sentry is deferred (backlog), so this
 * console line is the interim signal. NOTE: a client/hydration error logs to the
 * BROWSER console; only an error that ALSO throws during SSR surfaces in
 * `wrangler tail`. This is stated plainly rather than implying full monitoring.
 */
export class SectionErrorBoundary extends Component<
  {
    children: ReactNode;
    /** Already-translated calm message shown when a child throws. */
    message: string;
    /** Which section this guards — diagnostic log only, never shown. */
    label: string;
    /** The report id — diagnostic log only, never shown. */
    reportId: string;
    testId?: string;
  },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error(
      `[results-render-error] report=${this.props.reportId} section=${this.props.label}: ${msg}`,
    );
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          data-testid={this.props.testId ?? "section-error"}
          className="rounded-lg border border-hairline bg-surface p-4 text-sm text-muted"
        >
          {this.props.message}
        </div>
      );
    }
    return this.props.children;
  }
}
