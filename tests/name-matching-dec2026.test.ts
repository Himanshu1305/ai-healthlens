import { describe, expect, it } from "vitest";
import { canonicalizeRows } from "@/lib/pipeline/canonicalize";
import { nameCandidates, collapseDots } from "@/lib/parameters/name-candidates";
import { parseResolution } from "@/lib/parameters/ai-resolve";

/**
 * DEC 2026 — printed names that real reports showed as "we don't recognise this
 * test". The dictionary below mirrors production canonical/display names (no
 * synonyms), so these pass on the name ladder alone.
 */
const PARAMS: Array<[string, string]> = [["hemoglobin", "Hemoglobin"], ["rbc", "RBC"], ["wbc", "WBC"], ["platelet_count", "Platelet Count"], ["hematocrit_pcv", "Hematocrit (PCV)"], ["mcv", "MCV"], ["mch", "MCH"], ["mchc", "MCHC"], ["rdw", "RDW"], ["neutrophils", "Neutrophils"], ["lymphocytes", "Lymphocytes"], ["monocytes", "Monocytes"], ["eosinophils", "Eosinophils"], ["basophils", "Basophils"], ["esr", "ESR"], ["mpv", "MPV"], ["pdw", "PDW"], ["absolute_neutrophil_count", "Absolute Neutrophil Count"], ["absolute_lymphocyte_count", "Absolute Lymphocyte Count"], ["reticulocyte_count", "Reticulocyte Count"], ["nucleated_rbc", "Nucleated RBC"], ["ldl_cholesterol", "LDL Cholesterol"], ["hdl_cholesterol", "HDL Cholesterol"], ["triglycerides", "Triglycerides"], ["total_cholesterol", "Total Cholesterol"], ["non_hdl_cholesterol", "Non-HDL Cholesterol"], ["vldl_cholesterol", "VLDL Cholesterol"], ["tc_hdl_ratio", "TC/HDL Ratio"], ["lipoprotein_a", "Lipoprotein(a)"], ["apolipoprotein_b", "Apolipoprotein B"], ["apolipoprotein_a1", "Apolipoprotein A1"], ["apob_apoa1_ratio", "ApoB/ApoA1 Ratio"], ["serum_iron", "Serum Iron"], ["ferritin", "Ferritin"], ["tibc", "TIBC"], ["uibc", "UIBC"], ["transferrin_saturation", "Transferrin Saturation"], ["transferrin", "Transferrin"], ["total_bilirubin", "Total Bilirubin"], ["direct_bilirubin", "Direct Bilirubin"], ["indirect_bilirubin", "Indirect Bilirubin"], ["alt_sgpt", "ALT (SGPT)"], ["ast_sgot", "AST (SGOT)"], ["alkaline_phosphatase_alp", "Alkaline Phosphatase (ALP)"], ["ggt", "GGT"], ["total_protein", "Total Protein"], ["albumin", "Albumin"], ["globulin", "Globulin"], ["a_g_ratio", "A/G Ratio"], ["ast_alt_ratio", "AST/ALT Ratio"], ["ammonia", "Ammonia"], ["creatinine", "Creatinine"], ["urea", "Urea"], ["uric_acid", "Uric Acid"], ["egfr", "eGFR"], ["cystatin_c", "Cystatin C"], ["bun_creatinine_ratio", "BUN/Creatinine Ratio"], ["beta_2_microglobulin", "Beta-2 Microglobulin"], ["tsh", "TSH"], ["total_t3", "Total T3"], ["total_t4", "Total T4"], ["free_t3_ft3", "Free T3 (FT3)"], ["free_t4_ft4", "Free T4 (FT4)"], ["anti_tpo_antibody", "Anti-TPO Antibody"], ["thyroglobulin", "Thyroglobulin"], ["anti_thyroglobulin_antibody", "Anti-Thyroglobulin Antibody"], ["reverse_t3", "Reverse T3"], ["fasting_glucose", "Fasting Glucose"], ["postprandial_glucose", "Postprandial Glucose"], ["random_glucose", "Random Glucose"], ["hba1c", "HbA1c"], ["fasting_insulin", "Fasting Insulin"], ["homa_ir", "HOMA-IR"], ["c_peptide", "C-Peptide"], ["ogtt", "OGTT"], ["estimated_average_glucose", "Estimated Average Glucose"], ["fructosamine", "Fructosamine"], ["glucose_challenge_test", "Glucose Challenge Test"], ["vitamin_d", "Vitamin D (25-OH)"], ["vitamin_b12", "Vitamin B12"], ["folate", "Folate"], ["vitamin_b6", "Vitamin B6"], ["vitamin_a", "Vitamin A"], ["vitamin_e", "Vitamin E"], ["vitamin_k", "Vitamin K"], ["vitamin_c", "Vitamin C"], ["vitamin_b1_thiamine", "Vitamin B1 (Thiamine)"], ["vitamin_b2_riboflavin", "Vitamin B2 (Riboflavin)"], ["calcium", "Calcium"], ["ionised_calcium", "Ionised Calcium"], ["magnesium", "Magnesium"], ["phosphorus", "Phosphorus"], ["zinc", "Zinc"], ["copper", "Copper"], ["selenium", "Selenium"], ["sodium", "Sodium"], ["potassium", "Potassium"], ["chloride", "Chloride"], ["bicarbonate", "Bicarbonate"], ["anion_gap", "Anion Gap"], ["serum_osmolality", "Serum Osmolality"], ["hs_crp", "hs-CRP"], ["homocysteine", "Homocysteine"], ["troponin_i", "Troponin I"], ["cpk_ck_total", "CPK (CK Total)"], ["ck_mb", "CK-MB"], ["ldh", "LDH"], ["nt_probnp", "NT-proBNP"], ["bnp", "BNP"], ["myoglobin", "Myoglobin"], ["high_sensitivity_troponin_t", "High-Sensitivity Troponin T"], ["crp", "CRP"], ["procalcitonin", "Procalcitonin"], ["rheumatoid_factor", "Rheumatoid Factor"], ["ana", "ANA"], ["total_testosterone", "Total Testosterone"], ["free_testosterone", "Free Testosterone"], ["estradiol_e2", "Estradiol (E2)"], ["progesterone", "Progesterone"], ["lh", "LH"], ["fsh", "FSH"], ["prolactin", "Prolactin"], ["cortisol", "Cortisol"], ["dhea_s", "DHEA-S"], ["psa", "PSA"], ["amh", "AMH"], ["beta_hcg", "Beta-hCG"], ["shbg", "SHBG"], ["aldosterone", "Aldosterone"], ["renin", "Renin"], ["acth", "ACTH"], ["growth_hormone", "Growth Hormone"], ["igf_1", "IGF-1"], ["parathyroid_hormone_pth", "Parathyroid Hormone (PTH)"], ["urine_ph", "Urine pH"], ["urine_specific_gravity", "Urine Specific Gravity"], ["urine_protein", "Urine Protein"], ["urine_glucose", "Urine Glucose"], ["urine_ketones", "Urine Ketones"], ["urine_blood", "Urine Blood"], ["leukocyte_esterase", "Leukocyte Esterase"], ["nitrite", "Nitrite"], ["urobilinogen", "Urobilinogen"], ["microalbumin", "Microalbumin"], ["albumin_creatinine_ratio_acr", "Albumin-Creatinine Ratio (ACR)"], ["urine_rbc", "Urine RBC"], ["urine_wbc", "Urine WBC"], ["epithelial_cells", "Epithelial Cells"], ["urinary_casts", "Urinary Casts"], ["urine_crystals", "Urine Crystals"], ["absolute_monocyte_count", "Absolute Monocyte Count"], ["absolute_eosinophil_count", "Absolute Eosinophil Count"], ["absolute_basophil_count", "Absolute Basophil Count"], ["17_oh_progesterone", "17-OH Progesterone"], ["pt", "PT (Prothrombin Time)"], ["inr", "INR"], ["aptt", "aPTT"], ["d_dimer", "D-dimer"], ["ldl_hdl_ratio", "LDL : HDL Ratio"], ["igg", "IgG (Immunoglobulin G)"], ["iga", "IgA (Immunoglobulin A)"], ["igm", "IgM (Immunoglobulin M)"], ["serum_protein_electrophoresis", "Serum Protein Electrophoresis (SPEP)"], ["free_light_chains", "Free Light Chains (Kappa/Lambda)"], ["cyfra_21_1", "CYFRA 21-1"], ["nse", "NSE (Neuron-Specific Enolase)"], ["chromogranin_a", "Chromogranin A"], ["beta_cell_function", "Beta Cell Function (%B)"], ["insulin_sensitivity", "Insulin Sensitivity (%S)"], ["free_psa", "Free PSA"], ["free_to_total_psa_ratio", "Free-to-Total PSA Ratio"], ["ca_125", "CA-125"], ["cea", "CEA"], ["ca_19_9", "CA 19-9"], ["afp", "AFP"], ["he4", "HE4"], ["ca_15_3", "CA 15-3"], ["ca_27_29", "CA 27-29"], ["calcitonin", "Calcitonin"], ["ca_72_4", "CA 72-4"]];

