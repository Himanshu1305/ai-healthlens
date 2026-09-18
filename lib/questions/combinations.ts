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
import { NIGHT6_COMBINATION_RULES } from "@/lib/questions/combinations-night6";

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
  /** NIGHT23 Task 27 — reviewer-gated: the rule is wired but NOT surfaced in the
   *  summary until a clinician signs it off. buildSynthesisPartB skips these. */
  reviewPending?: boolean;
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
    // FIX-3 ROOT CAUSE: the report asked for a "High LDL + Low HDL" rule and a
    // "Non-HDL high + HDL low" rule that the existing set lacked — the only lipid
    // rule was tg-hdl, which needs Triglycerides HIGH (in the MedPlus/TATA reports
    // Triglycerides is in range while LDL/Non-HDL are high and HDL is low, so no
    // rule fired). These two rules cover that common pattern, using the real
    // canonicals ("LDL Cholesterol", "HDL Cholesterol", "Non-HDL Cholesterol").
    id: "ldl-high-hdl-low",
    params: [
      { canonical: "LDL Cholesterol", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: () =>
      `My LDL came back above range and my HDL below — what does that combination mean for me, and is there anything I should look into?`,
    groupLabel: "the LDL and HDL cholesterol markers",
    readTogether:
      "because a doctor reads LDL and HDL together — they have opposing effects, so the balance matters more than either number alone",
    source: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    patternName: "an unfavourable lipid balance",
    patternSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    nextTests: "a full fasting lipid profile and a review of overall cardiovascular risk",
    nextTestsSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    cannotConclude:
      "LDL and HDL together describe the balance of your cholesterol numbers, not your overall cardiovascular risk, which a doctor weighs with blood pressure, age, history and other factors.",
    cannotConcludeSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
  },
  {
    id: "non-hdl-high-hdl-low",
    params: [
      { canonical: "Non-HDL Cholesterol", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: () =>
      `My non-HDL came back above range and my HDL below — what does that combination mean for me?`,
    groupLabel: "the non-HDL and HDL cholesterol markers",
    readTogether:
      "because non-HDL gathers every cholesterol fraction thought to trouble the vessels while HDL offsets it",
    source: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    patternName: "an unfavourable lipid balance",
    patternSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    nextTests: "a full fasting lipid profile",
    nextTestsSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
    cannotConclude:
      "These values describe the shape of your cholesterol balance, not your overall cardiovascular risk.",
    cannotConcludeSource: {
      body: "NCEP ATP III",
      detail: "National Cholesterol Education Program, Adult Treatment Panel III",
      year: "2002",
    },
  },
  {
    // FIX-3 — the liver-enzyme pairing already existed (ALT + GGT both high) but
    // carried no patternName/nextTests, so it never fed the appointment guide's
    // "what your doctor may check next". Adding both (correct canonicals, ACG
    // citation) makes the liver pattern surface in Section D as the report asked.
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
    patternName: "a liver enzyme pattern",
    patternSource: {
      body: "ACG",
      detail:
        "American College of Gastroenterology, Clinical Guideline: Evaluation of Abnormal Liver Chemistries",
      year: "2017",
    },
    nextTests: "a full liver panel and an ultrasound of the abdomen",
    nextTestsSource: {
      body: "ACG",
      detail:
        "American College of Gastroenterology, Clinical Guideline: Evaluation of Abnormal Liver Chemistries",
      year: "2017",
    },
    cannotConclude:
      "Raised liver enzymes show the liver is being stressed but not why — alcohol, medication, diet and further tests all feed into the answer.",
    cannotConcludeSource: {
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

  // ===========================================================================
  // Session 1 Task 6 — 15 high-value patterns (CBC, thyroid, diabetes, liver,
  // kidney). Two of the fifteen (High TSH + normal FT4 = subclinical hypothyroid,
  // and High ALT + high GGT) already exist above as `tsh-ft4` and `alt-ggt`, so
  // they are NOT duplicated here (a second identical rule would double-fire). The
  // remaining thirteen are added below. Every rule names a source; named patterns
  // carry a cannotConclude and stay on the factual side of the T2 line.
  // ===========================================================================

  // --- CBC (BSH, ICMR-NIN) ---------------------------------------------------
  {
    id: "hb-mcv-ferritin-iron-deficiency",
    params: [
      { canonical: "Hemoglobin", pattern: "low" },
      { canonical: "MCV", pattern: "low" },
      { canonical: "Ferritin", pattern: "low" },
    ],
    question: ([hb, mcv, fer]) =>
      `My haemoglobin (${fmt(hb)}), red-cell size (MCV ${fmt(mcv)}) and iron stores (ferritin ${fmt(fer)}) are all low — what would you check to understand why?`,
    groupLabel: "the blood count, red-cell size and iron stores",
    readTogether: "because a doctor reads the three together when iron looks low",
    source: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the management of iron deficiency anaemia",
      year: "2021",
    },
    patternName: "iron-deficiency anaemia",
    patternSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the management of iron deficiency anaemia",
      year: "2021",
    },
    nextTests: "iron studies and a review of diet and blood loss",
    nextTestsSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the management of iron deficiency anaemia",
      year: "2021",
    },
    cannotConclude:
      "Small red cells with low iron stores describe a pattern, not its cause — diet, blood loss and absorption all need looking into before anything is confirmed.",
  },
  {
    id: "hb-mcv-macrocytic",
    params: [
      { canonical: "Hemoglobin", pattern: "low" },
      { canonical: "MCV", pattern: "high" },
    ],
    question: ([hb, mcv]) =>
      `My haemoglobin is low at ${fmt(hb)} and my red cells are larger than usual (MCV ${fmt(mcv)}) — what would you check next?`,
    groupLabel: "the blood count and red-cell size",
    readTogether: "because larger red cells with a low count point a doctor to particular tests",
    source: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the investigation and management of macrocytosis",
      year: "2018",
    },
    patternName: "macrocytic anaemia",
    patternSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the investigation and management of macrocytosis",
      year: "2018",
    },
    nextTests: "vitamin B12 and folate",
    nextTestsSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
    cannotConclude:
      "Larger red cells with a low count describe the shape of the result, not the cause — B12, folate and other tests are what a doctor looks at next.",
  },
  {
    id: "hb-rdw-anisocytosis",
    params: [
      { canonical: "Hemoglobin", pattern: "low" },
      { canonical: "RDW", pattern: "high" },
    ],
    question: ([hb, rdw]) =>
      `My haemoglobin is low at ${fmt(hb)} and my red cells vary more in size than usual (RDW ${fmt(rdw)}) — what does this tell you about what to check?`,
    groupLabel: "the blood count and red-cell size variation",
    readTogether: "because uneven red-cell size with a low count guides which tests come next",
    source: {
      body: "ICMR-NIN",
      detail: "Indian Council of Medical Research – National Institute of Nutrition, guidance on anaemia assessment",
      year: "2020",
    },
    patternName: "anisocytosis",
    patternSource: {
      body: "BSH",
      detail: "British Society for Haematology, laboratory guidance on red-cell indices",
      year: "2018",
    },
    nextTests: "iron studies, vitamin B12 and folate",
    nextTestsSource: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
    cannotConclude:
      "Uneven red-cell size with a low count describes the result, not the reason — it does not on its own tell you which deficiency or process is behind it.",
  },
  {
    id: "wbc-neutrophils-neutrophilia",
    params: [
      { canonical: "WBC", pattern: "high" },
      { canonical: "Neutrophils", pattern: "high" },
    ],
    question: ([wbc, neu]) =>
      `My white-cell count is high at ${fmt(wbc)} with a high neutrophil share (${fmt(neu)}) — what could be driving this and what would you check?`,
    groupLabel: "the white-cell count and neutrophils",
    readTogether: "because a doctor reads the total count and the neutrophil share together",
    source: {
      body: "BSH",
      detail: "British Society for Haematology, guidance on the investigation of a raised white-cell count",
      year: "2012",
    },
    patternName: "neutrophilia",
    patternSource: {
      body: "BSH",
      detail: "British Society for Haematology, guidance on the investigation of a raised white-cell count",
      year: "2012",
    },
    nextTests: "a repeat count and inflammation markers",
    nextTestsSource: {
      body: "BSH",
      detail: "British Society for Haematology, guidance on the investigation of a raised white-cell count",
      year: "2012",
    },
    cannotConclude:
      "A raised neutrophil count can follow ordinary things like a recent infection or stress, so on its own it does not tell you the cause.",
  },
  {
    id: "platelets-mpv",
    params: [
      { canonical: "Platelet Count", pattern: "low" },
      { canonical: "MPV", pattern: "low" },
    ],
    question: ([plt, mpv]) =>
      `My platelet count is low at ${fmt(plt)} and my platelet size (MPV ${fmt(mpv)}) is low too — what would you check to understand this?`,
    groupLabel: "the platelet count and platelet size",
    readTogether: "because the count and the size of platelets are read side by side",
    source: {
      body: "BSH",
      detail: "British Society for Haematology, Guidelines for the investigation and management of thrombocytopenia",
      year: "2003",
    },
    cannotConclude:
      "A low platelet count with small platelets describes the reading, not its cause — a repeat sample and a blood film are how a doctor looks into it.",
  },

  // --- Thyroid (ATA 2023, AACE/ATA) ------------------------------------------
  {
    id: "tsh-ft4-overt-hypothyroid",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Free T4 (FT4)", pattern: "low" },
    ],
    question: ([tsh, ft4]) =>
      `My TSH is high at ${fmt(tsh)} and my Free T4 is low at ${fmt(ft4)} — what does this thyroid pattern mean for next steps?`,
    groupLabel: "the thyroid markers",
    readTogether: "because a doctor reads the signal (TSH) and the hormone (FT4) together",
    source: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism",
      year: "2014",
    },
    patternName: "overt hypothyroidism",
    patternSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism",
      year: "2014",
    },
    nextTests: "thyroid antibodies and a repeat thyroid panel",
    nextTestsSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism",
      year: "2014",
    },
    cannotConclude:
      "This thyroid pattern describes where the numbers sit, not the cause or the plan — antibodies, a repeat test and your symptoms all feed into that.",
  },
  {
    id: "tsh-ft4-hyperthyroid",
    params: [
      { canonical: "TSH", pattern: "low" },
      { canonical: "Free T4 (FT4)", pattern: "high" },
    ],
    question: ([tsh, ft4]) =>
      `My TSH is low at ${fmt(tsh)} and my Free T4 is high at ${fmt(ft4)} — what would you look at to understand this thyroid pattern?`,
    groupLabel: "the thyroid markers",
    readTogether: "because a low signal with a high hormone is read as one picture",
    source: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for diagnosis and management of hyperthyroidism",
      year: "2016",
    },
    patternName: "hyperthyroidism",
    patternSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for diagnosis and management of hyperthyroidism",
      year: "2016",
    },
    nextTests: "thyroid antibodies and, where needed, a thyroid scan",
    nextTestsSource: {
      body: "ATA",
      detail: "American Thyroid Association, Guidelines for diagnosis and management of hyperthyroidism",
      year: "2016",
    },
    cannotConclude:
      "This pattern shows where the thyroid numbers sit, not the cause — which tests come next depends on antibodies, symptoms and your history.",
  },
  {
    id: "tsh-antitpo-autoimmune",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Anti-TPO Antibody", pattern: "high" },
    ],
    question: ([tsh, tpo]) =>
      `My TSH is high at ${fmt(tsh)} and my thyroid antibodies (anti-TPO ${fmt(tpo)}) are raised — what does reading these together add?`,
    groupLabel: "the thyroid signal and thyroid antibodies",
    readTogether: "because a doctor reads the TSH alongside the antibody result",
    source: {
      body: "AACE/ATA",
      detail: "AACE/ATA, Clinical Practice Guidelines for Hypothyroidism in Adults",
      year: "2012",
    },
    patternName: "an autoimmune thyroid pattern",
    patternSource: {
      body: "AACE/ATA",
      detail: "AACE/ATA, Clinical Practice Guidelines for Hypothyroidism in Adults",
      year: "2012",
    },
    nextTests: "a repeat TSH and free T4",
    nextTestsSource: {
      body: "AACE/ATA",
      detail: "AACE/ATA, Clinical Practice Guidelines for Hypothyroidism in Adults",
      year: "2012",
    },
    cannotConclude:
      "Raised thyroid antibodies with a high signal describe the pattern, not what you will experience — monitoring and your symptoms guide what happens next.",
  },

  // --- Diabetes / metabolic (ADA 2024, RSSDI 2022) ---------------------------
  {
    id: "hba1c-tg-hdl-metabolic",
    params: [
      { canonical: "HbA1c", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: ([a1c, tg, hdl]) =>
      `My HbA1c (${fmt(a1c)}), triglycerides (${fmt(tg)}) and HDL (${fmt(hdl)}) together show a sugar-and-lipid pattern — what would you focus on?`,
    groupLabel: "the blood-sugar and lipid markers",
    readTogether: "because a doctor often reads long-term sugar and these lipids as one group",
    source: {
      body: "RSSDI",
      detail: "Research Society for the Study of Diabetes in India, Clinical Practice Recommendations",
      year: "2022",
    },
    nextTests: "a fasting lipid profile and a review of blood pressure and waist size",
    nextTestsSource: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024",
    },
    cannotConclude:
      "These sugar and lipid numbers describe a pattern, not a verdict on your overall risk, which a doctor weighs with blood pressure, weight and history.",
  },
  {
    id: "glucose-hba1c-acute-vs-chronic",
    params: [
      { canonical: "Fasting Glucose", pattern: "high" },
      { canonical: "HbA1c", pattern: "normal" },
    ],
    question: ([glu, a1c]) =>
      `My fasting sugar is high at ${fmt(glu)} but my HbA1c average is in range at ${fmt(a1c)} — what does this difference tell you, and should it be repeated?`,
    groupLabel: "the single-moment sugar and the longer average",
    readTogether: "because one is a single reading and the other is a months-long average",
    source: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024",
    },
    nextTests: "a repeat fasting glucose and, where needed, an OGTT",
    nextTestsSource: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care in Diabetes",
      year: "2024",
    },
    cannotConclude:
      "A single high fasting sugar with an in-range average does not settle anything on its own — fasting, timing and a repeat test all matter here.",
  },

  // --- Liver (AASLD 2023) ----------------------------------------------------
  {
    id: "alt-ast-bilirubin-hepatocellular",
    params: [
      { canonical: "ALT (SGPT)", pattern: "high" },
      { canonical: "AST (SGOT)", pattern: "high" },
      { canonical: "Total Bilirubin", pattern: "high" },
    ],
    question: ([alt, ast, bil]) =>
      `My ALT (${fmt(alt)}), AST (${fmt(ast)}) and bilirubin (${fmt(bil)}) are all raised — what would you check to understand my liver?`,
    groupLabel: "the liver enzymes and bilirubin",
    readTogether: "because a doctor reads the enzymes and bilirubin together to see the liver picture",
    source: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    patternName: "a hepatocellular pattern",
    patternSource: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    nextTests: "a liver ultrasound and tests for viral hepatitis",
    nextTestsSource: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    cannotConclude:
      "Raised enzymes with a high bilirubin describe the shape of the liver results, not the cause — imaging, history and further tests are what a doctor uses.",
  },
  {
    id: "alp-ggt-cholestatic",
    params: [
      { canonical: "Alkaline Phosphatase (ALP)", pattern: "high" },
      { canonical: "GGT", pattern: "high" },
    ],
    question: ([alp, ggt]) =>
      `My ALP (${fmt(alp)}) and GGT (${fmt(ggt)}) are both raised — what does this liver pattern point you toward checking?`,
    groupLabel: "the bile-flow liver markers",
    readTogether: "because a raised ALP with a raised GGT is read as one picture",
    source: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    patternName: "a cholestatic pattern",
    patternSource: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    nextTests: "a liver ultrasound",
    nextTestsSource: {
      body: "AASLD",
      detail: "American Association for the Study of Liver Diseases, guidance on evaluation of abnormal liver tests",
      year: "2023",
    },
    cannotConclude:
      "This bile-flow pattern describes where the numbers sit, not the cause — the raised GGT confirms the ALP is liver-related but imaging is what looks further.",
  },

  // --- Kidney (KDIGO 2024) ---------------------------------------------------
  {
    id: "creatinine-normal-egfr-low",
    params: [
      { canonical: "Creatinine", pattern: "normal" },
      { canonical: "eGFR", pattern: "low" },
    ],
    question: ([cr, egfr]) =>
      `My creatinine is in range at ${fmt(cr)} but my eGFR is low at ${fmt(egfr)} — how should I read these two together?`,
    groupLabel: "the kidney markers",
    readTogether: "because eGFR is estimated from creatinine along with age and sex",
    source: {
      body: "KDIGO",
      detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
      year: "2024",
    },
    nextTests: "a repeat eGFR over time and, where needed, a cystatin C",
    nextTestsSource: {
      body: "KDIGO",
      detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
      year: "2024",
    },
    cannotConclude:
      "An in-range creatinine with a low eGFR can reflect age or muscle mass, so a single reading does not confirm kidney health — a repeat over time is what counts.",
  },

  // --- NIGHT1B Task 8 — ratio-parameter combinations (24 → 28) ---------------
  {
    // Both cholesterol ratios elevated. Dormant until the "LDL : HDL Ratio" page
    // (Task 6) exists; authored now so it fires the moment that canonical lands.
    id: "tc-hdl-ldl-hdl-ratio",
    params: [
      { canonical: "TC/HDL Ratio", pattern: "high" },
      { canonical: "LDL : HDL Ratio", pattern: "high" },
    ],
    question: () =>
      `Both of my cholesterol ratios came back above range — what does that combination tell you, and is there anything worth looking into?`,
    groupLabel: "the cholesterol ratios",
    readTogether: "because a doctor reads the ratios together — they summarise the balance between your harmful and protective cholesterol",
    source: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    patternName: "a lipid ratio pattern",
    patternSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    nextTests: "a full fasting lipid profile and a review of overall cardiovascular risk",
    nextTestsSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    cannotConclude:
      "Ratios summarise the balance of your cholesterol numbers, not your overall cardiovascular risk, which a doctor weighs with blood pressure, age, history and other factors.",
    cannotConcludeSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
  },
  {
    id: "hdl-nonhdl-ratio-atherogenic",
    params: [
      { canonical: "HDL Cholesterol", pattern: "low" },
      { canonical: "Non-HDL Cholesterol", pattern: "high" },
      { canonical: "TC/HDL Ratio", pattern: "high" },
    ],
    question: () =>
      `My HDL is low, my non-HDL is high and my cholesterol ratio is above range — together, what does this picture mean for me?`,
    groupLabel: "the HDL, non-HDL and ratio markers",
    readTogether: "because a doctor reads them as one picture — a low HDL with a high non-HDL and ratio describes the overall balance, which the Lipid Association of India notes a low HDL-C is a common part of in the Indian population",
    source: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    patternName: "an unfavourable lipid balance",
    patternSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    nextTests: "a full fasting lipid profile and a review of overall cardiovascular risk",
    nextTestsSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
    cannotConclude:
      "These values describe the shape of your cholesterol balance, not your overall cardiovascular risk.",
    cannotConcludeSource: { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" },
  },
  {
    id: "insulin-homair-glucose-resistance",
    params: [
      { canonical: "Fasting Insulin", pattern: "high" },
      { canonical: "HOMA-IR", pattern: "high" },
      { canonical: "Fasting Glucose", pattern: "normal" },
    ],
    question: () =>
      `My fasting insulin and HOMA-IR are both above range while my fasting glucose is still in range — how do these fit together?`,
    groupLabel: "the insulin markers",
    readTogether: "because a doctor reads fasting insulin and HOMA-IR alongside glucose — the body can keep glucose in range for a while by making more insulin",
    source: { body: "ADA", detail: "American Diabetes Association, Standards of Care", year: "2024" },
    patternName: "an insulin resistance pattern",
    patternSource: { body: "ADA", detail: "American Diabetes Association, Standards of Care", year: "2024" },
    nextTests: "a repeat fasting insulin and glucose over time, alongside the lipid profile",
    nextTestsSource: { body: "ADA", detail: "American Diabetes Association, Standards of Care", year: "2024" },
    cannotConclude:
      "A raised insulin with in-range glucose describes the pattern, not a diagnosis — confirming what it means needs repeat testing and your doctor's assessment.",
    cannotConcludeSource: { body: "ADA", detail: "American Diabetes Association, Standards of Care", year: "2024" },
  },
  {
    // Context-note rule (no pattern name): reassures that the low ratio with normal
    // kidney markers is usually a dietary/protein-intake context, not kidney-driven.
    id: "bun-creatinine-ratio-context",
    params: [
      { canonical: "BUN/Creatinine Ratio", pattern: "low" },
      { canonical: "Creatinine", pattern: "normal" },
      { canonical: "eGFR", pattern: "normal" },
    ],
    question: () =>
      `My BUN-to-creatinine ratio is a little low while my creatinine and eGFR are both in range — is that something to worry about?`,
    groupLabel: "the kidney markers read together",
    readTogether: "because the ratio is read alongside creatinine and eGFR — when those two are in range, a low ratio usually reflects everyday factors like protein intake or hydration",
    source: { body: "KDIGO", detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease", year: "2024" },
    cannotConclude:
      "A low ratio alongside an in-range creatinine and eGFR describes the numbers, not a problem — diet, hydration and recent meals all feed into it.",
  },

  // ===== NIGHT23 Task 22 — anaemia subtype rules (Wintrobe/WHO MCV classes) =====
  ...((): CombinationRule[] => {
    const WHO: Source = { body: "WHO", detail: "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity", year: "2011" };
    const BSH: Source = { body: "BSH", detail: "British Society for Haematology, iron deficiency and anaemia guidelines", year: "2021" };
    const ctx = (read: string, cannot: string, id: string, params: RuleParam[], group: string, pattern?: string, next?: string): CombinationRule => ({
      id, params,
      question: () => "Several of my blood-count results were flagged together — what does this combination describe, and what would you look at next?",
      groupLabel: group, readTogether: read, source: WHO,
      ...(pattern ? { patternName: pattern, patternSource: BSH } : {}),
      ...(next ? { nextTests: next, nextTestsSource: BSH } : {}),
      cannotConclude: cannot,
      ...(pattern ? { cannotConcludeSource: BSH } : {}),
    });
    return [
      ctx("because a doctor reads haemoglobin, red-cell size and iron stores together to describe the shape of an anaemia",
        "This pattern describes low iron stores with small red cells; confirming the cause still needs the full iron studies and your history.",
        "anaemia-micro-low-ferritin", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"low"},{canonical:"Ferritin",pattern:"low"}],
        "the blood count and iron stores", "an iron-deficiency pattern", "a full iron panel and a review of possible sources of loss"),
      ctx("because small red cells with iron stores that are not low point a doctor away from simple iron deficiency",
        "Small red cells with a ferritin that is not low do not fit simple iron deficiency — a doctor considers thalassaemia trait or anaemia of chronic disease, which need other tests.",
        "anaemia-micro-high-ferritin", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"low"},{canonical:"Ferritin",pattern:"high"}],
        "the blood count and iron stores", undefined, "haemoglobin electrophoresis and inflammatory markers"),
      ctx("because large red cells alongside a low B12 are read together as a possible cause of the anaemia",
        "Large red cells with a low B12 describe a pattern; the cause and whether folate is also involved need further tests.",
        "anaemia-macro-b12", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"high"},{canonical:"Vitamin B12",pattern:"low"}],
        "the blood count, red-cell size and B12", "a B12-related megaloblastic pattern", "folate, and tests for the cause of low B12"),
      ctx("because large red cells alongside a low folate are read together as a possible cause of the anaemia",
        "Large red cells with a low folate describe a pattern; the B12 result is needed too, since the two deficiencies look identical.",
        "anaemia-macro-folate", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"high"},{canonical:"Folate",pattern:"low"}],
        "the blood count, red-cell size and folate", "a folate-related megaloblastic pattern", "a B12 level to complete the picture"),
      ctx("because when both B12 and folate are low they are addressed together",
        "A low B12 and a low folate together both need addressing; which contributes more is a clinical judgement with further tests.",
        "anaemia-macro-b12-folate", [{canonical:"Vitamin B12",pattern:"low"},{canonical:"Folate",pattern:"low"},{canonical:"MCV",pattern:"high"}],
        "B12, folate and red-cell size", "a combined B12 and folate pattern", "review of diet, absorption and the cause of each deficiency"),
      ctx("because a normal average cell size with a wide spread can hide two problems at once",
        "A normal MCV with a high RDW can mask a mix of deficiencies (for example iron plus B12 or folate); the individual studies are what separate them.",
        "anaemia-normo-high-rdw", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"normal"},{canonical:"RDW",pattern:"high"}],
        "the blood count, red-cell size and spread", undefined, "iron studies plus B12 and folate"),
      ctx("because an anaemia with normal-sized cells and normal iron and vitamin studies is read as a starting point for more tests",
        "A normal-sized-cell anaemia with normal iron and B12/folate describes the picture so far, not the cause — a reticulocyte count may be the next step.",
        "anaemia-normo-normal-studies", [{canonical:"Hemoglobin",pattern:"low"},{canonical:"MCV",pattern:"normal"},{canonical:"Ferritin",pattern:"normal"}],
        "the blood count and iron stores", undefined, "a reticulocyte count and a review of other causes"),
      ctx("because iron stores can fall before the blood count does",
        "A low ferritin with a normal haemoglobin describes early iron depletion — stores are low before the blood count drops, which is worth a doctor's note.",
        "iron-depletion-pre-anaemia", [{canonical:"Ferritin",pattern:"low"},{canonical:"Hemoglobin",pattern:"normal"}],
        "iron stores and the blood count", undefined, "a review of iron intake and any sources of loss"),
      ctx("because the iron studies are read as a set to describe iron status",
        "Low iron with a high iron-binding capacity and low stores describes an iron-deficiency pattern across the studies; the source still needs looking into.",
        "iron-studies-deficiency", [{canonical:"Serum Iron",pattern:"low"},{canonical:"TIBC",pattern:"high"},{canonical:"Ferritin",pattern:"low"}],
        "the iron studies", "an iron-deficiency pattern", "a review of possible sources of iron loss"),
      ctx("because iron that is low while stores are not, with a low binding capacity, points a doctor away from simple iron deficiency",
        "Low iron with a normal-or-high ferritin and a low binding capacity fits anaemia of chronic disease rather than iron deficiency — the distinction needs clinical context.",
        "iron-studies-chronic-disease", [{canonical:"Serum Iron",pattern:"low"},{canonical:"TIBC",pattern:"low"},{canonical:"Ferritin",pattern:"high"}],
        "the iron studies", undefined, "inflammatory markers and a review of any long-term condition"),
    ];
  })(),

  // ===== NIGHT23 Task 23 — PCOS panel rules (CONTEXT NOTES ONLY) =====
  ...((): CombinationRule[] => {
    const R: Source = { body: "ESHRE/ASRM", detail: "Rotterdam ESHRE/ASRM-Sponsored PCOS Consensus Workshop", year: "2004" };
    // Every rule is a context note: PCOS needs the Rotterdam criteria (two of three —
    // irregular ovulation, raised androgens, polycystic ovaries on ultrasound) that a
    // blood test alone cannot confirm. No patternName → no diagnosis framing.
    const pcos = (id: string, params: RuleParam[], group: string, read: string, cannot: string): CombinationRule => ({
      id, params,
      question: () => "A few of my hormone results were flagged together — what does that combination describe, and what would you look at next?",
      groupLabel: group,
      readTogether: `${read}, as a context note only — a blood test alone cannot confirm PCOS, which needs the Rotterdam criteria`,
      source: R,
      cannotConclude: `${cannot} These values are a context note, not a diagnosis: PCOS is confirmed by the Rotterdam criteria (two of three — irregular ovulation, raised androgens, polycystic ovaries on ultrasound), which a blood test cannot establish.`,
    });
    return [
      pcos("pcos-androgen-excess", [{canonical:"LH",pattern:"high"},{canonical:"Total Testosterone",pattern:"high"},{canonical:"DHEA-S",pattern:"high"}],
        "the reproductive and adrenal hormones", "because a doctor reads LH alongside the androgens, where a higher LH relative to FSH and raised androgens are read together",
        "Raised androgens with a higher LH describe one hormonal picture, not a cause."),
      pcos("pcos-insulin-hormonal", [{canonical:"Fasting Insulin",pattern:"high"},{canonical:"HOMA-IR",pattern:"high"},{canonical:"LH",pattern:"high"}],
        "the insulin and reproductive-hormone markers", "because insulin resistance and a higher LH are often read together in this setting",
        "A raised insulin with a higher LH describes an insulin-resistance-plus-hormonal picture, not a cause."),
      pcos("pcos-bioavailable-androgen", [{canonical:"SHBG",pattern:"low"},{canonical:"Free Testosterone",pattern:"high"},{canonical:"Total Testosterone",pattern:"high"}],
        "the androgen and binding-protein markers", "because a low SHBG leaves more free androgen available, so it is read with the testosterone results",
        "A low SHBG with raised free and total testosterone describes more bioavailable androgen, not a cause."),
      pcos("pcos-adrenal-consideration", [{canonical:"Total Testosterone",pattern:"high"},{canonical:"LH",pattern:"normal"},{canonical:"FSH",pattern:"normal"}],
        "the androgen and pituitary-hormone markers", "because raised testosterone with normal pituitary hormones prompts a doctor to weigh an adrenal source alongside an ovarian one",
        "Raised testosterone with normal LH and FSH suggests an adrenal source should be considered alongside an ovarian one — it is not itself a PCOS finding."),
      pcos("pcos-ovarian-reserve", [{canonical:"AMH",pattern:"high"},{canonical:"LH",pattern:"high"}],
        "the ovarian-reserve and reproductive-hormone markers", "because a higher AMH with a higher LH is noted together as an ovarian-reserve context",
        "A higher AMH with a higher LH is an ovarian-reserve context note only."),
    ];
  })(),

  // ===== NIGHT23 Task 24 — thyroid antibody combination rules =====
  ...((): CombinationRule[] => {
    const ATA: Source = { body: "ATA", detail: "American Thyroid Association, guidelines for hypothyroidism in adults", year: "2014" };
    const mk = (id: string, params: RuleParam[], read: string, cannot: string, pattern?: string, next?: string): CombinationRule => ({
      id, params,
      question: () => "My thyroid results were flagged together — what does this combination describe, and what would you check next?",
      groupLabel: "the thyroid markers", readTogether: read, source: ATA,
      ...(pattern ? { patternName: pattern, patternSource: ATA } : {}),
      ...(next ? { nextTests: next, nextTestsSource: ATA } : {}),
      cannotConclude: cannot, ...(pattern ? { cannotConcludeSource: ATA } : {}),
    });
    return [
      mk("tsh-ft4-tpo-subclinical-autoimmune", [{canonical:"TSH",pattern:"high"},{canonical:"Free T4 (FT4)",pattern:"normal"},{canonical:"Anti-TPO Antibody",pattern:"high"}],
        "because a raised TSH with a normal free T4 and positive antibodies are read together",
        "This describes a subclinical picture with antibodies present; whether and when it progresses is a clinical judgement over time, not something a single set can tell you.",
        "a subclinical hypothyroid pattern with an autoimmune component", "a repeat TSH and free T4 over time"),
      mk("tsh-ft4-no-tpo-subclinical", [{canonical:"TSH",pattern:"high"},{canonical:"Free T4 (FT4)",pattern:"normal"},{canonical:"Anti-TPO Antibody",pattern:"normal"}],
        "because a raised TSH with a normal free T4 and negative antibodies describe a different trajectory from the autoimmune form",
        "A subclinical picture without antibodies tends to follow a different course; only repeat testing over time clarifies it.",
        "a subclinical hypothyroid pattern without an autoimmune component", "a repeat TSH over a few months"),
      mk("tsh-normal-tpo-euthyroid-autoimmune", [{canonical:"TSH",pattern:"normal"},{canonical:"Free T4 (FT4)",pattern:"normal"},{canonical:"Anti-TPO Antibody",pattern:"high"}],
        "because normal thyroid function with positive antibodies is read as antibodies present while function is currently normal",
        "Antibodies present with normal function describe current thyroid activity, not a future course — monitoring over time is how a doctor follows it.",
        "euthyroid autoimmune thyroiditis", "periodic TSH monitoring"),
      mk("tsh-ft4-tpo-overt-autoimmune", [{canonical:"TSH",pattern:"high"},{canonical:"Free T4 (FT4)",pattern:"low"},{canonical:"Anti-TPO Antibody",pattern:"high"}],
        "because a raised TSH with a low free T4 and positive antibodies are read together",
        "This describes an overt picture with antibodies present; the management is a clinical decision for your doctor, not something these numbers settle alone.",
        "an overt hypothyroid pattern with an autoimmune component", "a clinical review with your doctor"),
      mk("tsh-hscrp-inflammation", [{canonical:"TSH",pattern:"high"},{canonical:"hs-CRP",pattern:"high"}],
        "because a raised TSH alongside a raised inflammation marker is noted together",
        "Inflammation can occur alongside a subclinical thyroid picture, but which came first, or whether they are related at all, cannot be told from these values alone."),
    ];
  })(),

  // ===== NIGHT23 Task 25 — metabolic syndrome cluster rules (context notes) =====
  ...((): CombinationRule[] => {
    const IDF: Source = { body: "IDF", detail: "International Diabetes Federation, consensus definition of the metabolic syndrome", year: "2006" };
    const LAI: Source = { body: "Lipid Association of India", detail: "Lipid Association of India, Consensus Statement IV", year: "2024" };
    const mk = (id: string, params: RuleParam[], group: string, read: string, cannot: string, src: Source, pattern?: string): CombinationRule => ({
      id, params,
      question: () => "Several metabolic results were flagged together — what does this combination describe for me?",
      groupLabel: group, readTogether: read, source: src,
      ...(pattern ? { patternName: pattern, patternSource: src } : {}),
      cannotConclude: cannot, ...(pattern ? { cannotConcludeSource: src } : {}),
    });
    return [
      mk("metsyn-tg-hdl-glucose-homa", [{canonical:"Triglycerides",pattern:"high"},{canonical:"HDL Cholesterol",pattern:"low"},{canonical:"Fasting Glucose",pattern:"high"},{canonical:"HOMA-IR",pattern:"high"}],
        "the metabolic markers", "because a doctor reads triglycerides, HDL, glucose and insulin resistance together as a cluster",
        "This cluster of markers describes a metabolic picture; the metabolic syndrome is defined by clinical criteria (IDF), so these values are a context note, not a diagnosis.", IDF, "a metabolic syndrome marker cluster"),
      mk("metsyn-tg-hdl-hscrp", [{canonical:"Triglycerides",pattern:"high"},{canonical:"HDL Cholesterol",pattern:"low"},{canonical:"hs-CRP",pattern:"high"}],
        "the lipid and inflammation markers", "because an atherogenic lipid balance and a raised inflammation marker are read together",
        "A high-triglyceride, low-HDL balance with raised inflammation describes a combination, not a cause or a risk figure.", IDF),
      mk("metsyn-ldl-nonhdl-hdl-glucose", [{canonical:"LDL Cholesterol",pattern:"high"},{canonical:"Non-HDL Cholesterol",pattern:"high"},{canonical:"HDL Cholesterol",pattern:"low"},{canonical:"Fasting Glucose",pattern:"high"}],
        "the cholesterol and glucose markers", "because these cardiovascular markers are read together, as the Lipid Association of India describes for the Indian population",
        "This combination describes the shape of several cardiovascular markers, not overall risk, which a doctor weighs with blood pressure, age and history.", LAI, "a combined cardiovascular-risk marker pattern"),
      mk("metsyn-hba1c-insulin-homa-glucose", [{canonical:"HbA1c",pattern:"high"},{canonical:"Fasting Insulin",pattern:"high"},{canonical:"HOMA-IR",pattern:"high"},{canonical:"Fasting Glucose",pattern:"high"}],
        "the glycaemic and insulin markers", "because average sugar, fasting glucose and insulin resistance are read together",
        "This describes an insulin-resistance-plus-glycaemic picture; what it means for you is a clinical judgement with repeat testing.", IDF, "an insulin resistance and glycaemic pattern"),
      mk("metsyn-urate-tg-glucose-triad", [{canonical:"Uric Acid",pattern:"high"},{canonical:"Triglycerides",pattern:"high"},{canonical:"Fasting Glucose",pattern:"high"}],
        "the urate, lipid and glucose markers", "because raised urate, triglycerides and glucose are a combination a doctor commonly sees together, including in Indian males",
        "This metabolic triad describes three markers moving together, not a cause or a diagnosis.", IDF),
    ];
  })(),

  // ===== NIGHT23 Task 26 — liver / kidney / cardiac cross-system rules =====
  ...((): CombinationRule[] => {
    const SP: Source = { body: "StatPearls", detail: "StatPearls, metabolic dysfunction-associated steatotic liver disease (MASLD)", year: "2023" };
    const KD: Source = { body: "KDIGO", detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease", year: "2024" };
    const AASLD: Source = { body: "AASLD", detail: "American Association for the Study of Liver Diseases, evaluation of abnormal liver chemistries", year: "2017" };
    const NCEP: Source = { body: "NCEP ATP III", detail: "National Cholesterol Education Program, Adult Treatment Panel III", year: "2002" };
    const mk = (id: string, params: RuleParam[], group: string, read: string, cannot: string, src: Source, pattern?: string, next?: string): CombinationRule => ({
      id, params,
      question: () => "Results across a few systems were flagged together — what does that combination describe?",
      groupLabel: group, readTogether: read, source: src,
      ...(pattern ? { patternName: pattern, patternSource: src } : {}),
      ...(next ? { nextTests: next, nextTestsSource: src } : {}),
      cannotConclude: cannot, ...(pattern ? { cannotConcludeSource: src } : {}),
    });
    return [
      mk("xsys-alt-ggt-tg-glucose-masld", [{canonical:"ALT (SGPT)",pattern:"high"},{canonical:"GGT",pattern:"high"},{canonical:"Triglycerides",pattern:"high"},{canonical:"Fasting Glucose",pattern:"high"}],
        "the liver and metabolic markers", "because raised liver enzymes alongside a metabolic picture are read together",
        "This describes a metabolic-plus-liver-enzyme picture; confirming fatty liver needs imaging and a doctor's assessment, not these values alone.", SP, "a metabolic fatty-liver (MASLD) context", "a liver ultrasound and a full metabolic review"),
      mk("xsys-albumin-bili-deritis-liver", [{canonical:"Albumin",pattern:"low"},{canonical:"Total Bilirubin",pattern:"high"},{canonical:"AST/ALT Ratio",pattern:"high"}],
        "the liver-function markers", "because a low albumin, a raised bilirubin and a higher AST/ALT ratio are read together as more than an isolated enzyme change",
        "These three together point a doctor to look more closely at liver function, but the cause and severity need imaging, history and further tests.", AASLD, "a liver-dysfunction pattern", "a full liver panel and imaging"),
      mk("xsys-creat-egfr-urate-kidney", [{canonical:"Creatinine",pattern:"high"},{canonical:"eGFR",pattern:"low"},{canonical:"Uric Acid",pattern:"high"}],
        "the kidney markers", "because creatinine, eGFR and urate are read together for kidney function and gout risk",
        "This describes kidney-function markers with a raised urate; what it means needs repeat testing and clinical context.", KD, "a kidney-function and gout-risk cluster", "a repeat eGFR and a urate review"),
      mk("xsys-hscrp-ldl-hdl-inflammatory", [{canonical:"hs-CRP",pattern:"high"},{canonical:"LDL Cholesterol",pattern:"high"},{canonical:"HDL Cholesterol",pattern:"low"}],
        "the inflammation and cholesterol markers", "because a raised inflammation marker with an atherogenic lipid balance is read together",
        "This describes an inflammatory-plus-atherogenic combination, not overall cardiovascular risk, which a doctor weighs with other factors.", NCEP),
      mk("xsys-egfr-bun-creat-ratio", [{canonical:"eGFR",pattern:"low"},{canonical:"BUN/Creatinine Ratio",pattern:"high"}],
        "the kidney markers", "because a low eGFR with a high BUN-to-creatinine ratio is noted together for a doctor's review",
        "Reduced filtering affects how metabolites are cleared, but a single set cannot tell you why — this is a note for discussion with your doctor, not a conclusion.", KD),
    ];
  })(),

  // ===== NIGHT23 Task 27 — oncology supportive rules (REVIEWER-GATED: reviewPending) =====
  // Wired but NOT surfaced in the summary until a clinician signs off. Non-specific
  // markers only; no condition is named; T2 reviewed line by line.
  {
    id: "onco-anc-esr-context",
    params: [{ canonical: "Absolute Neutrophil Count", pattern: "low" }, { canonical: "ESR", pattern: "high" }],
    question: () => "Two of my results were flagged together — what should I do with them?",
    groupLabel: "the neutrophil count and the inflammation marker",
    readTogether: "because a low neutrophil count alongside a raised inflammation marker is worth bringing to your treating team's attention together",
    source: { body: "BSH", detail: "British Society for Haematology, laboratory haematology guidance", year: "2021" },
    cannotConclude: "A low neutrophil count with a raised inflammation marker is a context note only; please bring both values to your treating team's attention at your next appointment, who will interpret them with your clinical picture.",
    reviewPending: true,
  },
  {
    id: "onco-ldh-hb-esr-context",
    params: [{ canonical: "LDH", pattern: "high" }, { canonical: "Hemoglobin", pattern: "low" }, { canonical: "ESR", pattern: "high" }],
    question: () => "A few of my results were flagged together — what does that mean for me?",
    groupLabel: "the LDH, haemoglobin and inflammation markers",
    readTogether: "because these markers are sometimes looked at together, though many ordinary things move them",
    source: { body: "BSH", detail: "British Society for Haematology, laboratory haematology guidance", year: "2021" },
    cannotConclude: "This combination of markers can arise in many conditions; your treating team will interpret them together with your clinical picture, and a single set cannot tell you the cause.",
    reviewPending: true,
  },

  // NIGHT5 Group D (Tasks 12-15) — rules 61-80.
  {
    id: "tsh-tg-hdl",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: ([tsh, tg, hdl]) =>
      `My TSH is high at ${fmt(tsh)}, my triglycerides are high at ${fmt(tg)} and my HDL is low at ${fmt(hdl)} — could my thyroid be shaping this lipid picture, and would sorting the thyroid help?`,
    groupLabel: "the thyroid and lipid markers",
    readTogether: "because a doctor reviews the thyroid result alongside the lipids",
    source: {
      body: "ATA",
      detail:
        "American Thyroid Association, association of subclinical hypothyroidism with atherogenic dyslipidaemia and lipid response to thyroid optimisation",
      year: "2014",
    },
    nextTests: "a repeat thyroid panel together with a fasting lipid profile",
    nextTestsSource: {
      body: "ATA",
      detail: "American Thyroid Association, guidance on repeat thyroid and lipid testing",
      year: "2014",
    },
  },
  {
    id: "tsh-egfr",
    params: [
      { canonical: "TSH", pattern: "high" },
      { canonical: "eGFR", pattern: "low" },
    ],
    question: ([tsh, egfr]) =>
      `My TSH is high at ${fmt(tsh)} and my eGFR is low at ${fmt(egfr)} — should my kidney result change how you read the thyroid number?`,
    groupLabel: "the thyroid and kidney-function markers",
    readTogether: "because a doctor reads the thyroid result in the context of kidney function",
    source: {
      body: "National Kidney Foundation",
      detail:
        "National Kidney Foundation, association of reduced kidney function with higher TSH and the need for kidney context when interpreting thyroid results",
      year: "2012",
    },
  },
  {
    id: "hba1c-tg-hdl",
    params: [
      { canonical: "HbA1c", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: ([hba1c, tg, hdl]) =>
      `My HbA1c is high at ${fmt(hba1c)}, my triglycerides are high at ${fmt(tg)} and my HDL is low at ${fmt(hdl)} — do these tend to travel together, and what would you look at next?`,
    groupLabel: "the blood-sugar and lipid markers",
    readTogether: "because a doctor reviews the sugar and lipid results side by side",
    source: {
      body: "ADA",
      detail:
        "American Diabetes Association, Standards of Care — high triglycerides with low HDL as the commonest lipid abnormality in type 2 diabetes",
      year: "2023",
    },
    patternName: "diabetic dyslipidaemia",
    patternSource: {
      body: "ADA",
      detail:
        "American Diabetes Association, Standards of Care — diabetic dyslipidaemia (high triglycerides, low HDL)",
      year: "2023",
    },
    cannotConclude:
      "These three values describe the shape of the sugar and lipid results together, not a diagnosis or your overall risk, which a doctor weighs with your history and further tests.",
    cannotConcludeSource: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care — limits of lipid and glucose values",
      year: "2023",
    },
  },
  {
    id: "hscrp-hba1c-tg",
    params: [
      { canonical: "hs-CRP", pattern: "high" },
      { canonical: "HbA1c", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
    ],
    question: ([crp, hba1c, tg]) =>
      `My hs-CRP is high at ${fmt(crp)}, my HbA1c is high at ${fmt(hba1c)} and my triglycerides are high at ${fmt(tg)} — read together, what should we make of this?`,
    groupLabel: "the inflammatory, blood-sugar and lipid markers",
    readTogether: "because a doctor reads the inflammatory, sugar and lipid results as one picture",
    source: {
      body: "American Heart Association",
      detail:
        "American Heart Association, scientific statement on the overlapping metabolic and inflammatory burden reflected by hs-CRP, glucose and triglycerides",
      year: "2003",
    },
  },
  {
    id: "vitd-tsh",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "TSH", pattern: "high" },
    ],
    question: ([vitd, tsh]) =>
      `My vitamin D is low at ${fmt(vitd)} and my TSH is high at ${fmt(tsh)} — is it worth looking at both together?`,
    groupLabel: "the vitamin D and thyroid markers",
    readTogether: "because a doctor may review the vitamin D and thyroid results together",
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, clinical practice guidance noting that vitamin D deficiency and subclinical hypothyroidism frequently co-occur (context only, no causal direction)",
      year: "2011",
    },
  },
  {
    id: "vitd-ca-alp",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" },
      { canonical: "Alkaline Phosphatase (ALP)", pattern: "high" },
    ],
    question: ([vitd, ca, alp]) =>
      `My vitamin D is low at ${fmt(vitd)}, my calcium is low at ${fmt(ca)} and my ALP is high at ${fmt(alp)} — what does this combination point you towards checking?`,
    groupLabel: "the vitamin D, calcium and ALP markers",
    readTogether: "because a doctor reads the vitamin D, calcium and ALP results as a group",
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, clinical practice guideline on evaluation of vitamin D deficiency with calcium and alkaline phosphatase",
      year: "2011",
    },
    patternName: "disordered bone metabolism",
    patternSource: {
      body: "Endocrine Society",
      detail: "Endocrine Society, clinical practice guideline on vitamin D and bone metabolism",
      year: "2011",
    },
    cannotConclude:
      "This trio describes the shape of the bone-related results together, not its cause, which a doctor confirms with your history and further tests.",
    cannotConcludeSource: {
      body: "Endocrine Society",
      detail: "Endocrine Society, clinical practice guideline — limits of vitamin D, calcium and ALP values",
      year: "2011",
    },
  },
  {
    id: "b12-folate-mcv",
    params: [
      { canonical: "Vitamin B12", pattern: "low" },
      { canonical: "Folate", pattern: "low" },
      { canonical: "MCV", pattern: "high" },
    ],
    question: ([b12, folate, mcv]) =>
      `My vitamin B12 is low at ${fmt(b12)}, my folate is low at ${fmt(folate)} and my MCV is high at ${fmt(mcv)} — should both deficiencies be addressed together?`,
    groupLabel: "the vitamin B12, folate and red-cell size markers",
    readTogether: "because a doctor reviews the B12, folate and red-cell size results together",
    source: {
      body: "British Society for Haematology",
      detail:
        "British Society for Haematology, guidelines for the diagnosis and treatment of cobalamin and folate disorders",
      year: "2014",
    },
    patternName: "combined megaloblastic anaemia",
    patternSource: {
      body: "British Society for Haematology",
      detail: "British Society for Haematology, guidelines on cobalamin and folate disorders",
      year: "2014",
    },
    cannotConclude:
      "These values describe the shape of the result; both deficiencies need addressing together, because treating one may mask the other, and the cause depends on further tests your doctor may order.",
    cannotConcludeSource: {
      body: "British Society for Haematology",
      detail: "British Society for Haematology, guidelines on cobalamin and folate disorders",
      year: "2014",
    },
  },
  {
    id: "ferritin-tg-ldl",
    params: [
      { canonical: "Ferritin", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "LDL Cholesterol", pattern: "high" },
    ],
    question: ([fer, tg, ldl]) =>
      `My ferritin is high at ${fmt(fer)}, my triglycerides are high at ${fmt(tg)} and my LDL is high at ${fmt(ldl)} — could these be linked, and what would you check?`,
    groupLabel: "the ferritin and lipid markers",
    readTogether: "because a doctor may review the ferritin result alongside the lipids",
    source: {
      body: "American Heart Association",
      detail:
        "American Heart Association, population data associating elevated ferritin with dyslipidaemia, possibly reflecting metabolic inflammation",
      year: "2003",
    },
  },
  {
    id: "vitd-ca-alp-normal",
    params: [
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" },
      { canonical: "Alkaline Phosphatase (ALP)", pattern: "normal" },
    ],
    question: ([vitd, ca, alp]) =>
      `My vitamin D is low at ${fmt(vitd)} and my calcium is low at ${fmt(ca)}, but my ALP is normal at ${fmt(alp)} — does the normal ALP change how you read the other two?`,
    groupLabel: "the vitamin D, calcium and ALP markers",
    readTogether: "because a doctor reads the vitamin D, calcium and ALP results as a group",
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, clinical practice guideline on evaluation of vitamin D deficiency with calcium and alkaline phosphatase — an ALP not yet raised may indicate an earlier stage or a different cause",
      year: "2011",
    },
  },
  {
    id: "iron-ferritin-tsat-hb-normal",
    params: [
      { canonical: "Serum Iron", pattern: "low" },
      { canonical: "Ferritin", pattern: "low" },
      { canonical: "Transferrin Saturation", pattern: "low" },
      { canonical: "Hemoglobin", pattern: "normal" },
    ],
    question: ([iron, fer, tsat, hb]) =>
      `My serum iron is low at ${fmt(iron)}, my ferritin is low at ${fmt(fer)} and my transferrin saturation is low at ${fmt(tsat)}, but my haemoglobin is normal at ${fmt(hb)} — could my iron stores be running down before my blood count shows it?`,
    groupLabel: "the iron-study markers and the blood count",
    readTogether: "because a doctor reads the iron studies alongside the blood count",
    source: {
      body: "British Society for Haematology",
      detail:
        "British Society for Haematology, guideline for the laboratory diagnosis of functional iron deficiency — stores fall before the blood count is affected",
      year: "2013",
    },
    patternName: "iron depletion before anaemia",
    patternSource: {
      body: "British Society for Haematology",
      detail: "British Society for Haematology, guideline for the laboratory diagnosis of functional iron deficiency",
      year: "2013",
    },
    cannotConclude:
      "Low iron stores with a normal blood count describe the shape of the result — the stores are depleted before the count changes — not the cause, which a doctor confirms with your history and further tests.",
    cannotConcludeSource: {
      body: "British Society for Haematology",
      detail: "British Society for Haematology, guideline for the laboratory diagnosis of functional iron deficiency",
      year: "2013",
    },
  },
  {
    id: "ggt-tg-glucose-alt-normal",
    params: [
      { canonical: "GGT", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "Fasting Glucose", pattern: "high" },
      { canonical: "ALT (SGPT)", pattern: "normal" },
    ],
    question: ([ggt, tg, glu, alt]) =>
      `My GGT is high at ${fmt(ggt)}, my triglycerides are high at ${fmt(tg)} and my fasting glucose is high at ${fmt(glu)}, while my ALT is normal at ${fmt(alt)} — does this combination warrant a closer look at my liver?`,
    groupLabel: "the GGT, lipid, blood-sugar and ALT markers",
    readTogether: "because a doctor reads the GGT alongside the metabolic results and the other liver enzyme",
    source: {
      body: "AASLD",
      detail:
        "AASLD practice guidance on metabolic dysfunction-associated steatotic liver disease — GGT can rise early, before ALT",
      year: "2023",
    },
    patternName: "early metabolic fatty liver (MASLD)",
    patternSource: {
      body: "AASLD",
      detail: "AASLD practice guidance on metabolic dysfunction-associated steatotic liver disease",
      year: "2023",
    },
    cannotConclude:
      "These values describe the shape of the result — GGT rising before ALT — not a diagnosis, which a doctor confirms with imaging, history and further tests.",
    cannotConcludeSource: {
      body: "AASLD",
      detail: "AASLD practice guidance on metabolic dysfunction-associated steatotic liver disease",
      year: "2023",
    },
  },
  {
    id: "alp-ggt-alt-ast-cholestatic",
    params: [
      { canonical: "Alkaline Phosphatase (ALP)", pattern: "high" },
      { canonical: "GGT", pattern: "high" },
      { canonical: "ALT (SGPT)", pattern: "normal" },
      { canonical: "AST (SGOT)", pattern: "normal" },
    ],
    question: ([alp, ggt, alt, ast]) =>
      `My ALP is high at ${fmt(alp)} and my GGT is high at ${fmt(ggt)}, while my ALT is normal at ${fmt(alt)} and my AST normal at ${fmt(ast)} — could this point more to the bile ducts than the liver cells?`,
    groupLabel: "the ALP, GGT and liver-cell enzyme markers",
    readTogether: "because a doctor reads ALP and GGT alongside the liver-cell enzymes",
    source: {
      body: "AASLD",
      detail:
        "AASLD guidance on the evaluation of abnormal liver chemistries — a raised ALP with GGT and normal ALT/AST suggests a bile-duct rather than liver-cell origin",
      year: "2017",
    },
    patternName: "cholestatic pattern",
    patternSource: {
      body: "AASLD",
      detail: "AASLD guidance on the evaluation of abnormal liver chemistries",
      year: "2017",
    },
    cannotConclude:
      "This combination describes the shape of the liver results — pointing towards the bile ducts rather than the liver cells — not the cause, which a doctor confirms with imaging and further tests.",
    cannotConcludeSource: {
      body: "AASLD",
      detail: "AASLD guidance on the evaluation of abnormal liver chemistries",
      year: "2017",
    },
  },
  {
    id: "albumin-protein-enzymes-normal",
    params: [
      { canonical: "Albumin", pattern: "low" },
      { canonical: "Total Protein", pattern: "low" },
      { canonical: "ALT (SGPT)", pattern: "normal" },
      { canonical: "AST (SGOT)", pattern: "normal" },
    ],
    question: ([alb, tp, alt, ast]) =>
      `My albumin is low at ${fmt(alb)} and my total protein is low at ${fmt(tp)}, but my ALT is normal at ${fmt(alt)} and my AST normal at ${fmt(ast)} — with the enzymes normal, where would you look for the cause?`,
    groupLabel: "the protein and liver-enzyme markers",
    readTogether: "because a doctor reads the protein results alongside the liver enzymes",
    source: {
      body: "AASLD",
      detail:
        "AASLD guidance on the evaluation of abnormal liver chemistries — normal enzymes suggest intact liver cells, so low proteins may reflect nutrition or absorption rather than liver disease",
      year: "2017",
    },
  },
  {
    id: "alt-ast-deritis-low",
    params: [
      { canonical: "ALT (SGPT)", pattern: "high" },
      { canonical: "AST (SGOT)", pattern: "high" },
      { canonical: "AST/ALT Ratio", pattern: "low" },
    ],
    question: ([alt, ast, ratio]) =>
      `My ALT is high at ${fmt(alt)}, my AST is high at ${fmt(ast)} and my AST/ALT ratio is low at ${fmt(ratio)} — what does this combination suggest we look into?`,
    groupLabel: "the liver-cell enzymes and their ratio",
    readTogether: "because a doctor reads the two liver-cell enzymes together with their ratio",
    source: {
      body: "AASLD",
      detail:
        "AASLD guidance on the evaluation of abnormal liver chemistries — a ratio under 1 is typical of viral or non-alcoholic causes",
      year: "2017",
    },
    patternName: "acute hepatocellular pattern",
    patternSource: {
      body: "AASLD",
      detail: "AASLD guidance on the evaluation of abnormal liver chemistries",
      year: "2017",
    },
    cannotConclude:
      "This combination describes the shape of the liver-cell results — a ratio under 1 is typical of viral or non-alcoholic causes — not a diagnosis, which a doctor confirms with history and further tests.",
    cannotConcludeSource: {
      body: "AASLD",
      detail: "AASLD guidance on the evaluation of abnormal liver chemistries",
      year: "2017",
    },
  },
  {
    id: "bilirubin-low-enzymes-normal",
    params: [
      { canonical: "Total Bilirubin", pattern: "low" },
      { canonical: "ALT (SGPT)", pattern: "normal" },
      { canonical: "AST (SGOT)", pattern: "normal" },
    ],
    question: ([bili, alt, ast]) =>
      `My total bilirubin is low at ${fmt(bili)}, with my ALT normal at ${fmt(alt)} and my AST normal at ${fmt(ast)} — is a slightly low bilirubin anything to worry about?`,
    groupLabel: "the bilirubin and liver-enzyme markers",
    readTogether: "because a doctor reads the bilirubin alongside the liver enzymes",
    source: {
      body: "AASLD",
      detail:
        "AASLD guidance on the evaluation of abnormal liver chemistries — a mildly low bilirubin is common and usually benign, worth noting only alongside other abnormal markers",
      year: "2017",
    },
  },
  {
    id: "insulin-homair-s-glucose",
    params: [
      { canonical: "Fasting Insulin", pattern: "high" },
      { canonical: "HOMA-IR", pattern: "high" },
      { canonical: "Insulin Sensitivity (%S)", pattern: "low" },
      { canonical: "Fasting Glucose", pattern: "high" },
    ],
    question: ([ins, homa, s, glu]) =>
      `My fasting insulin is high at ${fmt(ins)}, my HOMA-IR is high at ${fmt(homa)}, my insulin sensitivity is low at ${fmt(s)} and my fasting glucose is high at ${fmt(glu)} — do these four together tell you more than any one alone?`,
    groupLabel: "the insulin, HOMA-IR, insulin-sensitivity and glucose markers",
    readTogether: "because a doctor reads these four results together rather than one at a time",
    source: {
      body: "ADA",
      detail:
        "American Diabetes Association, Standards of Care — assessment of insulin resistance using fasting insulin, HOMA-IR, insulin sensitivity and glucose",
      year: "2023",
    },
    patternName: "insulin resistance",
    patternSource: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care — insulin resistance",
      year: "2023",
    },
    cannotConclude:
      "These four values describe the shape of the result — clearer together than any one alone — not a diagnosis, which a doctor confirms with your history and further tests.",
    cannotConcludeSource: {
      body: "ADA",
      detail: "American Diabetes Association, Standards of Care — limits of insulin and glucose values",
      year: "2023",
    },
  },
  {
    id: "urate-tg-glucose-hdl",
    params: [
      { canonical: "Uric Acid", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "Fasting Glucose", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
    ],
    question: ([ua, tg, glu, hdl]) =>
      `My uric acid is high at ${fmt(ua)}, my triglycerides are high at ${fmt(tg)} and my fasting glucose is high at ${fmt(glu)}, while my HDL is low at ${fmt(hdl)} — do these tend to cluster, and what would you watch?`,
    groupLabel: "the uric acid, lipid and blood-sugar markers",
    readTogether: "because a doctor reads the uric acid alongside the lipid and sugar results",
    source: {
      body: "EULAR",
      detail:
        "EULAR recommendations for the management of gout — clustering of raised uric acid with high triglycerides, high glucose and low HDL, each component compounding cardiovascular risk",
      year: "2016",
    },
    patternName: "metabolic-gout cluster",
    patternSource: {
      body: "EULAR",
      detail: "EULAR recommendations for the management of gout",
      year: "2016",
    },
    cannotConclude:
      "These values describe the shape of the result — a cluster where each component compounds cardiovascular risk — not a diagnosis, which a doctor confirms with your history and further tests.",
    cannotConcludeSource: {
      body: "EULAR",
      detail: "EULAR recommendations for the management of gout — limits of the values",
      year: "2016",
    },
  },
  {
    id: "anc-esr-hscrp",
    params: [
      { canonical: "Absolute Neutrophil Count", pattern: "low" },
      { canonical: "ESR", pattern: "high" },
      { canonical: "hs-CRP", pattern: "high" },
    ],
    question: ([anc, esr, crp]) =>
      `My absolute neutrophil count is low at ${fmt(anc)}, while my ESR is high at ${fmt(esr)} and my hs-CRP is high at ${fmt(crp)} — should we discuss this combination with the treating team?`,
    groupLabel: "the neutrophil count and inflammatory markers",
    readTogether: "because a doctor reads the neutrophil count alongside the inflammatory markers",
    source: {
      body: "British Society for Haematology",
      detail:
        "British Society for Haematology, guidance on the investigation of neutropenia read together with inflammatory markers",
      year: "2021",
    },
  },
  {
    id: "ldh-albumin-esr",
    params: [
      { canonical: "LDH", pattern: "high" },
      { canonical: "Albumin", pattern: "low" },
      { canonical: "ESR", pattern: "high" },
    ],
    question: ([ldh, alb, esr]) =>
      `My LDH is high at ${fmt(ldh)}, my albumin is low at ${fmt(alb)} and my ESR is high at ${fmt(esr)} — taken together, is this worth a closer look?`,
    groupLabel: "the LDH, albumin and ESR markers",
    readTogether: "because a doctor reads these three results together rather than one at a time",
    source: {
      body: "NACB",
      detail:
        "National Academy of Clinical Biochemistry, laboratory medicine practice guidelines — LDH, albumin and ESR are individually non-specific but together may reflect a significant systemic process",
      year: "2011",
    },
  },
  {
    id: "calcium-pth-inverse",
    params: [
      { canonical: "Calcium", pattern: "high" },
      { canonical: "Parathyroid Hormone (PTH)", pattern: "low" },
    ],
    question: ([ca, pth]) =>
      `My calcium is high at ${fmt(ca)} while my PTH is low at ${fmt(pth)} — I understand these usually move together, so what should we make of them moving apart?`,
    groupLabel: "the calcium and parathyroid-hormone markers",
    readTogether: "because a doctor reads calcium and PTH alongside each other, watching how they move relative to one another",
    source: {
      body: "Endocrine Society",
      detail:
        "Endocrine Society, clinical practice guidance on interpreting calcium alongside parathyroid hormone — normally they move together, so a rising calcium with a falling PTH needs clinical context",
      year: "2011",
    },
  },
  // NIGHT6 Task 8 — rules 81–100 (80 → 100), lib/questions/combinations-night6.ts.
  ...NIGHT6_COMBINATION_RULES,
];
