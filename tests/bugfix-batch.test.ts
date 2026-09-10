/**
 * tests/bugfix-batch.test.ts — the BUGFIX session (fixes 1-13). One describe per
 * fix; each asserts the fix and guards against the regression it targets. Extended
 * as each fix lands so the suite is the green baseline for the session.
 */
import { describe, it, expect } from "vitest";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  formatAgeBand,
  titleCase,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const param = (
  over: Partial<DoctorSummaryParamInput> & { canonical: string; value: number; flag: string },
): DoctorSummaryParamInput => ({ unit: "u", refLow: 0, refHigh: 10, hasRange: true, ...over });

const baseInput = (extra: Partial<Parameters<typeof buildDoctorSummaryData>[0]> = {}) => ({
  params: [param({ canonical: "HbA1c", value: 6.9, unit: "%", flag: "high", refLow: 4, refHigh: 5.6 })],
  priorParams: [],
  questionGroups: [],
  reportDate: "2026-08-01",
  uploadDate: "2026-08-02",
  labName: "Acme Labs",
  personName: null,
  generatedOn: "2026-09-10",
  ...extra,
});

describe("fix-1 — named bands marked with the reader's value", () => {
  it("places HbA1c 6.9% on the Diabetes band", () => {
    const bands = parseDisplayBands("Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5");
    expect(bands.map((b) => b.label)).toEqual(["Normal", "Prediabetes", "Diabetes"]);
    expect(bandIndexForValue(bands, 6.9)).toBe(2);
  });

  it("PDF shows the full named-band table for a flagged multi-band param", () => {
    const data = buildDoctorSummaryData(
      baseInput({
        params: [
          param({
            canonical: "HbA1c",
            value: 6.9,
            unit: "%",
            flag: "high",
            refLow: 4,
            refHigh: 5.6,
            refText: "Normal: <5.7 Prediabetes: 5.7-6.4 Diabetes: >=6.5",
          }),
        ],
      }),
    );
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Prediabetes");
    expect(html).toContain("Diabetes");
  });
});

describe("fix-2 — patient age + sex in the PDF header (display fix, banded age)", () => {
  it("formatAgeBand + titleCase normalise for display", () => {
    expect(formatAgeBand("40-49")).toBe("40–49 years");
    expect(formatAgeBand("under 18")).toBe("under 18 years");
    expect(titleCase("male")).toBe("Male");
  });

  it("age band + sex render in the header when present", () => {
    const data = buildDoctorSummaryData(baseInput({ patientAge: "40-49", patientSex: "male" }));
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Age: 40–49 years");
    expect(html).toContain("Sex: Male");
  });

  it("no demographics → no age/sex lines (never invented)", () => {
    const data = buildDoctorSummaryData(baseInput());
    const html = buildDoctorSummaryHtml(data);
    expect(html).not.toContain("Age:");
    expect(html).not.toContain("Sex:");
  });
});

describe("BUGFIX — new display strings stay behind the T2 line", () => {
  it("age/band display strings carry no diagnostic/prediction language", () => {
    for (const s of ["40–49 years", "Prediabetes", "Diabetes", "↑ Your result"]) {
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
    }
  });
});