function db() {
  const parameters = PARAMS.map(([canonical_name, display_name], i) => ({
    id: `p${i}`, canonical_name, display_name, category: null, canonical_unit: null,
  }));
  return {
    from: (t: string) => ({
      select: async () => ({ data: t === "parameters" ? parameters : [], error: null }),
    }),
  } as never;
}

async function match(name: string) {
  const [m] = await canonicalizeRows(
    [{ rawName: name, rawValue: "5", confidence: 1, sourceLocation: "t", qualityFlags: [] }],
    db(),
    "IN",
  );
  return m;
}

const CASES: Array<[string, string]> = [["TT3 (Tri-Iodothyronine Total)", "Total T3"], ["TT4 (Thyroxine - Total)", "Total T4"], ["TSH-Thyroid Stimulating Hormone", "TSH"], ["Thyroid Stimulating Hormone (TSH)", "TSH"], ["TSH Value.", "TSH"], ["Free T4 Value.", "Free T4 (FT4)"], ["Free Tri-iodothyronine (FT3)", "Free T3 (FT3)"], ["M.C.V.", "MCV"], ["M.C.H.C", "MCHC"], ["W.B.C.", "WBC"], ["R.B.C.", "RBC"], ["T.I.B.C.", "TIBC"], ["E.S.R. (Westergren Method)", "ESR"], ["ABS.NEUTROPHIL COUNT", "Absolute Neutrophil Count"], ["Lymphocytes - Absolute Count", "Absolute Lymphocyte Count"], ["NEU% Relative", "Neutrophils"], ["PCV / HCT", "Hematocrit (PCV)"], ["MPV(*1)", "MPV"], ["S. Albumin (ALB)", "Albumin"], ["(S) AST", "AST (SGOT)"], ["SGPT(ALT)", "ALT (SGPT)"], ["ALT", "ALT (SGPT)"], ["BILIRUBIN (TOTAL),SERUM", "Total Bilirubin"], ["BILIRUBIN (INDIRECT)", "Indirect Bilirubin"], ["Bilirubin-Direct", "Direct Bilirubin"], ["C-Reactive Protein (CRP)", "CRP"], ["High Sensitivity C-Reactive Protein (hsCRP)", "hs-CRP"], ["Glycosylated Haemoglobin(HbA1c)", "HbA1c"], ["Iron", "Serum Iron"], ["Fe (Iron)", "Serum Iron"], ["Testosterone", "Total Testosterone"], ["Glucose Random", "Random Glucose"], ["Hormone anti-Mullérienne (AMH)", "AMH"], ["(P) APTT", "aPTT"], ["Sodium Na", "Sodium"], ["HDL CHOLESTEROL - DIRECT", "HDL Cholesterol"], ["Total Cholesterol / HDL Cholesterol Ratio", "TC/HDL Ratio"], ["CA 19.9", "CA 19-9"], ["hs-C REACTIVE PROTEIN", "hs-CRP"], ["URINARY GLUCOSE", "Urine Glucose"], ["Pus Cells (WBCs)", "Urine WBC"], ["Bilirubin, Total", "Total Bilirubin"], ["Lymphs (Absolute)", "Absolute Lymphocyte Count"], ["Hemoglobin A1c", "HbA1c"], ["Carbon Dioxide, Total", "Bicarbonate"], ["Vitamin D, 25-Hydroxy", "Vitamin D (25-OH)"], ["Mean cell volume", "MCV"], ["Alk.Phos", "Alkaline Phosphatase (ALP)"], ["T4, Free(Direct)", "Free T4 (FT4)"], ["Testosterone, Total, MS", "Total Testosterone"]];

