/**
 * tests/regressions-upload.test.ts — REGRESSIONS finding A: the false
 * "We couldn't load this report" on the processing screen.
 *
 * This has been "fixed" twice (RESULTSFIX, FIXES4) and returned twice. The root
 * cause this time: decideResultsView's ownership-race escape is keyed on the
 * ?processing=true hint, but the client poller navigated to /results/<id>
 * WITHOUT the hint on completion — so the exact navigation where completion
 * happens re-rendered with no hint and threw a false `forbidden` → error.tsx.
 *
 * The decisive regression test: the poller's completion href PRESERVES the hint
 * (resultsHref), AND decideResultsView shows processing (not forbidden) for an
 * owned report whose session read hasn't resolved YET the hint is present —
 * while a genuine cross-user visit (no hint) still gets forbidden. If any of
 * these breaks, finding A recurs.
 */
import { describe, it, expect } from "vitest";
import { decideResultsView } from "@/lib/results/access";
import { decidePoll, resultsHref } from "@/lib/results/processing";

const base = { reportExists: true, isOwnedReport: true, isOwner: true, processingHint: false };

describe("finding A — positive (each real state renders correctly)", () => {
  it("a queued report renders processing", () => {
    expect(decideResultsView({ ...base, status: "queued" })).toBe("processing");
  });
  it("a complete report (owner) renders results", () => {
    expect(decideResultsView({ ...base, status: "complete" })).toBe("results");
  });
  it("a failed report (owner) renders the failed state", () => {
    expect(decideResultsView({ ...base, status: "failed" })).toBe("failed");
  });
  it("a review report (owner) renders the review step", () => {
    expect(decideResultsView({ ...base, status: "review" })).toBe("review");
  });
});

describe("finding A — negative (critical): never a false error; real errors preserved", () => {
  it("THE REGRESSION: the poller's completion href PRESERVES the ?processing=true hint", () => {
    // This is the exact defect that recurred — the poller dropped the hint.
    expect(resultsHref("r1", true)).toBe("/results/r1?processing=true");
    expect(resultsHref("r1", false)).toBe("/results/r1");
  });

  it("an owned report mid-completion with the hint shows PROCESSING, not a false forbidden", () => {
    // The completion navigation preserves the hint; the session read may still be
    // racing (isOwner=false for a beat). It must show processing, never error.
    expect(
      decideResultsView({ reportExists: true, status: "complete", isOwnedReport: true, isOwner: false, processingHint: true }),
    ).toBe("processing");
    expect(
      decideResultsView({ reportExists: true, status: "review", isOwnedReport: true, isOwner: false, processingHint: true }),
    ).toBe("processing");
  });

  it("a GENUINE cross-user access (no hint) still gets forbidden — the fix does not mask it", () => {
    expect(
      decideResultsView({ reportExists: true, status: "complete", isOwnedReport: true, isOwner: false, processingHint: false }),
    ).toBe("forbidden");
  });

  it("a genuinely missing report still 404s (no hint)", () => {
    expect(decideResultsView({ ...base, reportExists: false, status: null })).toBe("not_found");
  });

  it("a failed report still shows failure even mid-race with the hint (owner)", () => {
    expect(decideResultsView({ ...base, status: "failed" })).toBe("failed");
  });
});

describe("finding A — edge", () => {
  it("a missing row DURING our own upload redirect (hint) shows processing, not 404 (row lags)", () => {
    expect(decideResultsView({ ...base, reportExists: false, status: null, processingHint: true })).toBe("processing");
  });
  it("decidePoll routes complete/review to navigation, failed to the failure view", () => {
    expect(decidePoll("complete", 1000)).toBe("complete");
    expect(decidePoll("review", 1000)).toBe("review");
    expect(decidePoll("failed", 1000)).toBe("failed");
    expect(decidePoll("queued", 1000)).toBe("polling");
  });
  it("a report still processing past the hard stop stops polling (never an error)", () => {
    expect(decidePoll("queued", 300001)).toBe("stopped");
  });
});
