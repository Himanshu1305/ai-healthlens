/**
 * content/parameters/time-family-context.ts — Session 4 Task 5.
 *
 * timeContext: how quickly a marker typically changes (sets realistic
 * expectations; never a prognosis about the reader's own future). familyContext:
 * whether family members might benefit from asking their doctor about testing
 * (never a genetic diagnosis, never "runs in your family"). Both cited; keyed by
 * canonical and merged in data.ts. Verbatim from the reviewed session spec.
 */
import type { CitationRef } from "@/content/parameters/types";

const BSH_2021: CitationRef = { body: "BSH", detail: "British Society for Haematology, iron deficiency anaemia", year: "2021" };
const BSH_2014: CitationRef = { body: "BSH", detail: "British Society for Haematology, cobalamin and folate disorders", year: "2014" };
const ICMR: CitationRef = { body: "ICMR", detail: "Indian Council of Medical Research vitamin D guidance", year: "2020" };
const ADA: CitationRef = { body: "ADA", detail: "American Diabetes Association, Standards of Care in Diabetes", year: "2024" };
const NCEP: CitationRef = { body: "NCEP ATP III", detail: "National Cholesterol Education Program, Adult Treatment Panel III" };
const ATA_2014: CitationRef = { body: "ATA", detail: "American Thyroid Association, treatment of hypothyroidism", year: "2014" };
const KDIGO: CitationRef = { body: "KDIGO", detail: "KDIGO CKD Evaluation and Management Guideline", year: "2024" };

export const TIME_CONTEXT: Record<string, { note: string; source: CitationRef }> = {
  Ferritin: { note: "Iron stores typically take 3-6 months to rebuild even with consistent dietary changes. [BSH, 2021]", source: BSH_2021 },
  "Vitamin D (25-OH)": { note: "Vitamin D levels typically take 2-3 months to respond meaningfully to increased sun exposure. [ICMR, 2020]", source: ICMR },
  "Vitamin B12": { note: "B12 levels can take several weeks to months to normalise depending on the cause. [BSH, 2014]", source: BSH_2014 },
  HbA1c: { note: "HbA1c reflects average blood sugar over roughly 3 months, so changes typically take at least 3 months to show up in the result. [ADA, 2024]", source: ADA },
  "LDL Cholesterol": { note: "Dietary changes typically take 4-6 weeks to show a meaningful effect on LDL. [NCEP ATP III]", source: NCEP },
  TSH: { note: "TSH can take 4-6 weeks to stabilise after a change in thyroid medication or a significant illness. [ATA, 2014]", source: ATA_2014 },
  Creatinine: { note: "Creatinine rises quickly with dehydration or illness and usually returns to baseline within days of recovery. [KDIGO, 2024]", source: KDIGO },
};

export const FAMILY_CONTEXT: Record<string, { note: string; source: CitationRef }> = {
  "Vitamin D (25-OH)": {
    note: "Vitamin D deficiency is very common in India across all age groups. If your result is low, family members — especially children and older adults — may benefit from asking their doctor about testing. [ICMR, 2020]",
    source: ICMR,
  },
  "Vitamin B12": {
    note: "B12 deficiency can run in families due to shared dietary patterns, particularly in vegetarian households. Family members with similar diets may benefit from asking their doctor about testing. [BSH, 2014]",
    source: BSH_2014,
  },
  TSH: {
    note: "Thyroid conditions can have a familial pattern. If your TSH is significantly outside range, it may be worth mentioning to close relatives so they can discuss testing with their own doctors. [ATA, 2014]",
    source: ATA_2014,
  },
  Ferritin: {
    note: "Low iron stores are particularly common in women of reproductive age. Female family members may benefit from asking their doctor about testing, especially if they experience fatigue. [BSH, 2021]",
    source: BSH_2021,
  },
  HbA1c: {
    note: "Type 2 diabetes has a strong familial component. If your HbA1c is above range, it may be worth encouraging close family members to discuss blood sugar testing with their doctor. [ADA, 2024]",
    source: ADA,
  },
};