describe("printed test names resolve to the right test", () => {
  it.each(CASES)("%s → %s", async (raw, expected) => {
    expect((await match(raw)).canonicalName).toBe(expected);
  });
});

describe("distinct analytes are never collapsed", () => {
  it.each(["Calcium (adjusted)", "Fe/TIBC", "BUN", "Blood Urea Nitrogen (BUN)", "Glucose", "Atherogenic index(LDL/HDL)", "Immature Granulocytes (IG)"])("%s stays unmatched on the name ladder", async (raw) => {
    expect((await match(raw)).matchMethod).toBe("unmatched");
  });
});

describe("helpers", () => {
  it("collapses dotted abbreviations", () => {
    expect(collapseDots("M.C.H.C. and T.I.B.C")).toBe("MCHC and TIBC");
  });
  it("keeps qualifiers and splits only into parts", () => {
    const c = nameCandidates("BILIRUBIN (TOTAL),SERUM");
    expect(c.primary.map((s) => s.toLowerCase())).toContain("total bilirubin");
  });
  it("AI answers are kept only when they name a dictionary entry", () => {
    const dict = [{ canonical_name: "total_cholesterol", display_name: "Total Cholesterol" }];
    const r = parseResolution('{"(S) Holesterol":"total_cholesterol","X":"made_up"}', ["(S) Holesterol", "X", "Y"], dict);
    expect(r.get("(S) Holesterol")).toBe("total_cholesterol");
    expect(r.get("X")).toBeNull();
    expect(r.get("Y")).toBeNull();
  });
});

describe("AI resolver step", () => {
  it("matches a foreign name but flags it from the lab's printed range", async () => {
    const resolver = async (names: string[]) => new Map(names.map((n) => [n, "total_cholesterol"] as [string, string]));
    const [m] = await canonicalizeRows(
      [{ rawName: "(S) Holesterol", rawValue: "250", printedRangeLow: 0, printedRangeHigh: 200, confidence: 1, sourceLocation: "t", qualityFlags: [] }],
      db(), "IN", { resolver },
    );
    expect(m.canonicalName).toBe("Total Cholesterol");
    expect(m.matchMethod).toBe("ai");
    expect(m.refSource).toBe("printed_range");
    expect(m.flag).not.toBe("normal");
  });
  it("a resolver failure leaves the row unmatched", async () => {
    const resolver = async () => { throw new Error("down"); };
    const [m] = await canonicalizeRows(
      [{ rawName: "(S) Holesterol", rawValue: "5", confidence: 1, sourceLocation: "t", qualityFlags: [] }],
      db(), "IN", { resolver },
    );
    expect(m.matchMethod).toBe("unmatched");
  });
});
