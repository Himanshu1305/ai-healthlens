/**
 * tests/session4-appointment-guide.test.ts — Session 4 Task 3. The deterministic
 * appointment guide: 4 sections, Section B names flagged params (or "all within
 * range"), Section C is the top 4 questions, Section D uses fired-rule nextTests.
 * Every string is T2-clean and non-prescriptive; it appears in the doctor PDF.
 */
import { describe, it, expect } from "vitest";
import {
  buildAppointmentGuide,
  APPOINTMENT_WHAT_TO_BRING,
} from "@/lib/results/appointment-guide";
import { buildDoctorSummaryData, buildDoctorSummaryHtml } from "@/lib/pdf/doctor-summary";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const QUESTIONS = ["Should I be worried about these results?", "Could my diet be a factor?", "What happens next?", "Is this reversible?", "extra"];

describe("Task 3 — appointment preparation guide", () => {
  it("Section A is the static what-to-bring list (4 items)", () => {
    const g = buildAppointmentGuide({ params: [], questions: [] });
    expect(g.whatToBring).toEqual([...APPOINTMENT_WHAT_TO_BRING]);
    expect(g.whatToBring.length).toBe(4);
  });

  it("Section B names the flagged parameters", () => {
    const g = buildAppointmentGuide({
      params: [
        { canonical: "Hemoglobin", flag: "low" },
        { canonical: "MCV", flag: "high" },
        { canonical: "TSH", flag: "normal" },
      ],
      questions: QUESTIONS,
    });
    expect(g.flaggedNames).toEqual(["Hemoglobin", "MCV"]);
    expect(g.whatToTell[0]).toContain("Hemoglobin, MCV");
    expect(g.whatToTell.join(" ")).toMatch(/unwell recently/);
  });

  it("edge: all params normal → Section B says all within range", () => {
    const g = buildAppointmentGuide({
      params: [{ canonical: "Hemoglobin", flag: "normal" }],
      questions: QUESTIONS,
    });
    expect(g.flaggedNames).toHaveLength(0);
    expect(g.whatToTell[0].toLowerCase()).toContain("within your lab's range");
  });

  it("Section C shows the top 4 questions only", () => {
    const g = buildAppointmentGuide({ params: [], questions: QUESTIONS });
    expect(g.questions).toEqual(QUESTIONS.slice(0, 4));
  });

  it("Section D references nextTests from a fired combination rule", () => {
    // Hb low + MCV low + Ferritin low fires the iron-deficiency triad, which has
    // both a patternName and nextTests.
    const g = buildAppointmentGuide({
      params: [
        { canonical: "Hemoglobin", flag: "low" },
        { canonical: "MCV", flag: "low" },
        { canonical: "Ferritin", flag: "low" },
      ],
      questions: QUESTIONS,
    });
    expect(g.nextChecks.some((s) => /your doctor may want to check/i.test(s))).toBe(true);
  });

  it("edge: no combination rule fired → generic Section D", () => {
    const g = buildAppointmentGuide({ params: [{ canonical: "Sodium", flag: "high" }], questions: QUESTIONS });
    expect(g.nextChecks[0]).toMatch(/review your results alongside/i);
  });

  it("negative: every guide string is T2-clean and non-prescriptive", () => {
    const g = buildAppointmentGuide({
      params: [
        { canonical: "Hemoglobin", flag: "low" },
        { canonical: "MCV", flag: "low" },
        { canonical: "Ferritin", flag: "low" },
      ],
      questions: QUESTIONS,
    });
    const all = [...g.whatToBring, ...g.whatToTell, ...g.questions, ...g.nextChecks];
    for (const s of all) {
      expect(diagnosticInferenceViolations(s), s).toHaveLength(0);
      expect(predictionViolations(s), s).toHaveLength(0);
      expect(/\bstart taking\b|\byou should take\b/i.test(s), s).toBe(false);
      // No diagnosis framing ("you have <condition>"); "symptoms you have had" is fine.
      expect(/you have (a |an |the )?\w*(diabetes|an?emia|disease|cancer|deficiency)/i.test(s), s).toBe(false);
    }
  });

  it("the doctor PDF HTML includes the appointment guide sections", () => {
    const data = buildDoctorSummaryData({
      params: [
        { canonical: "Ferritin", value: 8, unit: "ng/mL", refLow: 30, refHigh: 300, hasRange: true, flag: "low" },
        { canonical: "Hemoglobin", value: 9, unit: "g/dL", refLow: 12, refHigh: 16, hasRange: true, flag: "low" },
      ],
      priorParams: [],
      questionGroups: [{ group: "about_this_result", questions: QUESTIONS }],
      reportDate: "2026-08-01",
      uploadDate: "2026-08-02",
      labName: "MedPlus",
      personName: null,
      generatedOn: "2026-09-10",
    });
    expect(data.appointmentGuide.flaggedNames).toContain("Ferritin");
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Prepare for your appointment");
    expect(html).toContain("What to bring");
    expect(html).toContain("What your doctor may check next");
  });
});
