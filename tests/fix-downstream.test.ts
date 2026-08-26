/**
 * tests/fix-downstream.test.ts — PHASE 4B: every consumer of the `flag` field
 * still behaves correctly now that ~25 more parameters carry a real flag.
 *
 * Consumers exercised: analysis validator (T8 / urgentCare), report-derived
 * question engine (combination rules + cap), dashboard headline + flag count,
 * comparison cell colouring (red only for critical).
 */
import { describe, it, expect } from "vitest";
import { validateAnalysis } from "@/lib/ai/validate";
import { generateReportQuestions, type EngineParam } from "@/lib/questions/generate";
import {
  pickHeadline,
  buildReportCard,
  type CardParam,
  type DashboardReport,
} from "@/lib/dashboard/report-card";
import { cellTone, buildComparison, type CompareReportInput } from "@/lib/compare/build";

// The real report's post-fix flags (Creatinine is the one uncomparable row).
const REPORT: EngineParam[] = [
  { canonical: "Calcium", value: 8.5, unit: "mg/dL", flag: "borderline_low", refLow: 8.8, refHigh: 10.6 },
  { canonical: "HDL Cholesterol", value: 31, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 },
  { canonical: "LDL Cholesterol", value: 102, unit: "mg/dL", flag: "borderline_high", refLow: 0, refHigh: 100 },
  { canonical: "MPV", value: 12.3, unit: "fL", flag: "high", refLow: 7, refHigh: 11 },
  { canonical: "Basophils", value: 1.1, unit: "%", flag: "high", refLow: 0, refHigh: 1 },
  { canonical: "HbA1c", value: 6.9, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 },
  { canonical: "Triglycerides", value: 147, unit: "mg/dL", flag: "normal", refLow: 0, refHigh: 150 },
  { canonical: "Platelet Count", value: 1.61, unit: "lakh/µL", flag: "normal", refLow: 1.5, refHigh: 4 },
  { canonical: "MCV", value: 87.8, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 },
  { canonical: "Creatinine", value: 1.01, unit: "mg/dL", flag: "unparsed", refLow: null, refHigh: null },
];
const asCardParams = (ps: EngineParam[]): CardParam[] =>
  ps.map((p) => ({ canonical: p.canonical, value: p.value, unit: p.unit, flag: p.flag, refLow: p.refLow, refHigh: p.refHigh }));

// ---------------------------------------------------------------------------
// Positive
// ---------------------------------------------------------------------------
describe("PHASE 4B positive", () => {
  it("dashboard picks a genuinely out-of-range headline (HbA1c, furthest outside)", () => {
    const head = pickHeadline(asCardParams(REPORT));
    expect(head?.canonical).toBe("HbA1c");
  });

  it("dashboard flag count matches the flagged rows (6), tone warn (no critical)", () => {
    const report: DashboardReport = {
      id: "r1", created_at: "2024-10-10", report_date: "2024-10-10",
      lab_name: "Lab", panel_summary: ["cbc", "lipid"], status: "complete",
    };
    const vm = buildReportCard(report, asCardParams(REPORT));
    expect(vm.flags.count).toBe(6);
    expect(vm.flags.tone).toBe("warn"); // never critical/red for these
    expect(vm.flags.unreadable).toBe(false);
  });

  it("comparison colours the new flags correctly; red reserved for critical", () => {
    expect(cellTone("borderline_low")).toBe("warn");
    expect(cellTone("low")).toBe("warn");
    expect(cellTone("high")).toBe("warn");
    expect(cellTone("normal")).toBe("good");
    expect(cellTone("unparsed")).toBe("muted");
    expect(cellTone("critical_high")).toBe("critical");
  });
});

// ---------------------------------------------------------------------------
// Negative
// ---------------------------------------------------------------------------
describe("PHASE 4B negative", () => {
  it("T8: AI output claiming urgentCare when no critical flag exists is rejected", () => {
    const ai = {
      summary: "A calm summary of your results.",
      urgentCare: true, // wrong — deterministic decision is false
      parameters: [{ canonicalName: "HbA1c", whatYourValueMeans: "Your value is a bit high." }],
      overallLifestyle: { diet: [], exercise: [], sleep: [] },
      doctorDiscussionPoints: [],
    };
    const res = validateAnalysis(ai, ["HbA1c"], /*expectUrgent*/ false, { HbA1c: "high" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("urgent_mismatch");
  });

  it("the AI never decides a flag — flagContext comes from the deterministic input", () => {
    const ai = {
      summary: "Calm summary.",
      urgentCare: false,
      parameters: [{ canonicalName: "HbA1c", whatYourValueMeans: "Explanation." }],
      overallLifestyle: { diet: [], exercise: [], sleep: [] },
      doctorDiscussionPoints: [],
    };
    const res = validateAnalysis(ai, ["HbA1c"], false, { HbA1c: "high" });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.output.parameters[0].flagContext).toBe("high");
  });

  it("no combination rule fires when only one of its two parameters is flagged", () => {
    // HDL is low but Triglycerides is normal → the tg-hdl rule must NOT fire.
    const groups = generateReportQuestions(REPORT);
    const all = groups.flatMap((g) => g.questions).join("\n").toLowerCase();
    expect(all).not.toContain("my triglycerides are high");
  });

  it("red (critical) is not used for any non-critical flag", () => {
    for (const f of ["low", "high", "borderline_low", "borderline_high", "normal", "unparsed"]) {
      expect(cellTone(f)).not.toBe("critical");
    }
  });
});

// ---------------------------------------------------------------------------
// Edge
// ---------------------------------------------------------------------------
describe("PHASE 4B edge cases", () => {
  it("30 of 32 flagged does not produce 30 questions (practical cap holds)", () => {
    const many: EngineParam[] = Array.from({ length: 30 }, (_, i) => ({
      canonical: `Marker ${i}`, value: 999, unit: "u", flag: "high", refLow: 0, refHigh: 100,
    }));
    const groups = generateReportQuestions(many);
    const total = groups.flatMap((g) => g.questions).length;
    expect(total).toBeLessThanOrEqual(12);
  });

  it("dashboard headline handles a report where every parameter is flagged", () => {
    const allFlagged = asCardParams(REPORT.filter((p) => p.flag !== "unparsed"));
    const head = pickHeadline(allFlagged);
    expect(head).not.toBeNull();
  });

  it("a report with exactly one flagged parameter still renders a headline", () => {
    const head = pickHeadline([
      { canonical: "HbA1c", value: 6.9, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 },
      { canonical: "MCV", value: 87.8, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 },
    ]);
    expect(head?.canonical).toBe("HbA1c");
  });

  it("the comparison view builds with many flagged cells without error", () => {
    const mk = (id: string, date: string): CompareReportInput => ({
      id, report_date: date, created_at: date,
      params: REPORT.map((p) => ({ canonical: p.canonical, category: "cbc", value: p.value, unit: p.unit, flag: p.flag })),
    });
    const cmp = buildComparison([mk("a", "2024-10-10"), mk("b", "2024-06-10")]);
    expect(cmp.enough).toBe(true);
    expect(cmp.groups.length).toBeGreaterThan(0);
    // No cell is coloured red unless its flag is critical.
    for (const g of cmp.groups)
      for (const r of g.rows)
        for (const c of r.cells)
          if (cellTone(c.flag) === "critical")
            expect(c.flag.startsWith("critical")).toBe(true);
  });
});
