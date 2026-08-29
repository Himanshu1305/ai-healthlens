/**
 * tests/resultsfix-downstream.test.ts — PHASE 5. Every OTHER surface that reads
 * the same analysis output must handle the founder's exact shape without a gap.
 *  - Doctor PDF: reads analyses.output via the SAME defensive guard + the same
 *    buildResultsView, then a pure HTML builder — no client render, so the crash
 *    can't occur; and it already surfaces in-range explanations (matched-gated,
 *    not flag-gated), so Phase 3 never regressed it.
 *  - Comparison view: reads report_parameters only (no AI output) — no gap.
 *  - Assistant context: reads analyses.output fully defensively (out?.parameters
 *    ?? [], typeof guards, try/catch → empty) — proven by inspection + existing
 *    assistant tests; exercised here for the extraction shape.
 * This runs the founder fixture end-to-end through the pure builders each surface
 * uses and asserts no throw + the in-range explanation is carried through.
 */
import { describe, it, expect } from "vitest";
import { buildResultsView, explanationFor } from "@/lib/results/build";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";
import { FOUNDER_V3_ANALYSIS, FOUNDER_ROWS } from "./fixtures/resultsfix";

const view = buildResultsView(FOUNDER_ROWS, FOUNDER_V3_ANALYSIS);

function doctorParamInputs(): DoctorSummaryParamInput[] {
  return view.params.map((p) => ({
    canonical: p.canonical,
    value: p.value,
    unit: p.unit,
    refLow: p.hasRange ? p.refLow : null,
    refHigh: p.hasRange ? p.refHigh : null,
    hasRange: p.hasRange,
    flag: p.flag,
    explanation: p.matched ? explanationFor(view.analysisByName[p.canonical]) || undefined : undefined,
  }));
}

describe("PHASE 5.1 — the doctor PDF handles the founder shape", () => {
  it("builds the PDF HTML without throwing and includes the in-range explanation", () => {
    let html = "";
    expect(() => {
      const data = buildDoctorSummaryData({
        params: doctorParamInputs(),
        priorParams: [],
        questionGroups: [{ group: "about_this_result", questions: ["Q?"] }],
        reportDate: "2026-08-29",
        uploadDate: "2026-08-29",
        labName: "Some Lab",
        personName: null,
        patientName: null,
        generatedOn: "2026-08-29",
      });
      html = buildDoctorSummaryHtml(data);
    }).not.toThrow();
    expect(html).toContain("Platelet Count");
    // The in-range parameter's explanation is carried into the PDF (matched-gated).
    expect(html).toMatch(/clotting|1\.51/);
  });

  it("a malformed/partial analysis still builds the PDF (defensive parity with the page)", () => {
    const v = buildResultsView(FOUNDER_ROWS, {} as never);
    const params: DoctorSummaryParamInput[] = v.params.map((p) => ({
      canonical: p.canonical,
      value: p.value,
      unit: p.unit,
      refLow: p.hasRange ? p.refLow : null,
      refHigh: p.hasRange ? p.refHigh : null,
      hasRange: p.hasRange,
      flag: p.flag,
      explanation: undefined,
    }));
    expect(() =>
      buildDoctorSummaryHtml(
        buildDoctorSummaryData({
          params,
          priorParams: [],
          questionGroups: [],
          reportDate: null,
          uploadDate: "2026-08-29",
          labName: null,
          personName: null,
          patientName: null,
          generatedOn: "2026-08-29",
        }),
      ),
    ).not.toThrow();
  });
});

describe("PHASE 5.2 — the comparison view handles the founder shape", () => {
  it("builds a comparison of two founder-shape reports without throwing", () => {
    const mk = (id: string): CompareReportInput => ({
      id,
      report_date: "2026-08-29",
      created_at: "2026-08-29T00:00:00Z",
      params: view.params.map((p) => ({
        canonical: p.canonical,
        category: null,
        value: p.value,
        unit: p.unit,
        flag: p.flag,
      })),
    });
    let out!: ReturnType<typeof buildComparison>;
    expect(() => (out = buildComparison([mk("r1"), mk("r2")]))).not.toThrow();
    expect(out.groups.length).toBeGreaterThan(0);
  });
});

describe("PHASE 5.3 — the assistant extraction reads the shape defensively", () => {
  it("pulls explanations for matched params (incl. in-range) exactly as the assistant does", () => {
    // Mirror of loadAssistantContext's extraction — must not throw on the shape.
    const out = (FOUNDER_V3_ANALYSIS as { parameters?: unknown[] }).parameters ?? [];
    const explByName = new Map<string, string>();
    for (const p of out as Array<Record<string, unknown>>) {
      const name = typeof p.canonicalName === "string" ? p.canonicalName : "";
      const text =
        (p.whatYourValueMeans as string) || (p.explanation as string) || (p.whatItMeasures as string) || "";
      if (name) explByName.set(name, text);
    }
    expect(explByName.get("Platelet Count")).toMatch(/1\.51|clotting/);
    expect(explByName.get("Hemoglobin")).toBeTruthy();
  });
});
