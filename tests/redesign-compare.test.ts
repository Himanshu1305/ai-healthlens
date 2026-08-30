/**
 * tests/redesign-compare.test.ts — PHASE 7. The comparison page gets the same
 * treatment as the results page: a deterministic "what changed" reading (names
 * what moved + what those parameters do), a one-liner for every row, patient
 * names that render only when present (never "null"/"Unknown"), and uncoloured
 * trend arrows.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";
import { buildCompareChangeSummary, MAX_COMPARE_CHANGES } from "@/lib/compare/summary";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
import { getParameterPageByCanonical } from "@/content/parameters/data";

const roleOf = (c: string) => getParameterPageByCanonical(c)?.inPlainWords ?? undefined;

function reports(): CompareReportInput[] {
  return [
    {
      id: "r1",
      report_date: "2026-08-01",
      created_at: "2026-08-01",
      patientName: "Asha",
      params: [
        { canonical: "Hemoglobin", category: "cbc", value: 12.1, unit: "g/dL", flag: "normal" },
        { canonical: "LDL Cholesterol", category: "lipid", value: 130, unit: "mg/dL", flag: "borderline_high" },
        { canonical: "RBC", category: "cbc", value: 4.0, unit: "million/µL", flag: "normal" },
      ],
    },
    {
      id: "r2",
      report_date: "2026-05-01",
      created_at: "2026-05-01",
      patientName: null, // one report has no extracted name
      params: [
        { canonical: "Hemoglobin", category: "cbc", value: 11.4, unit: "g/dL", flag: "borderline_low" },
        { canonical: "LDL Cholesterol", category: "lipid", value: 160, unit: "mg/dL", flag: "high" },
        { canonical: "RBC", category: "cbc", value: 4.0, unit: "million/µL", flag: "normal" },
      ],
    },
  ];
}

describe("PHASE 7 — the change summary (positive)", () => {
  it("names what moved AND what those parameters do; the unchanged value is not named", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()), roleOf);
    const joined = s.changes.map((c) => c.text).join(" ");
    expect(joined).toContain("Hemoglobin");
    expect(joined).toContain("rose from 11.4 to 12.1");
    expect(joined).toContain("LDL Cholesterol");
    expect(joined).toContain("fell from 160 to 130");
    // Body-role explanation woven in (the "so what?").
    expect(joined).toContain(roleOf("Hemoglobin"));
    // Finding 1: the value CHANGE comes before the explanation in each entry.
    const hbEntry = s.changes.find((c) => c.canonical === "Hemoglobin")!.text;
    expect(hbEntry.indexOf("rose from 11.4 to 12.1")).toBeLessThan(
      hbEntry.indexOf(roleOf("Hemoglobin")!),
    );
    // RBC did not move → not named.
    expect(joined).not.toContain("RBC rose");
    expect(joined).not.toContain("RBC fell");
    expect(s.changedCount).toBe(2);
  });

  it("orders flagged changes first", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()), roleOf);
    expect(s.changes[0].canonical).toBe("LDL Cholesterol"); // flagged
  });
});

describe("PHASE 7 — safety (negative)", () => {
  it("invents no clinical significance and no prediction", () => {
    const s = buildCompareChangeSummary(buildComparison(reports()), roleOf);
    const text = s.changes.map((c) => c.text).join(" ");
    expect(diagnosticInferenceViolations(text)).toHaveLength(0);
    expect(predictionViolations(text)).toHaveLength(0);
  });

  it("a report with a null patient_name renders nothing — never 'null' or 'Unknown'", () => {
    const c = buildComparison(reports());
    const named = c.columns.find((col) => col.id === "r1");
    const unnamed = c.columns.find((col) => col.id === "r2");
    expect(named?.patientName).toBe("Asha");
    expect(unnamed?.patientName).toBeNull();
    expect(unnamed?.patientName).not.toBe("null");
    expect(unnamed?.patientName).not.toBe("Unknown");
  });

  it("the trend arrow carries no colour token (uncoloured, direction only)", () => {
    const src = readFileSync(join(process.cwd(), "components/CompareTable.tsx"), "utf8");
    // The arrow span is muted; it must not use a status colour.
    const arrowBlock = src.slice(src.indexOf("Trend arrow"), src.indexOf("Trend arrow") + 400);
    expect(arrowBlock).toContain("text-muted");
    expect(arrowBlock).not.toMatch(/status-warn|status-critical|status-good/);
  });
});

describe("PHASE 7 — edges", () => {
  it("a parameter present in only one report is not treated as a change", () => {
    const rr = reports();
    rr[0].params.push({ canonical: "Ferritin", category: "iron", value: 40, unit: "ng/mL", flag: "normal" });
    const s = buildCompareChangeSummary(buildComparison(rr), roleOf);
    // Ferritin has no older value to compare → not a change.
    expect(s.changes.map((c) => c.canonical)).not.toContain("Ferritin");
  });

  it("a big report caps the change list", () => {
    const many: CompareReportInput[] = [
      { id: "n", report_date: "2026-08-01", created_at: "2026-08-01", patientName: null,
        params: Array.from({ length: 20 }, (_, i) => ({ canonical: `P${i}`, category: "other", value: 10 + i, unit: "u", flag: "high" })) },
      { id: "o", report_date: "2026-01-01", created_at: "2026-01-01", patientName: null,
        params: Array.from({ length: 20 }, (_, i) => ({ canonical: `P${i}`, category: "other", value: 1 + i, unit: "u", flag: "high" })) },
    ];
    const s = buildCompareChangeSummary(buildComparison(many), roleOf);
    expect(s.changes.length).toBeLessThanOrEqual(MAX_COMPARE_CHANGES);
    expect(s.changedCount).toBe(20);
  });
});
