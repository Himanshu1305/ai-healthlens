/**
 * tests/session4-progress.test.ts — Session 4 Task 6. The deterministic progress
 * tracker: correct trends, T2-clean sentences, no red/prognosis, and gated at 3+
 * reports.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  buildProgress,
  buildParameterProgress,
  type ProgressReading,
} from "@/lib/results/progress";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const R = (value: number, dateISO: string, refLow = 12, refHigh = 16): ProgressReading => ({
  value, refLow, refHigh, dateISO,
});

describe("Task 6 — progress tracker", () => {
  it("improved: was flagged, now within range → 'returned to your lab's reference range'", () => {
    const p = buildParameterProgress("Ferritin", [R(8, "2026-01-01", 30, 300), R(20, "2026-04-01", 30, 300), R(45, "2026-08-01", 30, 300)])!;
    expect(p.trend).toBe("improved");
    expect(p.trendSentence).toMatch(/returned to your lab's reference range/);
    expect(p.currentlyNormal).toBe(true);
  });

  it("improving: still flagged, moved toward range", () => {
    const p = buildParameterProgress("HbA1c", [R(9, "2026-01-01", 4, 5.6), R(8, "2026-04-01", 4, 5.6), R(6.5, "2026-08-01", 4, 5.6)])!;
    expect(p.trend).toBe("improving");
    expect(p.trendSentence).toMatch(/moved toward your lab's reference range/);
  });

  it("worsening never uses alarming words; stable-good says 'remained within'", () => {
    const worse = buildParameterProgress("LDL Cholesterol", [R(130, "2026-01-01", 0, 100), R(150, "2026-04-01", 0, 100), R(180, "2026-08-01", 0, 100)])!;
    expect(worse.trend).toBe("worsening");
    expect(worse.trendSentence).toMatch(/moved further from your lab's reference range/);
    expect(worse.trendSentence.toLowerCase()).not.toMatch(/serious|worse|getting|danger/);
    const good = buildParameterProgress("TSH", [R(2, "2026-01-01", 0.4, 4), R(2.5, "2026-04-01", 0.4, 4), R(2.2, "2026-08-01", 0.4, 4)])!;
    expect(good.trend).toBe("stable-good");
    expect(good.trendSentence).toMatch(/remained within your lab's reference range/);
  });

  it("gated: fewer than 2 reports → no content; 2+ → content (NIGHT1B Task 12)", () => {
    const series = new Map<string, ProgressReading[]>([
      ["Ferritin", [R(8, "2026-01-01", 30, 300), R(45, "2026-08-01", 30, 300)]],
    ]);
    expect(buildProgress(series, 1).hasContent).toBe(false); // 1 report → nothing to trend
    const s = buildProgress(series, 2); // 2 reports → content now
    expect(s.hasContent).toBe(true);
    expect(s.improved.map((p) => p.canonical)).toContain("Ferritin");
  });

  it("edge: a parameter with one reading is skipped gracefully", () => {
    expect(buildParameterProgress("X", [R(5, "2026-01-01")])).toBeNull();
  });

  it("negative: every trendSentence is T2-clean (no diagnosis/prognosis)", () => {
    const trends: ProgressReading[][] = [
      [R(8, "2026-01-01", 30, 300), R(45, "2026-08-01", 30, 300), R(50, "2026-09-01", 30, 300)],
      [R(9, "2026-01-01", 4, 5.6), R(6.5, "2026-08-01", 4, 5.6), R(6.0, "2026-09-01", 4, 5.6)],
      [R(130, "2026-01-01", 0, 100), R(180, "2026-08-01", 0, 100), R(200, "2026-09-01", 0, 100)],
      [R(2, "2026-01-01", 0.4, 4), R(2.2, "2026-08-01", 0.4, 4), R(2.1, "2026-09-01", 0.4, 4)],
    ];
    for (const readings of trends) {
      const p = buildParameterProgress("Marker", readings)!;
      expect(diagnosticInferenceViolations(p.trendSentence), p.trendSentence).toHaveLength(0);
      expect(predictionViolations(p.trendSentence), p.trendSentence).toHaveLength(0);
    }
  });

  it("the annual review renders progress ABOVE the changes table, and never red on attention", () => {
    const page = readFileSync(join(root, "app/(app)/annual-review/page.tsx"), "utf8");
    // NIGHT1B Task 12 — the section is now rendered via ProgressWithRange (the
    // time-range wrapper), which renders ProgressSection internally.
    expect(page.indexOf("ProgressWithRange")).toBeGreaterThan(-1);
    expect(page.indexOf("progress.hasContent")).toBeLessThan(page.indexOf('data-testid="annual-changed"'));
    const comp = readFileSync(join(root, "components/ProgressSection.tsx"), "utf8");
    expect(comp).not.toMatch(/status-critical|text-red|bg-red/);
    expect(comp).toMatch(/status-warn/); // attention uses amber at most
  });
});
