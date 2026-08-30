/**
 * tests/fixes2-duplicate-naming.test.ts — FIXES2 Phase 3.
 *
 * Finding 6: two "About retesting" sections rendered — the free single-report
 * question set AND the gated cross-report set both emitted an `about_retesting`
 * group, and the results page renders both. The cross-report set now uses a
 * DISTINCT bucket (`about_changes`), so only one "About retesting" heading exists.
 *
 * Finding 4: the doctor PDF was mis-named "Doctor visit summary" (it is not a
 * summary of a visit — it is what you take INTO one). Renamed to "For your
 * doctor" on the heading, HTML title/subtitle and the download filename, matching
 * the tab label and the download button.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  generateReportQuestions,
  generateComparisonQuestions,
  type EngineParam,
} from "@/lib/questions/generate";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  doctorSummaryFilename,
} from "@/lib/pdf/doctor-summary";

const params: EngineParam[] = [
  { canonical: "Hemoglobin", value: 11.4, unit: "g/dL", flag: "borderline_low", refLow: 12, refHigh: 15 },
  { canonical: "RBC", value: 3.5, unit: "million/µL", flag: "low", refLow: 3.8, refHigh: 4.8 },
];
const prior = [{ label: "your previous report", params: [{ canonical: "Hemoglobin", value: 15.1, unit: "g/dL" }] }];

describe("FIXES2 Phase 3 — the duplicate 'About retesting' (finding 6)", () => {
  it("the free set and the gated set never both emit an about_retesting group", () => {
    const single = generateReportQuestions(params);
    const comparison = generateComparisonQuestions(params, prior);
    const singleKeys = single.map((g) => g.group);
    const comparisonKeys = comparison.map((g) => g.group);
    // The single-report set owns 'about_retesting'; the comparison set does NOT.
    expect(comparisonKeys).not.toContain("about_retesting");
    expect(comparisonKeys).toContain("about_changes");
    // Across BOTH rendered sets, 'about_retesting' appears at most once.
    const combined = [...singleKeys, ...comparisonKeys];
    expect(combined.filter((k) => k === "about_retesting")).toHaveLength(1);
  });

  it("the doctor PDF's combined groups render 'About retesting' at most once", () => {
    const groups = [
      ...generateReportQuestions(params),
      ...generateComparisonQuestions(params, prior),
    ];
    const data = buildDoctorSummaryData({
      params: params.map((p) => ({
        canonical: p.canonical,
        value: p.value,
        unit: p.unit,
        refLow: p.refLow,
        refHigh: p.refHigh,
        hasRange: true,
        flag: p.flag,
      })),
      priorParams: prior[0].params,
      questionGroups: groups,
      reportDate: "2026-02-01",
      uploadDate: "2026-02-01",
      labName: "MedPlus",
      personName: null,
      patientName: "Test Patient",
      generatedOn: "2026-02-02",
    });
    const titles = data.questionGroups.map((g) => g.title);
    expect(titles.filter((t) => t === "About retesting")).toHaveLength(1);
    expect(titles).toContain("Changes since your last report");
    const html = buildDoctorSummaryHtml(data);
    expect(html.split("About retesting").length - 1).toBe(1);
  });

  it("a report with no retesting questions renders no such group (edge)", () => {
    const allNormal: EngineParam[] = [
      { canonical: "TSH", value: 2, unit: "mIU/L", flag: "normal", refLow: 0.4, refHigh: 4 },
    ];
    const single = generateReportQuestions(allNormal);
    expect(single.some((g) => g.group === "about_retesting")).toBe(false);
  });
});

describe("FIXES2 Phase 3 — the doctor PDF name (finding 4)", () => {
  const data = buildDoctorSummaryData({
    params: [{ canonical: "Hemoglobin", value: 11.4, unit: "g/dL", refLow: 12, refHigh: 15, hasRange: true, flag: "low" }],
    priorParams: [],
    questionGroups: [],
    reportDate: "2026-02-01",
    uploadDate: "2026-02-01",
    labName: "MedPlus",
    personName: null,
    patientName: "Kamlesh Dixit",
    generatedOn: "2026-02-02",
  });

  it("the HTML uses 'For your doctor', not 'Doctor visit summary'", () => {
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("For your doctor");
    expect(html).not.toContain("Doctor visit summary");
    expect(html.toLowerCase()).not.toContain("doctor visit summary");
  });

  it("the filename is 'for-your-doctor-<date>.pdf'", () => {
    expect(doctorSummaryFilename(data)).toBe("for-your-doctor-2026-02-01.pdf");
    expect(doctorSummaryFilename(data)).not.toContain("doctor-summary");
  });

  it("the old string does not appear in the rendered PDF surfaces or key source", () => {
    // Rendered surfaces.
    expect(buildDoctorSummaryHtml(data)).not.toMatch(/doctor[- ]visit summary/i);
    // The pdf-lib generator + button source.
    for (const f of [
      "lib/pdf/doctor-summary-pdf.ts",
      "components/DoctorSummaryButton.tsx",
    ]) {
      expect(readFileSync(f, "utf8")).not.toMatch(/Doctor visit summary/i);
    }
  });
});
