/**
 * lib/questions/combinations.ts — clinically related parameter pairings that are
 * commonly discussed TOGETHER. Each rule carries a citation for WHY the pairing
 * is read together. A rule only fires when EVERY listed parameter is present and
 * matches its flag pattern — the deterministic engine (generate.ts) then asks the
 * combined question, naming the user's real numbers.
 *
 * These are conversation prompts for a doctor, never a diagnosis.
 */
import type { Source } from "@/content/parameters/types";

export type FlagPattern = "low" | "high" | "flagged" | "normal";

export interface RuleParam {
  canonical: string;
  pattern: FlagPattern;
}

export interface ComboValue {
  value: number;
  unit: string;
}

export interface CombinationRule {
  id: string;
  /** All must be present and match their pattern for the rule to fire. */
  params: RuleParam[];
  /** Builds the question, naming the user's real values (order matches params). */
  question: (vals: ComboValue[]) => string;
  source: Source;
}

const fmt = (v: ComboValue) => `${v.value} ${v.unit}`.trim();

export const COMBINATION_RULES: CombinationRule[] = [
  {
    id: "b12-mcv",
    params: [
      { canonical: "Vitamin B12", pattern: "low" },
      { canonical: "MCV", pattern: "high" },
    ],
    question: ([b12, mcv]) =>
      `My vitamin B12 is low at ${fmt(b12)} and my red cells are larger than usual (MCV ${fmt(mcv)}) — could these be linked, and what would you suggest?`,
    source: {
      body: "BSH",
      detail:
        "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
  },
  {
    id: "ferritin-hb",
    params: [
      { canonical: "Ferritin", pattern: "low" },
      { canonical: "Hemoglobin", pattern: "low" },
    ],
    question: ([fer, hb]) =>
      `My ferritin (iron stores) is low at ${fmt(fer)} and my haemoglobin is low at ${fmt(hb)} — is my low blood count due to low iron, and how should we approach it?`,
    source: {
      body: "WHO",
      detail:
        "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
      year: "2011",
    },
  },
  {
    id: "tg-hdl",
    params: [
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: ([tg, hdl]) =>
      `My triglycerides are high at ${fmt(tg)} and my good cholesterol (HDL) is low at ${fmt(hdl)} — together, what does this pattern mean for my heart risk?`,
    source: {
      body: "NCEP ATP III",
      detail:
        "National Cholesterol Education Program, Adult Treatment Panel III (atherogenic dyslipidaemia pattern)",
      year: "2002",
    },
  },
  {
    id: "alt-ggt",
    params: [
      { canonical: "ALT (SGPT)", pattern: "high" },
      { canonical: "GGT", pattern: "high" },
    ],
    question: ([alt, ggt]) =>
      `Both my liver enzymes ALT (${fmt(alt)}) and GGT (${fmt(ggt)}) are raised — what could be affecting my liver, and what would you check next?`,
    source: {
      body: "ACG",
      detail:
        "American College of Gastroenterology, Clinical Guideline: Evaluation of Abnormal Liver Chemistries",
      year: "2017",
    },
  },
  {
    id: "tsh-ft4",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Free T4 (FT4)", pattern: "normal" },
    ],
    question: ([tsh, ft4]) =>
      `My TSH is high at ${fmt(tsh)} but my Free T4 is still in range at ${fmt(ft4)} — does this early thyroid pattern need treatment or just monitoring?`,
    source: {
      body: "ATA",
      detail:
        "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014",
    },
  },
  {
    id: "glucose-hba1c",
    params: [
      { canonical: "Fasting Glucose", pattern: "high" },
      { canonical: "HbA1c", pattern: "high" },
    ],
    question: ([glu, a1c]) =>
      `My fasting sugar (${fmt(glu)}) and my HbA1c average (${fmt(a1c)}) are both high — what does this say about my blood-sugar control, and what happens next?`,
    source: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024",
    },
  },
  {
    id: "vitd-calcium",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" },
    ],
    question: ([vd, ca]) =>
      `My vitamin D is low at ${fmt(vd)} and my calcium is low at ${fmt(ca)} — could the low vitamin D be affecting my calcium, and how should we correct it?`,
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, Evaluation, Treatment, and Prevention of Vitamin D Deficiency",
      year: "2011",
    },
  },
  {
    id: "creatinine-egfr",
    params: [
      { canonical: "Creatinine", pattern: "high" },
      { canonical: "eGFR", pattern: "low" },
    ],
    question: ([cr, egfr]) =>
      `My creatinine is raised at ${fmt(cr)} and my eGFR (kidney filtering score) is low at ${fmt(egfr)} — what does this mean for my kidney health, and what should we do?`,
    source: {
      body: "KDIGO",
      detail:
        "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
      year: "2012",
    },
  },
];
