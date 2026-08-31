/**
 * FIXES4 Phase 6 — the post-upload error (H) and the back-link (I).
 *
 * H: a report that COMPLETES in the beat between our own upload redirect and the
 * results render, while the session cookie is still propagating, read as "not
 * owner" and threw a false "We couldn't load this report" — even though it shows
 * on the dashboard. The fix shows the processing screen (no data) when the hint
 * is present, and the poller renders results once the session resolves. Real
 * errors are preserved: a missing report 404s, a failed one shows failure, a
 * genuine cross-user access is forbidden.
 * I: the report page has a back-link to the list that preserves the person.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { decideResultsView } from "@/lib/results/access";

const results = readFileSync(
  fileURLToPath(new URL("../app/(app)/results/[id]/page.tsx", import.meta.url)),
  "utf8",
);

const base = { reportExists: true, isOwnedReport: true, isOwner: true, processingHint: false };

describe("FIXES4 P6 positive (H): processing state, never a false error", () => {
  it("a queued report renders the processing screen", () => {
    expect(decideResultsView({ ...base, status: "queued", isOwner: false, processingHint: true })).toBe("processing");
  });

  it("a complete owned report renders results", () => {
    expect(decideResultsView({ ...base, status: "complete" })).toBe("results");
  });

  it("a report that COMPLETED during our own upload redirect (session racing) shows processing, not a false error", () => {
    // THIS is finding H: terminal + !isOwner (cookie still propagating) + our hint.
    expect(
      decideResultsView({ reportExists: true, status: "complete", isOwnedReport: true, isOwner: false, processingHint: true }),
    ).toBe("processing");
  });
});

describe("FIXES4 P6 negative (critical): real errors are not masked", () => {
  it("a genuinely missing report is 404 (no hint)", () => {
    expect(decideResultsView({ reportExists: false, status: null, isOwnedReport: false, isOwner: false, processingHint: false })).toBe("not_found");
  });

  it("a failed report still shows its failure state", () => {
    expect(decideResultsView({ ...base, status: "failed" })).toBe("failed");
  });

  it("a genuine cross-user access (no hint) is still forbidden — no data leak", () => {
    expect(
      decideResultsView({ reportExists: true, status: "complete", isOwnedReport: true, isOwner: false, processingHint: false }),
    ).toBe("forbidden");
  });
});

describe("FIXES4 P6 (I): back-link to the list, preserving the person", () => {
  it("the report page renders a back-to-reports link", () => {
    expect(results).toContain('data-testid="back-to-reports"');
    expect(results).toContain('t("backToReports")');
  });

  it("the back-link returns to the family member's filtered list when the report is theirs", () => {
    // member_id present → /dashboard?person=<id>; own report → /dashboard.
    expect(results).toMatch(/member_id[\s\S]*?\/dashboard\?person=/);
    expect(results).toMatch(/:\s*"\/dashboard"/);
  });
});

describe("FIXES4 P6 edge", () => {
  it("a report one second after creation (row lagging our redirect) shows processing", () => {
    expect(decideResultsView({ reportExists: false, status: null, isOwnedReport: false, isOwner: false, processingHint: true })).toBe("processing");
  });

  it("a directly-visited complete report (no hint, is owner) renders results with the back-link", () => {
    expect(decideResultsView({ ...base, status: "complete" })).toBe("results");
    // The back-link is gated on an authenticated owner (user && rep.owner_id).
    expect(results).toMatch(/user && rep\.owner_id/);
  });
});
