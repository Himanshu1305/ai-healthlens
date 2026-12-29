/**
 * tests/night5-doctor-pdf-hindi.test.ts — NIGHT5 Task 4. The doctor PDF renders its
 * headings / flag words / triage / framing in the reader's language (Hindi) while
 * parameter names, values, units and ranges stay English. Reuses the Night-4
 * locales/hi.json translation infrastructure — no new translation system.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE. Includes the mandatory T2 gate on the Hindi
 * PDF strings.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  statusWord,
  changeClassLabel,
  pdfLabelsFromMessages,
  EN_PDF_LABELS,
  buildDoctorSummaryData,
} from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const DEV = /[ऀ-ॿ]/;
const hiPdf = (hi as Record<string, Record<string, string>>).pdf;
const hiLabels = { ...pdfLabelsFromMessages("hi", (k: string) => hiPdf[k]), triageText: (hi as Record<string, Record<string, string>>).results.triageTimely };

function sampleData() {
  return buildDoctorSummaryData({
    params: [
      { canonical: "Hemoglobin", value: 10.2, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "low" },
      { canonical: "TSH", value: 3.1, unit: "uIU/mL", refLow: 0.4, refHigh: 4.0, hasRange: true, flag: "normal" },
    ],
    priorParams: [],
    questionGroups: [{ group: "about_this_result", questions: ["What does my Hemoglobin mean for me?"] }],
    reportDate: "2026-09-10", uploadDate: "2026-09-10", labName: "Apollo", personName: null,
    patientName: null, patientAge: "40-49", patientSex: "F", generatedOn: "2026-09-14",
  });
}

describe("NIGHT5 Task 4 — doctor PDF Hindi labels", () => {
  it("POSITIVE: en.json and hi.json expose a parity 'pdf' namespace", () => {
    const enPdf = (en as Record<string, Record<string, string>>).pdf;
    expect(enPdf).toBeTruthy();
    expect(Object.keys(hiPdf).sort()).toEqual(Object.keys(enPdf).sort());
  });

  it("POSITIVE: flag words + change labels localise to Hindi via labels", () => {
    expect(statusWord("low", hiLabels)).toBe("कम");
    expect(statusWord("high", hiLabels)).toBe("ज़्यादा");
    expect(statusWord("normal", hiLabels)).toBe("नॉर्मल रेंज में");
    expect(changeClassLabel("worsened", hiLabels)).toBe("बिगड़ा");
    for (const w of [statusWord("low", hiLabels), changeClassLabel("new", hiLabels)]) {
      expect(DEV.test(w)).toBe(true);
    }
  });

  it("POSITIVE: the Hindi PDF renders to valid bytes and differs from the English PDF", async () => {
    const data = sampleData();
    const enBytes = await renderDoctorSummaryPdf(data);
    const hiBytes = await renderDoctorSummaryPdf(data, hiLabels);
    // both are real PDFs (%PDF- magic)
    for (const b of [enBytes, hiBytes]) {
      expect(b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46).toBe(true);
    }
    // language changed the document
    expect(Buffer.from(hiBytes).equals(Buffer.from(enBytes))).toBe(false);
  });

  it("NEGATIVE: English flag words are byte-identical to the previous hardcoded strings", () => {
    expect(statusWord("critical_high")).toBe("Critical – high");
    expect(statusWord("low")).toBe("Low");
    expect(statusWord("normal")).toBe("Within range");
    expect(statusWord("unparsed")).toBe("Not compared");
    expect(changeClassLabel("resolved")).toBe("Resolved");
  });

  it("NEGATIVE: parameter names/values are never in the label set (stay English data)", () => {
    // the pdf label namespace carries only UI chrome — no canonical parameter names
    const values = Object.values(hiPdf).join(" ");
    for (const name of ["Hemoglobin", "TSH", "HbA1c", "हीमोग्लोबिन"]) {
      expect(values.includes(name)).toBe(false);
    }
  });

  it("EDGE: default labels (no lang) render the English PDF path", async () => {
    expect(EN_PDF_LABELS.lang).toBe("en");
    const bytes = await renderDoctorSummaryPdf(sampleData());
    expect(bytes[0] === 0x25).toBe(true);
  });

  it("T2 GATE: every Hindi PDF string is diagnostic- and prediction-clean", () => {
    let checked = 0;
    for (const [k, v] of Object.entries(hiPdf)) {
      checked++;
      expect(diagnosticInferenceViolations(v), k).toHaveLength(0);
      expect(predictionViolations(v), k).toHaveLength(0);
      expect(v.includes("इसका मतलब है कि आपको"), k).toBe(false);
    }
    expect(checked).toBe(Object.keys(hiPdf).length);
  });

  it("wiring: the route resolves rmr_lang_pref and passes localised labels", () => {
    const route = readFileSync(join(root, "app/api/reports/[id]/doctor-summary/route.ts"), "utf8");
    expect(route).toContain("rmr_lang_pref");
    expect(route).toContain("pdfLabelsFromMessages");
    expect(route).toContain("renderDoctorSummaryPdf(data, labels)");
  });
});
