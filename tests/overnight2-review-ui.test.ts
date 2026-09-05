/**
 * tests/overnight2-review-ui.test.ts — OVERNIGHT2 Task 10: the multi-page review
 * step UI improvements. A clearer heading, a per-value "From page N" hint, a subtle
 * low-confidence warning (fires only when a graded confidence is present — readable
 * rows stay at 1), an empty state, and a more prominent / larger-target confirm with
 * a skip hint. Interactive behaviour runs in the multipage review e2e journeys.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const step = read("components/ReviewStep.tsx");
const page = read("app/(app)/results/[id]/page.tsx");
const en = JSON.parse(read("locales/en.json")) as { review: Record<string, string> };

describe("OVERNIGHT2 Task 10 — positive", () => {
  it("the heading is the clearer 'Check these values before we analyse'", () => {
    expect(en.review.title).toMatch(/check these values before we analyse/i);
  });

  it("each value shows a 'From page N' hint", () => {
    expect(step).toMatch(/data-testid="review-from-page"/);
    expect(step).toMatch(/t\("fromPage", \{ n: c\.page \}\)/);
    expect(en.review.fromPage).toMatch(/from page \{n\}/i);
  });

  it("a low-confidence reading shows a subtle warning icon + note", () => {
    expect(step).toMatch(/LOW_CONFIDENCE = 0\.5/);
    expect(step).toMatch(/data-testid="review-low-confidence"/);
    expect(step).toMatch(/c\.confidence < LOW_CONFIDENCE/);
    expect(step).toMatch(/TriangleAlert/);
    expect(en.review.lowConfidence).toBeTruthy();
    // confidence flows from the stored candidate through the results page.
    expect(page).toMatch(/confidence: m\.confidence \?\? null/);
  });

  it("an empty extraction shows the cover-page/blank empty state", () => {
    expect(step).toMatch(/candidates\.length === 0/);
    expect(step).toMatch(/data-testid="review-empty"/);
    expect(en.review.emptyBody).toMatch(/cover page or blank/i);
  });

  it("the confirm is a ≥44px target and carries a skip hint", () => {
    expect(step).toMatch(/data-testid="review-confirm"[\s\S]*?min-h-11/);
    expect(step).toMatch(/data-testid="review-skip-hint"/);
    expect(en.review.skipHint).toMatch(/skips straight/i);
  });
});

describe("OVERNIGHT2 Task 10 — negative", () => {
  it("the low-confidence note only renders when a confidence value exists (no false warnings)", () => {
    // Guard is `c.confidence != null && c.confidence < LOW_CONFIDENCE` — a missing
    // confidence (readable rows / legacy reports) never triggers the warning.
    expect(step).toMatch(/c\.confidence != null && c\.confidence < LOW_CONFIDENCE/);
  });
});
