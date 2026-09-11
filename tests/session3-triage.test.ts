/**
 * tests/session3-triage.test.ts — Session 3 Task 4. The calm worry-triage signal:
 * deterministic from flags, three states, never red/urgent/alarming, T2-clean.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildTriage, buildReportSummary, TRIAGE_TEXT, type SynthParam } from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));

const P = (flag: string, i = 0): SynthParam => ({
  canonical: `P${i}`,
  value: 5,
  unit: "u",
  flag,
  refLow: 0,
  refHigh: 10,
});

describe("Task 4 — worry triage signal", () => {
  it("routine when 2 flagged, none critical", () => {
    expect(buildTriage([P("high", 1), P("low", 2), P("normal", 3)]).level).toBe("routine");
  });

  it("all-clear when zero flagged", () => {
    expect(buildTriage([P("normal", 1), P("normal", 2)]).level).toBe("all-clear");
  });

  it("timely when any critical flag is present", () => {
    expect(buildTriage([P("critical_high", 1), P("normal", 2)]).level).toBe("timely");
    expect(buildTriage([P("critical_low", 1)]).level).toBe("timely");
  });

  it("edge: only borderline flags → routine, not timely", () => {
    expect(buildTriage([P("borderline_low", 1), P("borderline_high", 2)]).level).toBe("routine");
  });

  it("edge: 1 critical + 10 normal → timely", () => {
    const params = [P("critical_high", 0), ...Array.from({ length: 10 }, (_, i) => P("normal", i + 1))];
    expect(buildTriage(params).level).toBe("timely");
  });

  it("triageText matches the fixed wording and is on buildReportSummary output", () => {
    const s = buildReportSummary([P("high", 1)]);
    expect(s.triageLevel).toBe("routine");
    expect(s.triageText).toBe(TRIAGE_TEXT.routine);
  });

  it("negative: no triageText uses urgent/danger/serious/alarming, or crosses T2/T3", () => {
    for (const text of Object.values(TRIAGE_TEXT)) {
      expect(/\b(urgent|danger|serious|alarming)\b/i.test(text), text).toBe(false);
      expect(text.toLowerCase()).not.toContain("you have");
      expect(diagnosticInferenceViolations(text), text).toHaveLength(0);
      expect(predictionViolations(text), text).toHaveLength(0);
    }
  });

  it("negative: the triage signal uses no red / critical colour token", () => {
    const src = readFileSync(join(root, "components/ReportSummary.tsx"), "utf8");
    const block = src.slice(src.indexOf("TRIAGE_STYLE"), src.indexOf("TRIAGE_STYLE") + 700);
    expect(block).not.toMatch(/status-critical|bg-red|text-red|border-red/);
    // timely uses amber (status-warn) at most.
    expect(block).toMatch(/status-warn/);
  });
});
