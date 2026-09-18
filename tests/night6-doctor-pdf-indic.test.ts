/**
 * tests/night6-doctor-pdf-indic.test.ts — NIGHT6 Task 3. The doctor PDF renders its
 * headings / flag words / triage / framing in Telugu, Tamil and Kannada (the same
 * `pdf` namespace + pdfLabelsFromMessages infrastructure as Hindi, Night 5), with
 * the script's Noto font embedded, while parameter names, values, units and ranges
 * stay English (drawn in Helvetica — these Noto fonts carry no Latin).
 *
 * Labelled POSITIVE / NEGATIVE / EDGE, plus the T2 gate on every new PDF string.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PDFDocument, PDFDict, PDFName } from "pdf-lib";
import {
  statusWord,
  changeClassLabel,
  pdfLabelsFromMessages,
  buildDoctorSummaryData,
  PDF_LOCALES,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import { extractPdfText } from "../supabase/functions/_shared/pdf-text";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import te from "@/locales/te.json";
import ta from "@/locales/ta.json";
import kn from "@/locales/kn.json";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

type Msgs = Record<string, Record<string, string>>;
const root = fileURLToPath(new URL("..", import.meta.url));
const LANGS = {
  te: { msgs: te as unknown as Msgs, script: /[ఀ-౿]/, font: "NotoSansTelugu" },
  ta: { msgs: ta as unknown as Msgs, script: /[஀-௿]/, font: "NotoSansTamil" },
  kn: { msgs: kn as unknown as Msgs, script: /[ಀ-೿]/, font: "NotoSansKannada" },
} as const;
type Lang = keyof typeof LANGS;
const enPdf = (en as unknown as Msgs).pdf;

function labelsFor(lang: Lang | "hi", level: "triageTimely" | "triageAllClear" = "triageTimely") {
  const msgs = lang === "hi" ? (hi as unknown as Msgs) : LANGS[lang].msgs;
  return { ...pdfLabelsFromMessages(lang, (k: string) => msgs.pdf[k]), triageText: msgs.results[level] } as Record<string, string> & { lang: string };
}

const FLAGGED: DoctorSummaryParamInput[] = [
  { canonical: "Hemoglobin", value: 10.2, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "low" },
  { canonical: "TSH", value: 3.1, unit: "uIU/mL", refLow: 0.4, refHigh: 4.0, hasRange: true, flag: "normal" },
];
const ALL_NORMAL: DoctorSummaryParamInput[] = [
  { canonical: "Hemoglobin", value: 14.2, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "normal" },
  { canonical: "Fasting Glucose", value: 88, unit: "mg/dL", refLow: 70, refHigh: 100, hasRange: true, flag: "normal" },
];

function data(params: DoctorSummaryParamInput[]) {
  return buildDoctorSummaryData({
    params,
    priorParams: [],
    questionGroups: [{ group: "about_this_result", questions: ["What does my Hemoglobin mean for me?"] }],
    reportDate: "2026-09-10", uploadDate: "2026-09-10", labName: "Apollo", personName: null,
    patientName: null, patientAge: "40-49", patientSex: "F", generatedOn: "2026-09-18",
  });
}

/** Every embedded font's BaseFont name (object streams are compressed, so parse). */
async function baseFonts(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes);
  const names: string[] = [];
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict) {
      const bf = obj.get(PDFName.of("BaseFont"));
      if (bf) names.push(bf.toString());
    }
  }
  return names;
}

const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;

describe("NIGHT6 Task 3 — POSITIVE: te / ta / kn doctor PDF", () => {
  it("te/ta/kn.json each expose a `pdf` namespace with exact key parity to en.json", () => {
    for (const lang of Object.keys(LANGS) as Lang[]) {
      const ns = LANGS[lang].msgs.pdf;
      expect(ns, lang).toBeTruthy();
      expect(Object.keys(ns).sort(), lang).toEqual(Object.keys(enPdf).sort());
    }
  });

  it("PDF_LOCALES = hi + te + ta + kn; the route gates on it", () => {
    expect([...PDF_LOCALES].sort()).toEqual(["hi", "kn", "ta", "te"]);
    const route = readFileSync(join(root, "app/api/reports/[id]/doctor-summary/route.ts"), "utf8");
    expect(route).toContain("PDF_LOCALES.has(localePref)");
    expect(route).toContain("renderDoctorSummaryPdf(data, labels)");
  });

  for (const lang of Object.keys(LANGS) as Lang[]) {
    it(`${lang}: headings, flag words + change labels are in the native script`, () => {
      const L = labelsFor(lang);
      const { script } = LANGS[lang];
      for (const k of ["readingOfReport", "valuesWorthDiscussing", "appointment", "allResults", "part1Framing", "triageText"]) {
        expect(script.test(L[k]), `${lang}.${k}`).toBe(true);
      }
      for (const w of [statusWord("low", L), statusWord("high", L), statusWord("normal", L), changeClassLabel("worsened", L)]) {
        expect(script.test(w), `${lang} "${w}"`).toBe(true);
      }
    });

    it(`${lang}: renders a valid PDF embedding ${LANGS[lang].font} + Helvetica, English parameter names intact`, async () => {
      const bytes = await renderDoctorSummaryPdf(data(FLAGGED), labelsFor(lang));
      expect(isPdf(bytes)).toBe(true);
      const fonts = await baseFonts(bytes);
      expect(fonts.some((f) => f.includes(LANGS[lang].font)), fonts.join(",")).toBe(true);
      expect(fonts.some((f) => f.includes("Helvetica")), fonts.join(",")).toBe(true);
      // Parameter names / units / values are Helvetica runs → extract as English.
      const { rawText } = await extractPdfText(bytes);
      const flat = rawText.replace(/\s+/g, "");
      for (const s of ["Hemoglobin", "TSH", "g/dL", "10.2"]) expect(flat, s).toContain(s);
    });
  }
});

