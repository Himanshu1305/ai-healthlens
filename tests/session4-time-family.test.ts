/**
 * tests/session4-time-family.test.ts — Session 4 Task 5. timeContext on 7
 * parameters and familyContext on 5, cited, T2-clean, no prognosis, no genetic
 * diagnosis; carried into the doctor PDF.
 */
import { describe, it, expect } from "vitest";
import { getParameterPage } from "@/content/parameters/data";
import { TIME_CONTEXT, FAMILY_CONTEXT } from "@/content/parameters/time-family-context";
import { buildDoctorSummaryData } from "@/lib/pdf/doctor-summary";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const TIME_SLUGS = ["ferritin", "vitamin-d-25-oh", "vitamin-b12", "hba1c", "ldl-cholesterol", "tsh", "creatinine"];
const FAMILY_SLUGS = ["vitamin-d-25-oh", "vitamin-b12", "tsh", "ferritin", "hba1c"];

describe("Task 5 — time context + family context", () => {
  it("timeContext on the 7 intended parameters with a source", () => {
    for (const slug of TIME_SLUGS) {
      const p = getParameterPage(slug)!;
      expect(p.timeContext, slug).toBeTruthy();
      expect(p.timeContextSource?.body, slug).toBeTruthy();
    }
  });

  it("familyContext on the 5 intended parameters with a source", () => {
    for (const slug of FAMILY_SLUGS) {
      const p = getParameterPage(slug)!;
      expect(p.familyContext, slug).toBeTruthy();
      expect(p.familyContextSource?.body, slug).toBeTruthy();
    }
  });

  it("positive: ferritin timeContext (3-6 months, BSH); vitamin D familyContext (ICMR)", () => {
    expect(getParameterPage("ferritin")!.timeContext).toMatch(/3-6 months/);
    expect(getParameterPage("ferritin")!.timeContext).toContain("[BSH, 2021]");
    expect(getParameterPage("vitamin-d-25-oh")!.familyContext).toContain("[ICMR, 2020]");
  });

  it("negative: absent on parameters not in the lists", () => {
    expect(getParameterPage("hemoglobin")?.timeContext).toBeUndefined();
    expect(getParameterPage("mcv")?.familyContext).toBeUndefined();
  });

  it("negative: no prognosis, no genetic diagnosis, T2-clean", () => {
    const all = [...Object.values(TIME_CONTEXT), ...Object.values(FAMILY_CONTEXT)].map((x) => x.note);
    for (const note of all) {
      expect(diagnosticInferenceViolations(note), note).toHaveLength(0);
      expect(predictionViolations(note), note).toHaveLength(0);
      expect(note.toLowerCase(), note).not.toContain("your result will improve");
      expect(note.toLowerCase(), note).not.toContain("runs in your family");
      expect(note.toLowerCase(), note).not.toContain("you have a genetic");
    }
  });

  it("the doctor PDF carries timeContext and familyContext for ferritin", () => {
    const data = buildDoctorSummaryData({
      params: [{ canonical: "Ferritin", value: 8, unit: "ng/mL", refLow: 30, refHigh: 300, hasRange: true, flag: "low" }],
      priorParams: [],
      questionGroups: [],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "MedPlus",
      personName: null,
      generatedOn: "2026-09-10",
    });
    expect(data.timeNotes.some((n) => n.name === "Ferritin")).toBe(true);
    expect(data.familyNotes.some((n) => n.name === "Ferritin")).toBe(true);
  });
});
