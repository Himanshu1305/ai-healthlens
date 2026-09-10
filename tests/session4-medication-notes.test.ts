/**
 * tests/session4-medication-notes.test.ts — Session 4 Task 4. medicationNote on
 * the 10 intended parameters, cited, T2-clean and non-prescriptive; absent
 * elsewhere; carried into the doctor PDF.
 */
import { describe, it, expect } from "vitest";
import { getParameterPage } from "@/content/parameters/data";
import { MEDICATION_NOTES } from "@/content/parameters/medication-notes";
import { buildDoctorSummaryData, buildDoctorSummaryHtml } from "@/lib/pdf/doctor-summary";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const WITH_NOTE: Array<[string, string]> = [
  ["tsh", "ATA"], ["vitamin-b12", "ADA"], ["creatinine", "KDIGO"], ["alt-sgpt", "AASLD"],
  ["ast-sgot", "AASLD"], ["ferritin", "BSH"], ["egfr", "KDIGO"], ["uric-acid", "BSH"],
  ["vitamin-d-25-oh", "ICMR"], ["hba1c", "ADA"],
];

describe("Task 4 — medication and supplement interference notes", () => {
  it("all 10 parameters carry a medicationNote citing the expected body", () => {
    for (const [slug, body] of WITH_NOTE) {
      const p = getParameterPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.medicationNote, slug).toBeTruthy();
      expect(p!.medicationNote!, slug).toContain(body);
      expect(p!.medicationSource?.body, slug).toBe(body);
    }
  });

  it("positive: TSH cites ATA and mentions biotin; creatinine cites KDIGO", () => {
    expect(getParameterPage("tsh")!.medicationNote).toMatch(/biotin/i);
    expect(getParameterPage("tsh")!.medicationNote).toContain("[ATA, 2019]");
    expect(getParameterPage("creatinine")!.medicationNote).toContain("[KDIGO, 2024]");
  });

  it("negative: absent on parameters not in the list", () => {
    for (const slug of ["hemoglobin", "mcv", "calcium", "sodium"]) {
      expect(getParameterPage(slug)?.medicationNote, slug).toBeUndefined();
    }
  });

  it("negative: every medicationNote is T2-clean", () => {
    for (const [canonical, { note }] of Object.entries(MEDICATION_NOTES)) {
      expect(diagnosticInferenceViolations(note), canonical).toHaveLength(0);
      expect(predictionViolations(note), canonical).toHaveLength(0);
      expect(note.toLowerCase(), canonical).not.toMatch(/you should (take|stop)/);
    }
  });

  it("the doctor PDF includes the medicationNote for a parameter that has one", () => {
    const data = buildDoctorSummaryData({
      params: [{ canonical: "TSH", value: 6, unit: "mIU/L", refLow: 0.4, refHigh: 4, hasRange: true, flag: "high" }],
      priorParams: [],
      questionGroups: [],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "MedPlus",
      personName: null,
      generatedOn: "2026-09-10",
    });
    expect(data.factorNotes.some((n) => n.name === "TSH")).toBe(true);
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Factors that can affect these tests");
    expect(html).toMatch(/biotin/i);
  });
});
