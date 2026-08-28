/**
 * tests/camera-display.test.ts — Phase 4: displaying the patient name on the
 * doctor PDF and the comparison view (the results-page render is covered by
 * e2e/camera-display.spec.ts — vitest cannot import a .tsx page, lesson #10).
 *
 * The name is display-only: it appears in the document HEADER but never in any
 * field that feeds the AI, a log line, or an error message (Phase 4.5).
 */
import { describe, it, expect } from "vitest";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { buildComparison, type CompareReportInput } from "@/lib/compare/build";

const PARAMS: DoctorSummaryParamInput[] = [
  { canonical: "Hemoglobin", value: 13.5, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "normal" },
  { canonical: "LDL Cholesterol", value: 148, unit: "mg/dL", refLow: 0, refHigh: 130, hasRange: true, flag: "high" },
];

function data(patientName: string | null) {
  return buildDoctorSummaryData({
    params: PARAMS,
    priorParams: [],
    questionGroups: [],
    reportDate: "2024-10-10",
    uploadDate: "2024-10-11",
    labName: "Sunrise Diagnostics",
    personName: null,
    patientName,
    generatedOn: "2024-10-12",
  });
}

describe("camera display — doctor PDF (positive)", () => {
  it("shows the patient name in the header when present", () => {
    const html = buildDoctorSummaryHtml(data("Kamlesh Dixit"));
    expect(html).toContain("Patient: Kamlesh Dixit");
    // And in the document subtitle.
    expect(html).toContain("Doctor visit summary · Kamlesh Dixit");
  });

  it("shows NO patient line when the name is null (Phase 4.4)", () => {
    const html = buildDoctorSummaryHtml(data(null));
    expect(html).not.toContain("Patient:");
    // No stray "null"/"Unknown".
    expect(html).not.toContain("null");
    expect(html).not.toContain("Unknown");
  });
});

describe("camera display — doctor PDF (edge)", () => {
  it("renders a non-ASCII name (escaped, system fonts)", () => {
    const html = buildDoctorSummaryHtml(data("कमलेश दीक्षित"));
    expect(html).toContain("कमलेश दीक्षित");
  });

  it("renders a very long name without dropping it", () => {
    const long = "Kamleshwari ".repeat(6).trim();
    const html = buildDoctorSummaryHtml(data(long));
    expect(html).toContain(long);
  });

  it("escapes HTML-special characters in a name", () => {
    const html = buildDoctorSummaryHtml(data(`A <b>& "C"`));
    expect(html).toContain("A &lt;b&gt;&amp; &quot;C&quot;");
    expect(html).not.toContain("<b>&");
  });
});

describe("camera display — doctor PDF (negative: name is display-only)", () => {
  it("the name is NOT in the params or summary payload — only the header", () => {
    const d = data("Ramesh Kumar");
    // The structured data the summary/params are built from carries no name.
    expect(JSON.stringify(d.params)).not.toContain("Ramesh");
    expect(JSON.stringify(d.summary)).not.toContain("Ramesh");
    // It lives only on the dedicated header field.
    expect(d.patientName).toBe("Ramesh Kumar");
  });
});

describe("camera display — comparison view", () => {
  function report(id: string, patientName: string | null): CompareReportInput {
    return {
      id,
      report_date: id === "a" ? "2024-10-10" : "2024-06-10",
      created_at: "2024-10-11",
      patientName,
      params: [{ canonical: "Hemoglobin", category: "cbc", value: 13.5, unit: "g/dL", flag: "normal" }],
    };
  }

  it("distinguishes different people's reports by name in the column", () => {
    const cmp = buildComparison([report("a", "Kamlesh Dixit"), report("b", "Sunita Dixit")]);
    const names = cmp.columns.map((c) => c.patientName);
    expect(names).toContain("Kamlesh Dixit");
    expect(names).toContain("Sunita Dixit");
  });

  it("a column with no name has patientName = null (renders nothing)", () => {
    const cmp = buildComparison([report("a", null), report("b", "Sunita Dixit")]);
    const colA = cmp.columns.find((c) => c.id === "a");
    expect(colA!.patientName).toBeNull();
  });
});
