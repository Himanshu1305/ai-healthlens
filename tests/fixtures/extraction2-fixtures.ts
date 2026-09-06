/**
 * tests/fixtures/extraction2-fixtures.ts — the EXTRACTION2 fixture set, built from
 * the founder's real reports verbatim (line breaks included). Every fixture must
 * pass through the new structured path before Phase 9 deploy (spec §"THE FIXTURE
 * SET"). Expected values are the SOURCE OF TRUTH — never edited to match wrong
 * output.
 */

export interface FixtureRowExpect {
  name: RegExp;
  value?: number | null;
  unit?: string;
  refLow?: number | null;
  refHigh?: number | null;
  resultType?: "numeric" | "qualitative";
  valueText?: RegExp | string;
  valueOperator?: "none" | "lessThan" | "greaterThan";
  refTextContains?: string[];
}

export interface FixtureExpect {
  rows?: FixtureRowExpect[];
  mustNotContainName?: string[];
  minRows?: number;
  afterDedupe?: FixtureRowExpect[];
  afterDedupeCount?: number;
}

export interface Fixture {
  id: string;
  text: string;
  expect: FixtureExpect;
}

export const FIXTURES: Fixture[] = [
  // ---- THE TWO NEW BUGS (TATA 1mg) ----
  {
    id: "1mg-lab-name-not-a-parameter",
    text: "TATA 1mg Labs\nTransferrin Saturation\n28.4 %\n20 - 50",
    expect: {
      mustNotContainName: ["1mg", "TATA 1mg", "1 MG"],
      rows: [{ name: /transferrin/i, value: 28.4, unit: "%", refLow: 20, refHigh: 50 }],
    },
  },
  {
    id: "1mg-vitamin-d-named-bands",
    text:
      "Vitamin D (25-OH) 31.9 ng/mL Deficiency:< 20,\n" +
      "Insufficiency:20-29,\n" +
      "Sufficiency:30 - 100,\n" +
      "Toxicity possible:> 100",
    expect: {
      rows: [
        {
          name: /vitamin d/i,
          value: 31.9,
          unit: "ng/mL",
          refLow: 30,
          refHigh: 100,
          refTextContains: ["Deficiency", "Sufficiency", "Toxicity"],
        },
      ],
    },
  },

  // ---- EXTRACTION SESSION FIXTURES (must not regress) ----
  {
    id: "medplus-split-unit-millions",
    text: "RBC COUNT\nMethod: HD focussed DC Detection\n4.31 Millions/\ncumm\n3.8 - 4.8",
    expect: { rows: [{ name: /rbc/i, value: 4.31, unit: "Millions/cumm", refLow: 3.8, refHigh: 4.8 }] },
  },
  {
    id: "medplus-lakhs-unspaced-hyphen",
    text: "Platelet Count\nMethod: HD focussed DC Detection\n4.73 Lakhs/\ncumm\n1.5-4.0",
    expect: { rows: [{ name: /platelet/i, value: 4.73, unit: "Lakhs/cumm", refLow: 1.5, refHigh: 4.0 }] },
  },
  {
    id: "medplus-inline-range",
    text: "Glucose - Fasting\nMethod: Hexokinase\n122 mg/dL 70-100",
    expect: { rows: [{ name: /glucose/i, value: 122, unit: "mg/dL", refLow: 70, refHigh: 100 }] },
  },
  {
    id: "medplus-hba1c-interpretation-table",
    text:
      "Hemoglobin A1c\nMethod: HPLC\n6.6 % 0-5.7\n" +
      "Interpretation of Results\nResult (%) Interpretation\n" +
      "< 5.7 (<39 mmol/mol) : Normal\n" +
      "5.7 - 6.4 (39-47 mmol/mol) : Prediabetes\n" +
      ">=6.5 (48 mmol/mol) : Diabetes",
    expect: {
      rows: [{ name: /a1c/i, value: 6.6, unit: "%", refLow: 0, refHigh: 5.7 }],
      mustNotContainName: ["Interpretation of Results", "Result (%)"],
    },
  },

  // ---- RANGES SESSION FIXTURES (must not regress) ----
  {
    id: "uric-acid-simple",
    text: "Uric Acid\nUricase\n4.4 mg/dL\n3.5 - 8.5",
    expect: { rows: [{ name: /uric/i, value: 4.4, refLow: 3.5, refHigh: 8.5 }] },
  },
  {
    id: "cholesterol-desirable-band",
    text:
      "Cholesterol - Total 164 mg/dL Low (desirable): < 200\n" +
      "Moderate (borderline) 200–239 mg/dL\nHigh: >/= 240 mg/dL",
    expect: { rows: [{ name: /cholesterol/i, value: 164, refLow: null, refHigh: 200 }] },
  },
  {
    id: "triglycerides-normal-band",
    text:
      "Triglycerides 83 mg/dL Normal: <150,\nBorderline: 150 - 199,\n" +
      "High:200-499,\nVery High>=500",
    expect: { rows: [{ name: /triglycerides/i, value: 83, refLow: null, refHigh: 150 }] },
  },
  {
    id: "hdl-lower-bound",
    text: "Cholesterol - HDL 26 mg/dL High risk <40mg/dL\nLow risk>=40mg/dL",
    expect: { rows: [{ name: /hdl/i, value: 26, refLow: 40, refHigh: null }] },
  },

  // ---- QUALITATIVE RESULTS (currently DROPPED — a real gap) ----
  {
    id: "qualitative-serology",
    text: "HIV I & II Antibody\nMethod: CLIA\nNon-Reactive\nNon-Reactive",
    expect: { rows: [{ name: /hiv/i, resultType: "qualitative", value: null, valueText: /non-reactive/i }] },
  },
  {
    id: "qualitative-urine-panel",
    text:
      "URINE ROUTINE\nColour  Pale Yellow\nAppearance  Clear\n" +
      "Protein  Nil\nGlucose  Nil\nPus Cells  2-3 /hpf",
    expect: {
      minRows: 5,
      rows: [{ name: /protein/i, resultType: "qualitative", valueText: /nil/i }],
    },
  },
  {
    id: "qualitative-blood-group",
    text: "Blood Group & Rh Typing\nB Positive",
    expect: { rows: [{ name: /blood group/i, resultType: "qualitative", valueText: /b positive/i }] },
  },

  // ---- DETECTION LIMITS (clinically material) ----
  {
    id: "detection-limit-below",
    text: "TSH\nMethod: CLIA\n<0.005 µIU/mL\n0.35 - 5.50",
    expect: {
      rows: [
        { name: /tsh/i, value: 0.005, valueOperator: "lessThan", valueText: "<0.005", refLow: 0.35, refHigh: 5.5 },
      ],
    },
  },
  {
    id: "detection-limit-above",
    text: "D-Dimer\n>10000 ng/mL\n< 500",
    expect: {
      rows: [{ name: /d-dimer/i, value: 10000, valueOperator: "greaterThan", valueText: ">10000" }],
    },
  },

  // ---- NUMBER FORMATTING ----
  {
    id: "indian-thousands-separator",
    text: "Platelet Count\n1,50,000 /cumm\n1,50,000 - 4,50,000",
    expect: { rows: [{ name: /platelet/i, value: 150000, refLow: 150000, refHigh: 450000 }] },
  },

  // ---- REPEATED PARAMETER (summary + detail page) ----
  {
    id: "same-parameter-twice",
    text: "SUMMARY\nHaemoglobin 13.2\n\n...\n\nDETAIL\nHaemoglobin\nMethod: Photometric\n13.2 g/dL\n13.0 - 17.0",
    expect: {
      afterDedupe: [{ name: /haemoglobin|hemoglobin/i, value: 13.2, refLow: 13.0, refHigh: 17.0 }],
      afterDedupeCount: 1,
    },
  },

  // ---- LONG AND AWKWARD NAMES ----
  {
    id: "very-long-parameter-name",
    text: "25-Hydroxy Vitamin D (Cholecalciferol) Total, Serum\n31.9 ng/mL\nSufficiency: 30 - 100",
    expect: { rows: [{ name: /vitamin d|hydroxy/i, value: 31.9, refLow: 30, refHigh: 100 }] },
  },

  // ---- ANTI-HALLUCINATION FIXTURES ----
  {
    id: "no-range-printed",
    text: "Serum Osmolality\n289 mOsm/kg",
    expect: { rows: [{ name: /osmolality/i, value: 289, refLow: null, refHigh: null }] },
  },
  {
    id: "header-and-footer-noise",
    text:
      "SRL Diagnostics Pvt Ltd\nNABL Accredited\n" +
      "Page 1 of 13\nPhone: 022-1234-5678\n" +
      "Haemoglobin 13.2 g/dL 13.0 - 17.0",
    expect: {
      rows: [{ name: /haemoglobin|hemoglobin/i, value: 13.2 }],
      mustNotContainName: ["SRL", "NABL", "Page 1", "Phone"],
    },
  },
];
