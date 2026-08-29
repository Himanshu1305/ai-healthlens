/**
 * tests/fixtures/resultsfix.ts — the EXACT shape of the founder's report
 * 68d4cd08-…, pulled verbatim from the live production database (resultsfix
 * Phase 0.4). This is the shape that was live when the crash was reported, so it
 * appears in the suite verbatim.
 *
 * Facts about this report (live): owned, status=complete, input_kind=image,
 * analysis prompt_version=v3, BOTH `summary` and `reportSummary` present, 3
 * analysis parameters (Hemoglobin borderline_low, RBC low, Platelet Count
 * normal) over 18 deterministic report_parameters rows.
 */
import type { AnalysisOutput } from "@/lib/types";
import type { DbReportParameter } from "@/lib/results/build";

/** The founder's v3 analysis output, verbatim (summary + reportSummary both present). */
export const FOUNDER_V3_ANALYSIS: AnalysisOutput = {
  summary:
    "Two of your blood markers are slightly below the lab reference ranges. Your platelet count is within the standard range. These findings are worth discussing with your doctor to understand what they mean for you.",
  language: "en",
  reportSummary:
    "Your RBC is below your lab's range, at 3.53 million/µL. Your Hemoglobin is a little below your lab's range, at 11.4 g/dL.",
  urgentCare: false,
  parameters: [
    {
      canonicalName: "Hemoglobin",
      direction: "balance",
      flagContext: "borderline_low",
      inPlainWords:
        "This protein in red blood cells carries oxygen from your lungs to the rest of your body.",
      whatItMeasures:
        "It measures the amount of oxygen-carrying protein in your blood.",
      whatYourValueMeans:
        "Your level of 11.4 g/dL sits just below the lab reference range of 12 to 15 g/dL.",
      explanation:
        "Your level of 11.4 g/dL sits just below the lab reference range of 12 to 15 g/dL.",
      lifestyle: {
        diet: [
          "Include iron-rich foods such as lentils (dal), spinach (palak), and jaggery in your daily meals.",
        ],
        exercise: ["Choose light to moderate physical activities such as walking or gentle yoga."],
        other: ["Discuss any potential supplements with your doctor before starting them."],
        sleep: ["Aim for 7 to 8 hours of restful sleep every night to help your body recover."],
      },
    },
    {
      canonicalName: "RBC",
      direction: "balance",
      flagContext: "low",
      inPlainWords:
        "These cells carry oxygen throughout your body to keep your tissues healthy.",
      whatItMeasures: "It counts the total number of red blood cells in your blood sample.",
      whatYourValueMeans:
        "Your count of 3.53 million/µL is lower than the lab reference range of 3.8 to 4.8 million/µL.",
      explanation:
        "Your count of 3.53 million/µL is lower than the lab reference range of 3.8 to 4.8 million/µL.",
      lifestyle: {
        diet: ["Eat a balanced diet with green leafy sabzis, beans, and whole grains."],
        exercise: ["Maintain a steady routine of low-intensity exercises like strolling."],
        other: ["Drink plenty of water throughout the day to stay well hydrated."],
        sleep: ["Keep a regular bedtime to support healthy red blood cell production."],
      },
    },
    {
      canonicalName: "Platelet Count",
      direction: "balance",
      flagContext: "normal",
      inPlainWords:
        "These tiny cell fragments help your blood clot to stop bleeding when you get a cut.",
      whatItMeasures: "It measures the concentration of clotting cells in your blood.",
      whatYourValueMeans:
        "Your level of 1.51 /µL falls within the lab standard range of 1.5 to 4 /µL.",
      explanation: "Your level of 1.51 /µL falls within the lab standard range of 1.5 to 4 /µL.",
      lifestyle: {
        diet: ["Continue eating a wide variety of fresh vegetables, fruits, and whole foods."],
        exercise: ["Keep up with your regular, comfortable exercise routine."],
        other: ["Take standard care to avoid injuries or deep cuts during daily tasks."],
        sleep: ["Maintain consistent sleep habits to help your immune and blood systems."],
      },
    },
  ],
  overallLifestyle: {
    diet: ["Include a mix of iron-rich foods like dal, palak, and beetroot in your regular diet."],
    exercise: ["Engage in moderate physical activity like walking for 30 minutes most days."],
    yoga: [],
    sleep: ["Target 7 to 8 hours of sound sleep each night to help your body restore energy."],
  },
  doctorDiscussionPoints: [
    "My RBC is 3.53 million/µL, which is below the range (3.8–4.8 million/µL) — what does that mean for me specifically?",
    "My Hemoglobin is 11.4 g/dL, which is just below the range (12–15 g/dL) — what does that mean for me specifically?",
    "Which of my results should be repeated, and when?",
  ],
  questionGroups: [
    {
      group: "about_this_result",
      questions: [
        "My RBC is 3.53 million/µL, which is below the range (3.8–4.8 million/µL) — what does that mean for me specifically?",
        "My Hemoglobin is 11.4 g/dL, which is just below the range (12–15 g/dL) — what does that mean for me specifically?",
      ],
    },
    {
      group: "what_to_do_next",
      questions: ["Given my out-of-range results, is there anything you would suggest I do or change?"],
    },
    { group: "about_retesting", questions: ["Which of my results should be repeated, and when?"] },
  ],
};

