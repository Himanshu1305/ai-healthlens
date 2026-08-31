/**
 * Phase 7 — annual review presentation (finding F). The presentation is improved
 * using the design system; NO new data, AI calls, or claims are added. The page
 * degrades honestly for a single report (no fabricated trend). These guard the
 * page source + the truthful data layer (buildAnnualReview is unchanged).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { buildAnnualReview } from "@/lib/engagement/annual-review";

const page = readFileSync(
  fileURLToPath(new URL("../app/(app)/annual-review/page.tsx", import.meta.url)),
  "utf8",
);
const strings = JSON.parse(
  readFileSync(fileURLToPath(new URL("../locales/en.json", import.meta.url)), "utf8"),
).annualReview as Record<string, string>;

describe("Phase 7 positive: improved presentation via the design system", () => {
  it("uses Fraunces headings and the botanical accent", () => {
    expect(page).toMatch(/font-serif/);
    expect(page).toMatch(/text-brand|bg-brand/);
  });

  it("renders the three factual stats from the existing review data", () => {
    expect(page).toContain('data-testid="annual-stats"');
    expect(page).toContain("review.reportsUploaded");
    expect(page).toContain("review.parametersTracked");
    expect(page).toContain("review.questionsRaised");
  });

  it("a user with several reports sees change over time (from → to, values only)", () => {
    const review = buildAnnualReview(
      [{ dateISO: "2026-02-01" }, { dateISO: "2026-08-01" }],
      [
        { canonical: "Hemoglobin", value: 11.0, dateISO: "2026-02-01", outOfRange: true },
        { canonical: "Hemoglobin", value: 13.0, dateISO: "2026-08-01", outOfRange: false },
      ],
      "2026-08-16",
    );
    expect(review.valuesChanged).toEqual([{ canonical: "Hemoglobin", from: 11.0, to: 13.0 }]);
    expect(page).toContain('data-testid="annual-changed"');
  });
});

describe("Phase 7 negative: no new claims, no fabricated trend", () => {
  it("introduces no diagnosis / prediction / recommendation language", () => {
    // Claim / prediction / diagnosis language (not benign copy like "you have
    // uploaded"). The app-wide verify:content gate guards phrasing more broadly.
    const banned =
      /diagnos|predict|prognos|at risk|likely to\b|you should take|\brecommend/i;
    expect(page).not.toMatch(banned);
    for (const v of Object.values(strings)) expect(v).not.toMatch(banned);
  });

  it("adds no AI call — the page imports no model/generation client", () => {
    expect(page).not.toMatch(/gemini|generateContent|@google\/genai|anthropic|openai|\.rpc\(/i);
  });

  it("a single report yields an HONEST state — no trend is fabricated", () => {
    const review = buildAnnualReview(
      [{ dateISO: "2026-08-01" }],
      [
        { canonical: "Hemoglobin", value: 12.0, dateISO: "2026-08-01", outOfRange: false },
        { canonical: "Glucose", value: 90, dateISO: "2026-08-01", outOfRange: false },
      ],
      "2026-08-16",
    );
    expect(review.reportsUploaded).toBe(1);
    expect(review.valuesChanged).toEqual([]); // a change needs two readings
    expect(review.valuesStable).toEqual([]);
    // The page shows the honest single-report state, gated on <2 reports.
    expect(page).toContain("review.reportsUploaded < 2");
    expect(page).toContain('data-testid="annual-single-report"');
    expect(strings.singleReportNote).toMatch(/no trends|at least two/i);
  });

  it("still gives NO health score (the deliberate note remains)", () => {
    expect(strings.noScoreNote).toMatch(/don't give a single health score/i);
    expect(page).toContain('t("noScoreNote")');
  });
});

describe("Phase 7 edge", () => {
  it("zero reports shows a sensible empty state", () => {
    const review = buildAnnualReview([], [], "2026-08-16");
    expect(review.hasData).toBe(false);
    expect(page).toContain('data-testid="annual-empty"');
  });

  it("only reports within the last year count toward the review", () => {
    // A reading 18 months old is outside the 12-month window and excluded.
    const review = buildAnnualReview(
      [{ dateISO: "2025-01-01" }, { dateISO: "2026-08-01" }],
      [{ canonical: "Glucose", value: 90, dateISO: "2025-01-01", outOfRange: false }],
      "2026-08-16",
    );
    expect(review.reportsUploaded).toBe(1); // only the recent report
    expect(review.parametersTracked).toBe(0); // the old reading is excluded
  });
});
