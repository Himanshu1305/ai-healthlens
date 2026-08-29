/**
 * tests/resultsfix-scroll.test.ts — PHASE 4. The truncated "no scrollbar" boxes.
 * The clip came from LockedSection: an absolutely-positioned unlock overlay over
 * a fixed-height placeholder block inside an `overflow-hidden` container, so a
 * tall unlock panel was clipped with no way to reach the rest. The fix stacks the
 * placeholders and the overlay in ONE grid cell so the box grows to fit the
 * content (top-aligned, never clipped). Vitest is node-only (no DOM), so this is
 * a SOURCE-STRUCTURE regression guard that pins the fix; the visible proof is in
 * resultsfix-scroll.spec.ts (Playwright at 390 + 1280).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "components/LockedSection.tsx"), "utf8");

describe("PHASE 4 — LockedSection can no longer clip its unlock panel", () => {
  it("does NOT use the clipping pattern (absolute inset-0 overlay over a fixed box)", () => {
    expect(src).not.toMatch(/absolute\s+inset-0/);
  });

  it("stacks placeholders + overlay in one grid cell so the box grows to fit", () => {
    // Both layers occupy the same grid cell (col-start-1 row-start-1) → the box
    // height is the MAX of the two, so the overlay is never clipped.
    const cellOccurrences = (src.match(/col-start-1 row-start-1/g) ?? []).length;
    expect(cellOccurrences).toBeGreaterThanOrEqual(2);
    expect(src).toMatch(/\bgrid\b/);
  });

  it("aligns the unlock content to the TOP (content loads from the top, not centered-then-clipped)", () => {
    expect(src).toMatch(/items-start/);
  });

  it("the outer container no longer has overflow-hidden clipping the whole box", () => {
    // overflow-hidden may remain on the decorative placeholder child (to round the
    // blurred bars), but never on the outer box that holds the overlay.
    const outer = src.slice(src.indexOf('data-testid={testId}'), src.indexOf("Inert placeholder"));
    expect(outer).not.toMatch(/overflow-hidden/);
  });
});
