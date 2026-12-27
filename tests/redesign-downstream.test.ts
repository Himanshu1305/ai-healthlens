/**
 * tests/redesign-downstream.test.ts — PHASE 8. The downstream sweep, pinned where
 * it can be: the critical section stays OUTSIDE any error boundary / accordion /
 * lock (S1, 8.2), the attention + within-range cards ARE boundaried, and the page
 * only READS parameter content (never mutates it, 8.4).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const page = readFileSync(join(process.cwd(), "app/(app)/results/[id]/page.tsx"), "utf8");

function block(fromMarker: string, toMarker: string): string {
  const a = page.indexOf(fromMarker);
  const b = page.indexOf(toMarker, a + 1);
  expect(a).toBeGreaterThan(-1);
  expect(b).toBeGreaterThan(a);
  return page.slice(a, b);
}

describe("PHASE 8 — critical stays outside any boundary / accordion / lock (S1)", () => {
  it("the critical section renders ParameterCards with NO SectionErrorBoundary, LockedSection or PanelGroup (JSX tags)", () => {
    const crit = block('data-testid="critical-section"', 'data-testid="results-summary"');
    expect(crit).toContain("<ParameterCard");
    expect(crit).not.toContain("<SectionErrorBoundary");
    expect(crit).not.toContain("<LockedSection");
    expect(crit).not.toContain("<PanelGroup");
  });

  it("the attention section wraps each card in a SectionErrorBoundary", () => {
    const att = block('data-testid="attention-section"', 'data-testid="within-range-section"');
    expect(att).toContain("<SectionErrorBoundary");
    expect(att).toContain("<ParameterCard");
  });

  it("the within-range section collapses cards in PanelGroups, each boundaried", () => {
    const within = block('data-testid="within-range-section"', 'data-testid="uncomparable-section"');
    expect(within).toContain("<PanelGroup");
    expect(within).toContain("<SectionErrorBoundary");
  });
});

describe("PHASE 8 — gating line holds", () => {
  it("the report summary is free (no lock, no blurred teaser) and the critical section is not gated", () => {
    expect(page).not.toContain('testId="report-summary-lock"');
    expect(page).toContain('data-testid="report-summary-slot"');
    expect(page).toContain('data-testid="pro-strip"');
    const crit = block('data-testid="critical-section"', 'data-testid="results-summary"');
    expect(crit).not.toContain("locked=");
  });
});

describe("PHASE 8 — parameter content is read-only (8.4)", () => {
  it("the page uses the read accessor for parameter content, never a mutation", () => {
    expect(page).toContain("getParameterPageByCanonical");
    // No write/assignment to the content module.
    expect(page).not.toMatch(/PARAMETER_PAGES\s*[=.].*=/);
  });
});
