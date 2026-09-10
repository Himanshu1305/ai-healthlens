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
  /**
   * Phase 1 (report summary, Part B). A short, plain label for the pair/group as
   * a doctor names it — e.g. "the lipid markers". Used to say WHAT is read
   * together, never what the pattern MEANS (T2).
   */
  groupLabel: string;
  /**
   * Phase 1 (Part B). The clause explaining WHY the group is read together — a
   * statement about what a doctor DOES, not a clinical interpretation. Kept free
   * of any condition noun so it can never read as a diagnosis (T2). The citation
   * for the pairing is `source` (already required on every rule).
   */
  readTogether: string;
  source: Source;
  /**
   * FIXES3 Phase 10 (the pattern layer). The term DOCTORS use for the pattern
   * this combination forms — e.g. "normocytic anaemia". Naming the pattern is
   * PERMITTED ("this is the pattern doctors call X"); stating the reader HAS a
   * condition is not. Present ONLY where a named body supports the pattern name;
   * `patternSource` is required whenever `patternName` is set. The summary wraps
   * it as "…it describes the shape of the result, not a diagnosis [source]".
   */
  patternName?: string;
  patternSource?: Source;
  /**
   * What a doctor typically checks NEXT when this pattern appears — e.g. "iron
   * studies, vitamin B12 and folate". A genuinely better question than "what
   * does this mean?". Names TESTS only, never a treatment/medication/dose (T7).
   * `nextTestsSource` is required whenever `nextTests` is set.
   */
  nextTests?: string;
  nextTestsSource?: Source;
  /**
   * Session 1 Task 3 — what a doctor CANNOT conclude from this combination alone.
   * Required whenever `patternName` is set (a named pattern must say what it does
   * NOT mean). Plain language, no jargon, and — critically — it must never cross
   * the T2 line: it describes the limits of the values, never a diagnosis. Used to
   * build the summary's "What this report cannot tell us" section.
   */
  cannotConclude?: string;
  cannotConcludeSource?: Source;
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
    groupLabel: "vitamin B12 and red-cell size",
    readTogether: "because a doctor often checks them side by side",
    source: {
      body: "BSH",
      detail:
        "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
    cannotConclude:
      "A low B12 alongside larger red cells does not by itself explain the cause — that depends on diet, absorption and further tests your doctor may order.",
  },
  {
    id: "ferritin-hb",
    params: [
      { canonical: "Ferritin", pattern: "low" },
      { canonical: "Hemoglobin", pattern: "low" },
    ],
    question: ([fer, hb]) =>
      `My ferritin (iron stores) is low at ${fmt(fer)} and my haemoglobin is low at ${fmt(hb)} — is my low blood count due to low iron, and how should we approach it?`,
    groupLabel: "iron stores and the blood count",
    readTogether: "because a doctor commonly reviews them together",
    source: {
      body: "WHO",
      detail:
        "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
      year: "2011",
    },
    patternName: "iron-deficiency anaemia",
    patternSource: {
      body: "BSH",
      detail:
        "British Society for Haematology, Guideline for the laboratory diagnosis of functional iron deficiency",
      year: "2013",
    },
    cannotConclude:
      "Low iron stores with a low blood count describe a pattern, not its cause — confirming what is behind it needs the full iron studies and your history.",
    cannotConcludeSource: {
      body: "BSH",
      detail:
        "British Society for Haematology, Guideline for the laboratory diagnosis of functional iron deficiency",
      year: "2013",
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
    groupLabel: "the lipid markers",
    readTogether: "because the balance between them matters more than either number alone",
    source: {
      body: "NCEP ATP III",
      detail:
        "National Cholesterol Education Program, Adult Treatment Panel III (atherogenic dyslipidaemia pattern)",
      year: "2002",
    },
    patternName: "atherogenic dyslipidaemia",
    patternSource: {
      body: "NCEP ATP III",
      detail:
        "National Cholesterol Education Program, Adult Treatment Panel III (atherogenic dyslipidaemia pattern)",
      year: "2002",
    },
    cannotConclude:
      "This lipid pattern describes the balance of your cholesterol numbers, not your overall heart risk, which a doctor weighs with blood pressure, history and other factors.",
    cannotConcludeSource: {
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
    groupLabel: "the liver enzymes",
    readTogether: "because a doctor usually reads them as a group",
    source: {
      body: "ACG",
      detail:
        "American College of Gastroenterology, Clinical Guideline: Evaluation of Abnormal Liver Chemistries",
      year: "2017",
    },
    cannotConclude:
      "Raised liver enzymes show the liver is being stressed but not why — alcohol, medication, diet and further tests all feed into the answer.",
  },
  {
    id: "tsh-ft4",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Free T4 (FT4)", pattern: "normal" },
    ],
    question: ([tsh, ft4]) =>
      `My TSH is high at ${fmt(tsh)} but my Free T4 is still in range at ${fmt(ft4)} — does this early thyroid pattern need treatment or just monitoring?`,
    groupLabel: "the thyroid markers",
    readTogether: "because a doctor interprets them together, not one at a time",
    source: {
      body: "ATA",
      detail:
        "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014",
    },
    patternName: "subclinical hypothyroidism",
    patternSource: {
      body: "ATA",
      detail:
        "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014",
    },
    nextTests: "thyroid antibodies and a repeat TSH",
    nextTestsSource: {
      body: "ATA",
      detail:
        "American Thyroid Association, Guidelines for the treatment of hypothyroidism (subclinical hypothyroidism)",
      year: "2014",
    },
    cannotConclude:
      "An early thyroid pattern like this does not settle whether anything needs treatment — that is decided with repeat testing, antibodies and how you feel.",
    cannotConcludeSource: {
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
    groupLabel: "the blood-sugar markers",
    readTogether: "because one is a single-moment reading and the other is a longer average",
    source: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024",
    },
    cannotConclude:
      "A single set of sugar readings describes your numbers on that day, not a conclusion — confirming blood-sugar control needs repeat testing and your doctor's review.",
  },
  {
    id: "vitd-calcium",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" },
    ],
    question: ([vd, ca]) =>
      `My vitamin D is low at ${fmt(vd)} and my calcium is low at ${fmt(ca)} — could the low vitamin D be affecting my calcium, and how should we correct it?`,
    groupLabel: "vitamin D and calcium",
    readTogether: "because a doctor often looks at them together",
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, Evaluation, Treatment, and Prevention of Vitamin D Deficiency",
      year: "2011",
    },
    cannotConclude:
      "Low vitamin D alongside low calcium does not establish the cause on its own — diet, sunlight, absorption and further tests all matter here.",
  },
  {
    id: "creatinine-egfr",
    params: [
      { canonical: "Creatinine", pattern: "high" },
      { canonical: "eGFR", pattern: "low" },
    ],
    question: ([cr, egfr]) =>
      `My creatinine is raised at ${fmt(cr)} and my eGFR (kidney filtering score) is low at ${fmt(egfr)} — what does this mean for my kidney health, and what should we do?`,
    groupLabel: "the kidney markers",
    readTogether: "because the eGFR score is calculated from the creatinine value",
    source: {
      body: "KDIGO",
      detail:
        "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
      year: "2012",
    },
    cannotConclude:
      "A single raised creatinine and low eGFR reflect one moment in time, not long-term kidney health, which needs repeat testing over several weeks.",
  },
  {
    // FIXES3 Phase 10 — the founder's own report shape (haemoglobin + RBC below
    // range, red-cell size normal). This is the prompt's worked example: name the
    // pattern doctors use, cited, and the tests they usually run next.
    id: "normocytic-anaemia",
    params: [
      { canonical: "Hemoglobin", pattern: "low" },
      { canonical: "RBC", pattern: "low" },
      { canonical: "MCV", pattern: "normal" },
    ],
    question: ([hb, rbc, mcv]) =>
      `My haemoglobin (${fmt(hb)}) and red cell count (${fmt(rbc)}) are below range while my red-cell size (MCV ${fmt(mcv)}) is normal — what would you check to understand why?`,
    groupLabel: "the red-cell markers",
    readTogether: "because a doctor reads the blood count and the red-cell size together",
    source: {
      body: "WHO",
      detail:
        "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
      year: "2011",
    },
    patternName: "normocytic anaemia",
    patternSource: {
      body: "WHO",
      detail:
        "WHO, Nutritional anaemias: tools for effective prevention and control (morphological classification by red-cell size)",
      year: "2017",
    },
    nextTests: "iron studies, vitamin B12 and folate",
    nextTestsSource: {
      body: "BSH",
      detail:
        "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
    cannotConclude:
      "This red-cell pattern describes the shape of the blood count, not its cause — a doctor looks at iron, B12, folate and your history to understand why.",
    cannotConcludeSource: {
      body: "WHO",
      detail:
        "WHO, Nutritional anaemias: tools for effective prevention and control (morphological classification by red-cell size)",
      year: "2017",
    },
  },
];
