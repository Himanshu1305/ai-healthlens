/**
 * content/parameters/medication-notes.ts — Session 4 Task 4.
 *
 * "Factors that can affect this test": medications, supplements and timing that
 * can move a result, keyed by canonical name and merged in data.ts. Educational
 * and NON-PRESCRIPTIVE — it names the interfering agent so a reader can MENTION it
 * to their doctor, never tells anyone to start/stop anything. Cited. Strings are
 * verbatim from the reviewed session spec (T2-verified). Naming an interfering
 * medication here is the point; the file is exempted from the blunt T7 drug-name
 * grep in verify-content (see scanDrugsAndDosages) precisely for this reason.
 */
import type { CitationRef } from "@/content/parameters/types";

const ATA_2019: CitationRef = { body: "ATA", detail: "American Thyroid Association guidance on biotin interference", year: "2019" };
const ADA: CitationRef = { body: "ADA", detail: "American Diabetes Association, Standards of Care in Diabetes", year: "2024" };
const KDIGO: CitationRef = { body: "KDIGO", detail: "KDIGO CKD Evaluation and Management Guideline", year: "2024" };
const AASLD: CitationRef = { body: "AASLD", detail: "AASLD guidance on evaluation of abnormal liver tests", year: "2023" };
const BSH_2021: CitationRef = { body: "BSH", detail: "British Society for Haematology, iron deficiency anaemia", year: "2021" };
const ICMR: CitationRef = { body: "ICMR", detail: "Indian Council of Medical Research vitamin D guidance", year: "2020" };
const BSH_GOUT: CitationRef = { body: "BSH", detail: "British Society for Haematology / relevant gout guidelines" };

export const MEDICATION_NOTES: Record<string, { note: string; source: CitationRef }> = {
  TSH: {
    note: "Biotin (vitamin B7) supplements can cause falsely low TSH results in some tests. High-dose biotin is found in many hair and nail supplements. Your doctor may ask you to stop biotin for 2 days before retesting. [ATA, 2019]",
    source: ATA_2019,
  },
  "Vitamin B12": {
    note: "Metformin, commonly used for diabetes and PCOS, can lower vitamin B12 levels over time. If you take metformin, mention it to your doctor when discussing this result. [ADA, 2024]",
    source: ADA,
  },
  Creatinine: {
    note: "Strenuous exercise in the 24 hours before your test, dehydration, and a very high protein meal can temporarily raise creatinine. If any of these apply, your doctor may suggest retesting. [KDIGO, 2024]",
    source: KDIGO,
  },
  "ALT (SGPT)": {
    note: "Intense exercise in the 24-48 hours before your test can raise ALT. Certain medications including statins, paracetamol and herbal supplements can also affect this result. [AASLD, 2023]",
    source: AASLD,
  },
  "AST (SGOT)": {
    note: "Exercise, muscle injury and certain medications can raise AST. Unlike ALT, AST is also found in muscle, so it is less specific to the liver. [AASLD, 2023]",
    source: AASLD,
  },
  Ferritin: {
    note: "Ferritin rises during infections and inflammation, which can mask low iron stores. If you were unwell recently, your doctor may want to retest once you have recovered. [BSH, 2021]",
    source: BSH_2021,
  },
  eGFR: {
    note: "eGFR is calculated from creatinine, age and sex. It can be temporarily lower after strenuous exercise, dehydration or a high-protein meal. Certain medications including NSAIDs and some antibiotics can affect kidney markers. [KDIGO, 2024]",
    source: KDIGO,
  },
  "Uric Acid": {
    note: "Diuretics (water tablets), low-dose aspirin and certain other medications can raise uric acid. High purine foods (red meat, shellfish) and alcohol also affect this result. [BSH guidelines]",
    source: BSH_GOUT,
  },
  "Vitamin D (25-OH)": {
    note: "Vitamin D results can vary by season and time of day. Results taken in winter or early morning tend to be lower. Some laboratories use different assay methods which can give slightly different readings. [ICMR, 2020]",
    source: ICMR,
  },
  HbA1c: {
    note: "HbA1c can be falsely low in certain anaemias and falsely high in iron deficiency. If your haemoglobin is also outside range, your doctor may interpret your HbA1c with this in mind. [ADA, 2024]",
    source: ADA,
  },
};
