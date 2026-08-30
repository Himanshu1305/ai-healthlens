import { describe, it, expect } from "vitest";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
  type PriorReport,
} from "@/lib/questions/generate";

/**
 * Findings 11 & 12 — questions must be first person and must not restate values
 * the doctor can already see. Banned: "changed from A to B — what would you
 * suggest?", "what does that mean", "can you explain", and a patient-voiced
 * question that says "your … report" (finding 11 person agreement).
 */
const BANNED = [
  /changed from .* to /i,
  /what would you suggest/i,
  /what does (that|this) mean/i,
  /can you explain/i,
  /your (previous|last) report/i,
  /your report/i,
];

// The founder's report shape (flagged: Hb/Hct borderline, RBC low, MCH/Monocytes
// borderline, Eosinophils/MPV high).
const FOUNDER: EngineParam[] = [
  { canonical: "Hemoglobin", value: 11.4, unit: "g/dL", flag: "borderline_low", refLow: 12, refHigh: 15 },
  { canonical: "Hematocrit (PCV)", value: 34.7, unit: "%", flag: "borderline_low", refLow: 36, refHigh: 46 },
  { canonical: "RBC", value: 3.53, unit: "million/µL", flag: "low", refLow: 3.8, refHigh: 4.8 },
  { canonical: "MCH", value: 32.3, unit: "pg", flag: "borderline_high", refLow: 27, refHigh: 32 },
  { canonical: "Monocytes", value: 10.4, unit: "%", flag: "borderline_high", refLow: 2, refHigh: 10 },
  { canonical: "Eosinophils", value: 6.4, unit: "%", flag: "high", refLow: 1, refHigh: 6 },
  { canonical: "MPV", value: 13.1, unit: "fL", flag: "high", refLow: 7, refHigh: 11 },
];

const PRIOR: PriorReport[] = [
  {
    label: "my last report",
    params: [
      { canonical: "Hematocrit (PCV)", value: 44.5, unit: "%" },
      { canonical: "MCV", value: 87.8, unit: "fL" },
    ],
  },
];

function allText(groups: { questions: string[] }[]): string[] {
  return groups.flatMap((g) => g.questions);
}

describe("fixes3 questions — finding 12 (fewer, non-report-reading)", () => {
  it("positive: the single-report set is small and within the cap", () => {
    const groups = generateReportQuestions(FOUNDER, { sex: "Female", ageBand: "40-49" });
    const qs = allText(groups);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.length).toBeLessThanOrEqual(6);
  });

  it("negative — critical: no generated question matches a banned report-reading pattern", () => {
    const single = allText(generateReportQuestions(FOUNDER, { sex: "Female" }));
    const comp = allText(generateComparisonQuestions(FOUNDER, PRIOR));
    for (const q of [...single, ...comp]) {
      for (const re of BANNED) {
        expect(re.test(q), `banned pattern ${re} in: ${q}`).toBe(false);
      }
    }
  });

  it("negative: no medication or diagnosis is named in any question", () => {
    const all = [
      ...allText(generateReportQuestions(FOUNDER, { sex: "Female" })),
      ...allText(generateComparisonQuestions(FOUNDER, PRIOR)),
    ].join(" ");
    expect(/\b(statin|metformin|mg\b|dose|anaemia|anemia|cancer|leukemia)\b/i.test(all)).toBe(false);
  });

  it("finding 11: the cross-report question is first person (my), never your", () => {
    const comp = allText(generateComparisonQuestions(FOUNDER, PRIOR));
    expect(comp.length).toBe(1);
    expect(comp[0]).toContain("my last report");
    expect(comp[0]).not.toMatch(/your (previous|last) report/i);
  });

  it("edge: an all-normal report produces a calm maintenance question, not a manufactured one", () => {
    const normal: EngineParam[] = [
      { canonical: "Hemoglobin", value: 14, unit: "g/dL", flag: "normal", refLow: 12, refHigh: 15 },
    ];
    const qs = allText(generateReportQuestions(normal));
    expect(qs.length).toBeGreaterThanOrEqual(1);
    for (const re of BANNED) expect(re.test(qs.join(" "))).toBe(false);
  });

  it("edge: no prior report → no cross-report question at all", () => {
    expect(generateComparisonQuestions(FOUNDER, [])).toEqual([]);
  });
});
