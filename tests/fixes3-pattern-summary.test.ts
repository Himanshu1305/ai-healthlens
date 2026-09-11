import { describe, it, expect } from "vitest";
import {
  buildReportSummary,
  summarySafetyViolations,
  type SynthParam,
} from "@/lib/results/synthesis";
import { getParameterPageByCanonical } from "@/content/parameters/data";

/**
 * Findings 7 & 14 — the summary must read the report as a WHOLE (name the
 * pattern doctors use, cited; what a doctor checks next, cited; what is steady)
 * and must NOT repeat the text shown on a parameter card. Within the hard limits:
 * never "you have X", no probability without a cited source, no treatment, no
 * prediction, no pattern the code did not select, no claim about what doctors
 * think.
 */
function P(o: Partial<SynthParam>): SynthParam {
  return {
    canonical: o.canonical ?? "X",
    value: o.value ?? 5,
    unit: o.unit ?? "u",
    flag: o.flag ?? "normal",
    refLow: o.refLow ?? 0,
    refHigh: o.refHigh ?? 10,
    bodyRole: o.bodyRole,
  };
}

// The founder's shape: Hb + RBC below range, MCV normal → normocytic anaemia.
const NORMOCYTIC: SynthParam[] = [
  P({ canonical: "Hemoglobin", value: 11.4, unit: "g/dL", flag: "borderline_low", refLow: 12, refHigh: 15, bodyRole: getParameterPageByCanonical("Hemoglobin")?.inPlainWords }),
  P({ canonical: "RBC", value: 3.53, unit: "million/µL", flag: "low", refLow: 3.8, refHigh: 4.8, bodyRole: getParameterPageByCanonical("RBC")?.inPlainWords }),
  P({ canonical: "MCV", value: 98.3, unit: "fL", flag: "normal", refLow: 83, refHigh: 101 }),
];

describe("fixes3 pattern summary — positive", () => {
  it("low Hb + low RBC + normal MCV produces the cited pattern statement", () => {
    const b = buildReportSummary(NORMOCYTIC).partB.map((x) => x.text).join(" ");
    expect(b).toContain("normocytic anaemia");
    expect(b).toContain("[WHO]"); // pattern citation
  });

  it("the next-tests statement appears with its citation", () => {
    const b = buildReportSummary(NORMOCYTIC).partB.map((x) => x.text).join(" ");
    expect(b).toContain("Iron studies, vitamin B12 and folate");
    expect(b).toMatch(/next tests.*\[BSH\]/);
  });

  it("the steady statement (Part C) appears", () => {
    expect(buildReportSummary(NORMOCYTIC).partC).toContain("within your lab's range");
  });

  it("a report with no citable pattern produces an honest plain summary", () => {
    const noPattern: SynthParam[] = [
      P({ canonical: "Eosinophils", value: 8, unit: "%", flag: "high", refLow: 1, refHigh: 6 }),
    ];
    const s = buildReportSummary(noPattern);
    expect(s.partB).toHaveLength(0); // no invented pattern
    expect(s.partA.join(" ")).toContain("Eosinophils"); // still names what stands out
  });
});

describe("fixes3 pattern summary — negative (hard limits)", () => {
  it("critical: no summary sentence repeats text shown on a parameter card", () => {
    const summary = buildReportSummary(NORMOCYTIC);
    const all = [...summary.partA, ...summary.partB.map((b) => b.text), summary.partC];
    for (const p of NORMOCYTIC) {
      const oneLiner = getParameterPageByCanonical(p.canonical)?.inPlainWords;
      if (!oneLiner) continue;
      for (const sentence of all) {
        expect(sentence, `summary repeats card one-liner for ${p.canonical}`).not.toContain(oneLiner);
      }
    }
  });

  it("never states the reader HAS a condition", () => {
    const text = allText(NORMOCYTIC);
    for (const banned of ["you have", "this means you have", "indicates you", "you are suffering"]) {
      expect(text.toLowerCase()).not.toContain(banned);
    }
    // The pattern is framed as a description, not a diagnosis.
    expect(text).toContain("not a diagnosis");
  });

  it("no probability or percentage-likelihood, no treatment, no prediction", () => {
    const text = allText(NORMOCYTIC);
    expect(text).not.toMatch(/\b\d+%\s+(chance|likely|risk|probability)/i);
    expect(text).not.toMatch(/\b(take|start|prescrib|dose|mg\b|treatment|medication|supplement)/i);
    expect(text).not.toMatch(/\b(will|going to) (develop|get|cause|lead)/i);
  });

  it("names no pattern the deterministic selection did not choose", () => {
    // The output pattern set is exactly the rules that fired for THIS input.
    const s = buildReportSummary(NORMOCYTIC);
    const patterns = s.partB.map((b) => b.ruleId);
    expect(patterns).toEqual(["normocytic-anaemia"]);
  });

  it("makes no claim about what doctors generally think (the rejected harm anchor)", () => {
    const text = allText(NORMOCYTIC).toLowerCase();
    expect(text).not.toMatch(/doctors (are not|aren't|don't|do not) (concerned|worried)/);
  });

  it("the whole summary trips no T2/T3/T7 safety rule", () => {
    expect(summarySafetyViolations(buildReportSummary(NORMOCYTIC))).toHaveLength(0);
  });
});

describe("fixes3 pattern summary — edges", () => {
  it("an all-normal report produces a calm summary with no pattern section", () => {
    const s = buildReportSummary([P({ flag: "normal" }), P({ flag: "normal" })]);
    expect(s.partA).toHaveLength(0);
    expect(s.partB).toHaveLength(0);
    expect(s.partC).toBeTruthy();
  });

  it("a single-parameter report produces something valid", () => {
    const s = buildReportSummary([P({ canonical: "LDL Cholesterol", value: 160, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 100 })]);
    expect(s.hasContent).toBe(true);
  });

  it("a report where two patterns could apply picks deterministically and stays capped", () => {
    const multi: SynthParam[] = [
      P({ canonical: "Hemoglobin", value: 8, unit: "g/dL", flag: "low", refLow: 12, refHigh: 15 }),
      P({ canonical: "Ferritin", value: 5, unit: "ng/mL", flag: "low", refLow: 30, refHigh: 300 }),
      P({ canonical: "Triglycerides", value: 220, unit: "mg/dL", flag: "high", refLow: 0, refHigh: 150 }),
      P({ canonical: "HDL Cholesterol", value: 32, unit: "mg/dL", flag: "low", refLow: 40, refHigh: 60 }),
    ];
    const s = buildReportSummary(multi);
    // Deterministic: same input → same rule set, in rule order.
    expect(s.partB.map((b) => b.ruleId)).toEqual(buildReportSummary(multi).partB.map((b) => b.ruleId));
    expect(s.partB.length).toBeLessThanOrEqual(4);
    expect(summarySafetyViolations(s)).toHaveLength(0);
  });

  it("a 40-parameter report stays within a readable length", () => {
    const many: SynthParam[] = Array.from({ length: 40 }, (_, i) =>
      P({ canonical: `Param${i}`, value: 20, unit: "u", flag: "high", refLow: 0, refHigh: 10 }),
    );
    const s = buildReportSummary(many);
    expect(s.partA.length).toBeLessThanOrEqual(4); // fix-7: capped named sentences only
    expect(s.partAOverflow).toBe(36); // the rest surface as cards / an anchor
    expect(s.partB.length).toBeLessThanOrEqual(4);
  });
});

function allText(params: SynthParam[]): string {
  const s = buildReportSummary(params);
  return [...s.partA, ...s.partB.map((b) => b.text), s.partC].join(" ");
}
