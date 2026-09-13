/**
 * tests/night1-task3-method.test.ts — NIGHT1B Task 3 (preserve the Method column).
 * The assay method is captured verbatim, displayed as secondary metadata, and
 * NEVER invented or carried over from another parameter.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildResultsView, type DbReportParameter } from "@/lib/results/build";
import { buildDoctorSummaryData, buildDoctorSummaryHtml, type DoctorSummaryParamInput } from "@/lib/pdf/doctor-summary";

const root = fileURLToPath(new URL("..", import.meta.url));

const row = (over: Partial<DbReportParameter>): DbReportParameter => ({
  parameter_id: null, raw_name: "Creatinine", value: 0.9, canonical_value: 0.9, unit: "mg/dL",
  ref_low: 0.6, ref_high: 1.2, ref_source: "printed_range", ref_text: null, flag: "normal",
  quality_flags: [], parameters: null, ...over,
});

const pdfParam = (over: Partial<DoctorSummaryParamInput> & { canonical: string }): DoctorSummaryParamInput => ({
  value: 1, unit: "u", refLow: 0, refHigh: 10, hasRange: true, flag: "high", ...over,
});

describe("Task 3 — preserve the Method column", () => {
  it("POSITIVE: method is captured on the display model when present", () => {
    const p = buildResultsView([row({ method: "HPLC (NGSP certified)" })], null).params[0];
    expect(p.method).toBe("HPLC (NGSP certified)");
  });

  it("POSITIVE: the card renders method only when present (source check)", () => {
    const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");
    expect(card).toMatch(/data-testid="param-method"/);
    expect(card).toMatch(/\{p\.method &&/); // gated on presence
  });

  it("POSITIVE: the doctor PDF shows method under the test name when present", () => {
    const data = buildDoctorSummaryData({
      params: [pdfParam({ canonical: "TSH", value: 6, unit: "mIU/L", flag: "high", method: "CMIA" })],
      priorParams: [], questionGroups: [], reportDate: "2026-08-01", uploadDate: "2026-08-02",
      labName: "MedPlus", personName: null, generatedOn: "2026-09-12",
    });
    expect(data.params[0].method).toBe("CMIA");
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Method: CMIA");
  });

  it("NEGATIVE: absent method renders nothing — no placeholder, no 'N/A', no guess", () => {
    const p = buildResultsView([row({ method: null })], null).params[0];
    expect(p.method).toBeNull();
    const data = buildDoctorSummaryData({
      params: [pdfParam({ canonical: "TSH", value: 6, unit: "mIU/L", flag: "high" })], // no method
      priorParams: [], questionGroups: [], reportDate: "2026-08-01", uploadDate: "2026-08-02",
      labName: "MedPlus", personName: null, generatedOn: "2026-09-12",
    });
    const html = buildDoctorSummaryHtml(data);
    expect(html).not.toContain("Method:");
    expect(html).not.toContain("N/A");
  });

  it("NEGATIVE: a method is never carried over from a different parameter", () => {
    const view = buildResultsView(
      [row({ raw_name: "Creatinine", method: "Enzymatic" }), row({ raw_name: "Urea", value: 19, method: null })],
      null,
    );
    const byName = Object.fromEntries(view.params.map((p) => [p.rawName, p.method]));
    expect(byName["Creatinine"]).toBe("Enzymatic");
    expect(byName["Urea"]).toBeNull(); // did not inherit Creatinine's method
  });

  it("EDGE: blank / whitespace method normalises to null (not an empty label)", () => {
    expect(buildResultsView([row({ method: "" })], null).params[0].method).toBeNull();
    expect(buildResultsView([row({ method: "   " })], null).params[0].method).toBeNull();
  });

  it("EDGE: long method + special characters survive verbatim", () => {
    const m = "NADH w/o P-5'-P (IFCC, 37°C) — Accelerator Selective Detergent";
    const p = buildResultsView([row({ method: m })], null).params[0];
    expect(p.method).toBe(m);
  });

  it("EDGE: present for some params in a report but not others", () => {
    const view = buildResultsView(
      [row({ raw_name: "Creatinine", method: "Enzymatic" }), row({ raw_name: "Sodium", value: 140, method: null })],
      null,
    );
    expect(view.params.find((p) => p.rawName === "Creatinine")!.method).toBe("Enzymatic");
    expect(view.params.find((p) => p.rawName === "Sodium")!.method).toBeNull();
  });
});
