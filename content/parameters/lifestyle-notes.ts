/**
 * content/parameters/lifestyle-notes.ts — Session 3 Task 6.
 *
 * Evidence-backed lifestyle notes for the parameters where a named body genuinely
 * supports a lifestyle factor. Keyed by canonical name and merged in
 * content/parameters/data.ts (a per-fact value still wins). Deliberately NOT set
 * for thyroid, kidney or most CBC parameters, where lifestyle evidence is weak or
 * complex. Every note is factual and non-prescriptive — it names what a body cites,
 * never "you should take/do X". Holds the T2 line.
 */
import type { CitationRef } from "@/content/parameters/types";

const NCEP: CitationRef = {
  body: "NCEP ATP III",
  detail: "National Cholesterol Education Program, Adult Treatment Panel III",
  year: "2002",
};
const ADA: CitationRef = {
  body: "ADA",
  detail: "American Diabetes Association, Standards of Care in Diabetes",
  year: "2024",
};
const ICMR: CitationRef = {
  body: "ICMR",
  detail: "Indian Council of Medical Research, dietary guidelines for Indians",
  year: "2024",
};
const ACR: CitationRef = {
  body: "ACR",
  detail: "American College of Rheumatology, Guideline for the Management of Gout (lifestyle measures)",
  year: "2020",
};

export const LIFESTYLE_NOTES: Record<string, { note: string; source: CitationRef }> = {
  "LDL Cholesterol": {
    note: "Regular aerobic activity is cited by NCEP ATP III as one of the most effective lifestyle factors for LDL levels. Even 30 minutes of brisk walking on most days is considered meaningful.",
    source: NCEP,
  },
  "HDL Cholesterol": {
    note: "Aerobic exercise is one of the few lifestyle factors with consistent evidence for raising HDL, according to NCEP ATP III.",
    source: NCEP,
  },
  Triglycerides: {
    note: "Reducing refined carbohydrates and sugars, and increasing physical activity, are cited by NCEP ATP III as first-line lifestyle approaches for elevated triglycerides.",
    source: NCEP,
  },
  "Non-HDL Cholesterol": {
    note: "As with LDL, regular aerobic exercise is cited by NCEP ATP III as one of the most effective lifestyle factors for non-HDL cholesterol.",
    source: NCEP,
  },
  HbA1c: {
    note: "Walking after meals is cited by the ADA as one of the most practical lifestyle approaches for blood sugar management.",
    source: ADA,
  },
  "Fasting Glucose": {
    note: "The ADA cites 150 minutes of moderate aerobic activity per week as a meaningful lifestyle factor for blood sugar.",
    source: ADA,
  },
  "Vitamin D (25-OH)": {
    note: "Spending 15–20 minutes in midday sunlight on most days, with arms and legs exposed, is cited by ICMR as supporting vitamin D levels. This is especially relevant in India, where deficiency is common despite abundant sunshine.",
    source: ICMR,
  },
  "Uric Acid": {
    note: "Staying well-hydrated is consistently cited as supporting healthy uric acid levels. Reducing red meat and alcohol intake is also cited by relevant guidelines.",
    source: ACR,
  },
};