describe("NIGHT6 Task 3 — NEGATIVE", () => {
  it("English PDF (no language preference) embeds no Noto font and keeps the English headings", async () => {
    const bytes = await renderDoctorSummaryPdf(data(FLAGGED));
    const fonts = await baseFonts(bytes);
    expect(fonts.some((f) => /Noto/.test(f)), fonts.join(",")).toBe(false);
    const flat = (await extractPdfText(bytes)).rawText.replace(/\s+/g, "");
    for (const s of ["Valuesworthdiscussing", "Preparefor", "Hemoglobin"]) expect(flat).toContain(s);
  });

  it("Hindi PDF unchanged: Noto Sans Devanagari only (no Helvetica, no te/ta/kn font)", async () => {
    const bytes = await renderDoctorSummaryPdf(data(FLAGGED), labelsFor("hi"));
    const fonts = await baseFonts(bytes);
    expect(fonts.some((f) => f.includes("NotoSansDevanagari")), fonts.join(",")).toBe(true);
    expect(fonts.some((f) => /Telugu|Tamil|Kannada|Helvetica/.test(f)), fonts.join(",")).toBe(false);
  });

  it("an unsupported preference (e.g. 'fr', 'ml') is not a PDF locale → English", () => {
    for (const code of ["fr", "ml", "bn", "ar", "es", "pt", "en", ""]) expect(PDF_LOCALES.has(code), code).toBe(false);
  });

  it("the pdf namespaces carry UI chrome only — never a parameter name", () => {
    for (const lang of Object.keys(LANGS) as Lang[]) {
      const values = Object.values(LANGS[lang].msgs.pdf).join(" ");
      for (const name of ["Hemoglobin", "TSH", "HbA1c", "Creatinine"]) expect(values.includes(name), `${lang} ${name}`).toBe(false);
    }
  });
});

describe("NIGHT6 Task 3 — EDGE", () => {
  for (const lang of Object.keys(LANGS) as Lang[]) {
    it(`${lang}: zero flagged parameters → no crash, valid PDF, all-clear triage in script`, async () => {
      const L = labelsFor(lang, "triageAllClear");
      const bytes = await renderDoctorSummaryPdf(data(ALL_NORMAL), L);
      expect(isPdf(bytes)).toBe(true);
      expect(LANGS[lang].script.test(L.triageText)).toBe(true);
    });
  }

  for (const lang of Object.keys(LANGS) as Lang[]) {
    it(`${lang}: EVERY string in locales/${lang}.json shapes + renders (fontkit NULL-anchor guard)`, async () => {
      // Before the guard, 46 of 311 te.json strings threw "reading 'xCoordinate'".
      const all: string[] = [];
      (function walk(o: unknown) {
        for (const v of Object.values(o as Record<string, unknown>)) {
          if (typeof v === "string") all.push(v);
          else walk(v);
        }
      })(LANGS[lang].msgs);
      const L = { ...labelsFor(lang), part1Framing: all.join(" ") };
      const bytes = await renderDoctorSummaryPdf(data(FLAGGED), L);
      expect(isPdf(bytes)).toBe(true);
      expect(all.length).toBeGreaterThan(250);
    });
  }

  it("te: an empty report (no parameters at all) still renders", async () => {
    const bytes = await renderDoctorSummaryPdf(data([]), labelsFor("te"));
    expect(isPdf(bytes)).toBe(true);
  });

  it("te: a long Telugu framing line wraps across the page width without throwing", async () => {
    const L = { ...labelsFor("te"), part1Framing: labelsFor("te").part1Framing.repeat(6) };
    const bytes = await renderDoctorSummaryPdf(data(FLAGGED), L);
    expect(isPdf(bytes)).toBe(true);
  });
});

describe("NIGHT6 Task 3 — T2 gate (every te/ta/kn PDF string)", () => {
  it("diagnostic- and prediction-clean", () => {
    let checked = 0;
    for (const lang of Object.keys(LANGS) as Lang[]) {
      for (const [k, v] of Object.entries(LANGS[lang].msgs.pdf)) {
        expect(diagnosticInferenceViolations(v), `${lang}.${k}`).toHaveLength(0);
        expect(predictionViolations(v), `${lang}.${k}`).toHaveLength(0);
        checked++;
      }
    }
    expect(checked).toBe(3 * Object.keys(enPdf).length);
  });
});