/** A `report_parameters` row builder with the founder-report defaults. */
export function dbRow(over: Partial<DbReportParameter> = {}): DbReportParameter {
  return {
    parameter_id: "p-generic",
    raw_name: "Parameter",
    value: 1,
    canonical_value: 1,
    unit: "unit",
    ref_low: 0,
    ref_high: 10,
    ref_source: "printed_range",
    flag: "normal",
    quality_flags: [],
    parameters: { display_name: "Parameter", canonical_unit: "unit" },
    ...over,
  };
}

/**
 * The 18 deterministic report_parameters rows for the founder report, verbatim.
 * Tuple: [rawName, displayName, value, unit, refLow, refHigh, flag]. `displayName`
 * is the dictionary canonical the card renders (and the analysis keys on) — e.g.
 * raw "RBC COUNT" matches the dictionary "RBC", which is the analysis param name.
 */
export const FOUNDER_ROWS: DbReportParameter[] = (
  [
    ["Hemoglobin", "Hemoglobin", 11.4, "gm/dL", 12, 15, "borderline_low"],
    ["Hematocrit", "Hematocrit", 34.7, "%", 36, 46, "borderline_low"],
    ["RBC COUNT", "RBC", 3.53, "Millions/cumm", 3.8, 4.8, "low"],
    ["MCV", "MCV", 98.3, "fL", 83, 101, "normal"],
    ["MCH", "MCH", 32.3, "pg", 27, 32, "borderline_high"],
    ["MCHC", "MCHC", 32.9, "gm/dL", 31.5, 34.5, "normal"],
    ["RDW-CV", "RDW", 14.6, "%", 7.5, 15.5, "normal"],
    ["Total Leucocyte Count", "WBC", 5310, "/cumm", 4000, 10000, "normal"],
    ["Neutrophils", "Neutrophils", 52.6, "%", 40, 80, "normal"],
    ["Lymphocytes", "Lymphocytes", 29.8, "%", 20, 40, "normal"],
    ["Monocytes", "Monocytes", 10.4, "%", 2, 10, "borderline_high"],
    ["Eosinophils", "Eosinophils", 6.4, "%", 1, 6, "high"],
    ["Basophils", "Basophils", 0.8, "%", 0, 1, "normal"],
    ["Absolute Neutrophil Count", "Absolute Neutrophil Count", 2800, "/cumm", 2000, 7000, "normal"],
    ["Absolute Lymphocyte Count", "Absolute Lymphocyte Count", 1580, "/cumm", 1000, 3000, "normal"],
    ["Platelet Count", "Platelet Count", 1.51, "Lakhs/cumm", 1.5, 4, "normal"],
    ["Mean Platelet Volume", "MPV", 13.1, "fL", 7, 11, "high"],
    ["Eosinophils Absolute", "Absolute Eosinophil Count", 340, "/cumm", 20, 500, "normal"],
  ] as const
).map(([raw, display, value, unit, lo, hi, flag], i) =>
  dbRow({
    parameter_id: `founder-${i}`,
    raw_name: raw,
    value,
    canonical_value: value,
    unit,
    ref_low: lo,
    ref_high: hi,
    flag,
    parameters: { display_name: display, canonical_unit: unit },
  }),
);

/** A v2-shape analysis (summary present, reportSummary ABSENT). */
export function analysisV2(over: Partial<AnalysisOutput> = {}): AnalysisOutput {
  const { reportSummary, ...rest } = FOUNDER_V3_ANALYSIS;
  void reportSummary;
  return { ...rest, ...over };
}
