/**
 * tests/agent-sweep.test.ts — AGENT Phase 7: the agent tab (and the whole tab
 * strip) renders ONLY on a complete report — never on a processing or failed one
 * (7.5) — and the doctor PDF path is untouched.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { decideResultsView } from "@/lib/results/access";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/(app)/results/[id]/page.tsx"), "utf8");

describe("AGENT Phase 7 — the agent tab is complete-reports-only (7.5)", () => {
  it("a failed report never reaches the Tabs (it returns the failure view first)", () => {
    // decideResultsView routes a failed report to the failure state, not results.
    expect(decideResultsView({ reportExists: true, status: "failed", isOwnedReport: true, isOwner: true, processingHint: false })).toBe("failed");
    // A processing report shows the processing screen, not results.
    expect(decideResultsView({ reportExists: true, status: "queued", isOwnedReport: true, isOwner: true, processingHint: false })).toBe("processing");
    // Only a complete, owned report renders results (which contains the Tabs).
    expect(decideResultsView({ reportExists: true, status: "complete", isOwnedReport: true, isOwner: true, processingHint: false })).toBe("results");
  });

  it("in the page, the failed + review returns precede the agent tab in source order", () => {
    const failedIdx = page.indexOf('rep.status === "failed"');
    const reviewIdx = page.indexOf('access === "review"');
    const agentTabIdx = page.indexOf('id: "agent"');
    expect(failedIdx).toBeGreaterThan(-1);
    expect(agentTabIdx).toBeGreaterThan(-1);
    expect(failedIdx).toBeLessThan(agentTabIdx); // the failed return happens first
    expect(reviewIdx).toBeLessThan(agentTabIdx); // the review return happens first
  });

  it("the doctor PDF path is untouched — the DoctorSummaryButton still renders in its tab", () => {
    expect(page).toContain("<DoctorSummaryButton reportId={id} />");
  });
});
