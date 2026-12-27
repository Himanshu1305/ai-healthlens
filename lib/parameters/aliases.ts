/**
 * lib/parameters/aliases.ts — NIGHT1 Task 1. An explicit alias → canonical map
 * that runs in the extraction pipeline BEFORE a parameter is treated as unknown.
 *
 * Indian lab reports print the same analyte under many names (full method
 * expansions, serum/plasma prefixes, ultrasensitive suffixes, trailing assay
 * methods in parentheses). Exact/synonym/fuzzy matching misses many of these, so
 * a true result gets dropped as "unknown". This curated layer resolves the known
 * collisions to the canonical `display_name` already in the parameters table.
 *
 * CRITICAL SAFETY (distinct analytes, never aliased to each other):
 *   - BUN (Blood Urea Nitrogen) and Urea are related but NOT identical — different
 *     units and different values in the same report (BUN 9 mg/dL, Urea 19.26).
 *     They cross-reference (see CROSS_REFERENCES); neither aliases to the other.
 *     BUN has no alias entry here on purpose → it passes through and is logged.
 *   - Total / Direct / Indirect Bilirubin are three distinct canonical parameters.
 *
 * Matching is EXACT on the normalized form (never substring), so "Blood Urea
 * Nitrogen" can never collapse into the "Blood Urea" → Urea alias.
 */

/**
 * Normalize a raw parameter name for alias lookup: lowercase, drop a trailing
 * parenthetical (assay method OR full-name expansion), strip serum/plasma
 * prefixes, turn punctuation (".", "-", "/") into spaces, collapse whitespace.
 */
export function normalizeAlias(raw: string | null | undefined): string {
  let s = (raw ?? "").toLowerCase();
  // Drop a trailing "(Enzymatic)" / "(Aspartate Aminotransferase)" — but never a
  // QUALIFIER: "Calcium (adjusted)" or "Bilirubin (Direct)" is a different test
  // from plain "Calcium" / "Bilirubin", so those brackets must survive.
  s = s.replace(/\s*\(([^)]*)\)\s*$/, (m, inner: string) =>
    /^\s*(total|direct|indirect|free|fasting|random|adjusted|corrected|ionised|ionized|conjugated|unconjugated|absolute|relative|urine|urinary|sd|csf|ratio)\s*$/i.test(inner)
      ? ` ${inner} `
      : " ",
  );
  s = s.replace(/^\s*(s\.|serum|plasma|p\.)\s+/i, ""); // Indian serum/plasma prefixes
  s = s.replace(/[.\-/]/g, " "); // "- Total", "Creat.", "S/Creatinine" → spaces
  s = s.replace(/\s+/g, " ").trim();
  return s;
}

// Human-readable aliases; normalized into the lookup map at module load so the
// source stays readable. LHS = printed name variant, RHS = canonical display_name.
const RAW_ALIASES: Array<[string, string]> = [
  // ── AST / SGOT ──
  ["AST", "AST (SGOT)"],
  ["SGOT", "AST (SGOT)"],
  ["SGOT (Aspartate Aminotransferase)", "AST (SGOT)"],
  ["Aspartate Aminotransferase", "AST (SGOT)"],
  // ── ALT / SGPT ──
  ["ALT", "ALT (SGPT)"],
  ["SGPT", "ALT (SGPT)"],
  ["SGPT (Alanine Transaminase)", "ALT (SGPT)"],
  ["Alanine Transaminase", "ALT (SGPT)"],
  ["Alanine Aminotransferase", "ALT (SGPT)"],
  // ── eGFR ──
  ["eGFR", "eGFR"],
  ["Glomerular Filtration Rate (estimated)", "eGFR"],
  ["Estimated Glomerular Filtration Rate", "eGFR"],
  ["GFR Estimated", "eGFR"],
  // ── TSH ──
  ["TSH", "TSH"],
  ["Thyroid Stimulating Hormone", "TSH"],
  ["Thyroid Stimulating Hormone - Ultrasensitive", "TSH"],
  ["Thyroid Stimulating Hormone Ultrasensitive", "TSH"],
  // ── Creatinine (NOT BUN / Urea) ──
  ["Creatinine", "Creatinine"],
  ["Creat", "Creatinine"],
  // ── GGT ──
  ["GGT", "GGT"],
  ["Gamma Glutamyl Transferase", "GGT"],
  ["Gamma Glutamyltransferase (GGT)", "GGT"],
  ["Gamma GT", "GGT"],
  // ── Uric Acid ──
  ["Uric Acid", "Uric Acid"],
  // ── Urea (distinct from BUN) ──
  ["Urea", "Urea"],
  ["Blood Urea", "Urea"],
  // ── Bilirubin subtypes — each a distinct canonical parameter ──
  ["Total Bilirubin", "Total Bilirubin"],
  ["Bilirubin - Total", "Total Bilirubin"],
  ["Bilirubin Total", "Total Bilirubin"],
  ["Direct Bilirubin", "Direct Bilirubin"],
  ["Bilirubin - Direct", "Direct Bilirubin"],
  ["Bilirubin Direct", "Direct Bilirubin"],
  ["Conjugated Bilirubin", "Direct Bilirubin"],
  ["Indirect Bilirubin", "Indirect Bilirubin"],
  ["Bilirubin - Indirect", "Indirect Bilirubin"],
  ["Bilirubin Indirect", "Indirect Bilirubin"],
  ["Unconjugated Bilirubin", "Indirect Bilirubin"],
  // ── NIGHT23 Task 3 — CBC Indian-lab names → existing canonicals ──
  // normalizeAlias lowercases, strips a trailing "(…)", S./Serum/Plasma prefixes
  // and punctuation — so "TLC", "tlc", "TLC." and "S. TLC" all reach "tlc".
  ["TLC", "WBC"],
  ["Total Leukocyte Count", "WBC"],
  ["Total Leucocyte Count", "WBC"],
  ["Total Leukocyte Count (TLC)", "WBC"],
  ["PCV", "Hematocrit (PCV)"],
  ["Packed Cell Volume", "Hematocrit (PCV)"],
  ["Packed Cell Volume (PCV)", "Hematocrit (PCV)"],
  ["ANC", "Absolute Neutrophil Count"],
  ["Absolute Neutrophil Count (ANC)", "Absolute Neutrophil Count"],
  ["ALC", "Absolute Lymphocyte Count"],
  ["Absolute Lymphocyte Count (ALC)", "Absolute Lymphocyte Count"],
  // ── NIGHT23 Task 4 — absolute differential counts (pages created this task) ──
  ["AMC", "Absolute Monocyte Count"],
  ["Absolute Monocyte Count (AMC)", "Absolute Monocyte Count"],
  ["AEC", "Absolute Eosinophil Count"],
  ["Absolute Eosinophil Count (AEC)", "Absolute Eosinophil Count"],
  ["ABC", "Absolute Basophil Count"],
  ["Absolute Basophil Count (ABC)", "Absolute Basophil Count"],
  // ── DEC 2026 — common printed names that were showing as "not recognised".
  // RHS = the dictionary display_name (= the guide page's canonical). Same-analyte only.
  // Thyroid
  ["TT3", "Total T3"], ["T3", "Total T3"], ["T3 Total", "Total T3"], ["Total T3", "Total T3"],
  ["Tri-iodothyronine Total", "Total T3"], ["Triiodothyronine", "Total T3"], ["Tri-iodothyronine", "Total T3"],
  ["TT4", "Total T4"], ["T4", "Total T4"], ["T4 Total", "Total T4"], ["Total T4", "Total T4"],
  ["Thyroxine - Total", "Total T4"], ["Thyroxine", "Total T4"],
  ["FT3", "Free T3 (FT3)"], ["Free T3", "Free T3 (FT3)"], ["Free Triiodothyronine", "Free T3 (FT3)"], ["Free Tri-iodothyronine", "Free T3 (FT3)"],
  ["FT4", "Free T4 (FT4)"], ["Free T4", "Free T4 (FT4)"], ["Free Thyroxine", "Free T4 (FT4)"],
  ["TSH Ultrasensitive", "TSH"], ["Ultrasensitive TSH", "TSH"], ["US TSH", "TSH"], ["TSH 3rd Generation", "TSH"],
  ["TSH Third Generation", "TSH"], ["Thyrotropin", "TSH"],
  // CBC indices
  ["MCV", "MCV"], ["Mean Corpuscular Volume", "MCV"], ["Mean Cell Volume", "MCV"], ["Red Blood Cell Mean Cell Volume", "MCV"],
  ["MCH", "MCH"], ["Mean Corpuscular Hemoglobin", "MCH"], ["Mean Corpuscular Haemoglobin", "MCH"], ["Mean Cell Haemoglobin", "MCH"], ["Mean Cell Hemoglobin", "MCH"],
  ["MCHC", "MCHC"], ["Mean Corpuscular Hemoglobin Concentration", "MCHC"], ["Mean Corpuscular Haemoglobin Concentration", "MCHC"],
  ["Mean Corpuscular Haemoglobin Concen", "MCHC"], ["Mean Corpuscular Hb Conc", "MCHC"], ["Mean Cell Haemoglobin Concentration", "MCHC"],
  ["RBC", "RBC"], ["RBC Count", "RBC"], ["Red Blood Cells", "RBC"], ["Red Blood Cell Count", "RBC"], ["Total RBC Count", "RBC"], ["Erythrocyte Count", "RBC"], ["Erythrocytes", "RBC"],
  ["WBC", "WBC"], ["WBCs", "WBC"], ["White Blood Cells", "WBC"], ["White Blood Cell Count", "WBC"], ["Total WBC Count", "WBC"], ["Leucocytes", "WBC"], ["Leukocytes", "WBC"],
  ["RDW", "RDW"], ["RDW CV", "RDW"], ["RDW-CV", "RDW"], ["Red Cell Distribution Width", "RDW"], ["Red Cell Distribution Width CV", "RDW"],
  ["MPV", "MPV"], ["Mean Platelet Volume", "MPV"],
  ["PDW", "PDW"], ["Platelet Distribution Width", "PDW"],
  ["Platelets", "Platelet Count"], ["Platelet Count", "Platelet Count"], ["Total Platelet Count", "Platelet Count"], ["PLT", "Platelet Count"],
  ["Hb", "Hemoglobin"], ["Haemoglobin", "Hemoglobin"], ["Hemoglobin", "Hemoglobin"], ["HGB", "Hemoglobin"],
  ["HCT", "Hematocrit (PCV)"], ["Haematocrit", "Hematocrit (PCV)"], ["Hematocrit", "Hematocrit (PCV)"],
  ["ESR", "ESR"], ["Erythrocyte Sedimentation Rate", "ESR"], ["ESR After One Hour", "ESR"], ["ESR 1st Hour", "ESR"],
  // Differential — percentages
  ["Neutrophils", "Neutrophils"], ["Polymorphs", "Neutrophils"], ["Segmented Neutrophils", "Neutrophils"], ["NEU%", "Neutrophils"], ["NEU% Relative", "Neutrophils"],
  ["Lymphocytes", "Lymphocytes"], ["LYM% Relative", "Lymphocytes"], ["Monocytes", "Monocytes"], ["MON% Relative", "Monocytes"],
  ["Eosinophils", "Eosinophils"], ["EOS% Relative", "Eosinophils"], ["Basophils", "Basophils"],
  // Differential — absolute counts
  ["Absolute Neutrophils", "Absolute Neutrophil Count"], ["Neutrophils Absolute Count", "Absolute Neutrophil Count"], ["Absolute Neutrophil Count", "Absolute Neutrophil Count"], ["NEU Absolute", "Absolute Neutrophil Count"], ["Neutrophil Count", "Absolute Neutrophil Count"],
  ["Absolute Lymphocytes", "Absolute Lymphocyte Count"], ["Lymphocytes Absolute Count", "Absolute Lymphocyte Count"], ["Absolute Lymphocyte Count", "Absolute Lymphocyte Count"], ["LYM Absolute", "Absolute Lymphocyte Count"], ["Lymphocyte Count", "Absolute Lymphocyte Count"],
  ["Absolute Monocytes", "Absolute Monocyte Count"], ["Monocyte Absolute Count", "Absolute Monocyte Count"], ["Absolute Monocyte Count", "Absolute Monocyte Count"], ["MON Absolute", "Absolute Monocyte Count"], ["Monocyte Count", "Absolute Monocyte Count"],
  ["Absolute Eosinophils", "Absolute Eosinophil Count"], ["Eosinophils Absolute Count", "Absolute Eosinophil Count"], ["Absolute Eosinophil Count", "Absolute Eosinophil Count"], ["EOS Absolute", "Absolute Eosinophil Count"], ["Eosinophil Count", "Absolute Eosinophil Count"],
  ["Absolute Basophils", "Absolute Basophil Count"], ["Basophils Absolute Count", "Absolute Basophil Count"], ["Absolute Basophil Count", "Absolute Basophil Count"], ["BAS Absolute", "Absolute Basophil Count"], ["Basophil Count", "Absolute Basophil Count"],
  // Sugar
  ["Glucose Random", "Random Glucose"], ["Random Blood Sugar", "Random Glucose"], ["RBS", "Random Glucose"], ["Random Glucose", "Random Glucose"],
  ["Glucose Fasting", "Fasting Glucose"], ["Fasting Blood Sugar", "Fasting Glucose"], ["FBS", "Fasting Glucose"], ["Fasting Plasma Glucose", "Fasting Glucose"], ["FPG", "Fasting Glucose"],
  ["Glucose PP", "Postprandial Glucose"], ["Post Prandial Blood Sugar", "Postprandial Glucose"], ["PPBS", "Postprandial Glucose"], ["Glucose Post Prandial", "Postprandial Glucose"],
  ["HbA1c", "HbA1c"], ["Glycosylated Haemoglobin", "HbA1c"], ["Glycosylated Hemoglobin", "HbA1c"], ["Glycated Haemoglobin", "HbA1c"], ["Glycated Hemoglobin", "HbA1c"], ["A1c", "HbA1c"],
  ["Fasting Insulin", "Fasting Insulin"], ["Insulin Fasting", "Fasting Insulin"],
  // Inflammation
  ["CRP", "CRP"], ["C-Reactive Protein", "CRP"], ["C Reactive Protein", "CRP"],
  ["hs-C Reactive Protein", "hs-CRP"], ["hs C Reactive Protein", "hs-CRP"], ["hsCRP", "hs-CRP"], ["hs-CRP", "hs-CRP"], ["High Sensitivity C-Reactive Protein", "hs-CRP"], ["High Sensitivity CRP", "hs-CRP"],
  // Iron studies & minerals
  ["Iron", "Serum Iron"], ["Fe", "Serum Iron"], ["Serum Iron", "Serum Iron"],
  ["TIBC", "TIBC"], ["Total Iron Binding Capacity", "TIBC"], ["UIBC", "UIBC"], ["Unsaturated Iron Binding Capacity", "UIBC"],
  ["Transferrin Saturation", "Transferrin Saturation"], ["% Saturation", "Transferrin Saturation"], ["Iron Saturation", "Transferrin Saturation"],
  ["Magnesium", "Magnesium"], ["Mg", "Magnesium"],
  ["Sodium", "Sodium"], ["Na", "Sodium"], ["Potassium", "Potassium"], ["K", "Potassium"], ["Chloride", "Chloride"], ["Cl", "Chloride"],
  ["Calcium", "Calcium"], ["Total Calcium", "Calcium"], ["Ca", "Calcium"],
  ["Phosphorus", "Phosphorus"], ["Inorganic Phosphorus", "Phosphorus"], ["Phosphate", "Phosphorus"],
  // Proteins, kidney, liver
  ["Albumin", "Albumin"], ["ALB", "Albumin"], ["Total Protein", "Total Protein"], ["TP", "Total Protein"], ["Proteins Total", "Total Protein"],
  ["Globulin", "Globulin"], ["A/G Ratio", "A/G Ratio"], ["Albumin/Globulin Ratio", "A/G Ratio"],
  ["Crea", "Creatinine"], ["Creatinine Blood", "Creatinine"],
  ["UA", "Uric Acid"],
  ["ALP", "Alkaline Phosphatase (ALP)"], ["Alkaline Phosphatase", "Alkaline Phosphatase (ALP)"],
  ["TBIL", "Total Bilirubin"], ["DBIL", "Direct Bilirubin"], ["IBIL", "Indirect Bilirubin"],
  ["Bilirubin Conjugated", "Direct Bilirubin"], ["Bilirubin Unconjugated", "Indirect Bilirubin"],
  ["LDH", "LDH"], ["Lactate Dehydrogenase", "LDH"],
  // Lipids
  ["Cholesterol", "Total Cholesterol"], ["Total Cholesterol", "Total Cholesterol"], ["Chol", "Total Cholesterol"],
  ["HDL", "HDL Cholesterol"], ["HDL Cholesterol", "HDL Cholesterol"], ["HDL-C", "HDL Cholesterol"], ["HDLD", "HDL Cholesterol"], ["HDL Direct", "HDL Cholesterol"],
  ["LDL", "LDL Cholesterol"], ["LDL Cholesterol", "LDL Cholesterol"], ["LDL-C", "LDL Cholesterol"], ["LDLC", "LDL Cholesterol"], ["LDL Direct", "LDL Cholesterol"],
  ["VLDL", "VLDL Cholesterol"], ["VLDL Cholesterol", "VLDL Cholesterol"],
  ["Triglycerides", "Triglycerides"], ["Triglyceride", "Triglycerides"], ["TG", "Triglycerides"], ["TGL", "Triglycerides"],
  ["Non HDL Cholesterol", "Non-HDL Cholesterol"],
  ["Total Cholesterol / HDL Cholesterol Ratio", "TC/HDL Ratio"], ["Total Cholesterol/HDL Ratio", "TC/HDL Ratio"], ["Chol/HDL Ratio", "TC/HDL Ratio"], ["TC/HDL Ratio", "TC/HDL Ratio"],
  // Hormones, vitamins, cardiac
  ["Testosterone", "Total Testosterone"], ["Total Testosterone", "Total Testosterone"],
  ["AMH", "AMH"], ["Anti-Mullerian Hormone", "AMH"], ["Anti Mullerian Hormone", "AMH"],
  ["DHEA-S", "DHEA-S"], ["DHEAS", "DHEA-S"], ["Dehydroepiandrosterone Sulphate", "DHEA-S"], ["Dehydroepiandrosterone Sulfate", "DHEA-S"],
  ["Estradiol", "Estradiol (E2)"], ["E2", "Estradiol (E2)"],
  ["PTH", "Parathyroid Hormone (PTH)"], ["Intact PTH", "Parathyroid Hormone (PTH)"], ["Parathyroid Hormone", "Parathyroid Hormone (PTH)"],
  ["Vitamin D", "Vitamin D (25-OH)"], ["25-OH Vitamin D", "Vitamin D (25-OH)"], ["25 Hydroxy Vitamin D", "Vitamin D (25-OH)"], ["Vitamin D Total", "Vitamin D (25-OH)"],
  ["Vitamin B12", "Vitamin B12"], ["Cyanocobalamin", "Vitamin B12"], ["B12", "Vitamin B12"],
  ["CK-MB", "CK-MB"], ["CKMB", "CK-MB"], ["Creatine Kinase-MB", "CK-MB"], ["Creatine Kinase MB", "CK-MB"],
  ["CPK", "CPK (CK Total)"], ["CK", "CPK (CK Total)"], ["Creatine Kinase", "CPK (CK Total)"], ["Creatine Phosphokinase", "CPK (CK Total)"],
  ["PSA", "PSA"], ["Total PSA", "PSA"], ["Prostate Specific Antigen", "PSA"],
  ["Neutrophils Percentage", "Neutrophils"], ["Lymphocytes Percentage", "Lymphocytes"], ["Monocytes Percentage", "Monocytes"],
  ["Eosinophils Percentage", "Eosinophils"], ["Basophils Percentage", "Basophils"],
  ["Total RBC", "RBC"], ["Alk Phosphatase", "Alkaline Phosphatase (ALP)"], ["Alk.Phosphatase", "Alkaline Phosphatase (ALP)"],
  ["Billi Total", "Total Bilirubin"], ["Billi Direct", "Direct Bilirubin"], ["Billi Indirect", "Indirect Bilirubin"],
  ["Bilirubin Congugated", "Direct Bilirubin"], ["Bilirubin Uncongugated", "Indirect Bilirubin"],
  ["Rheumatoid Factor", "Rheumatoid Factor"], ["RA Factor", "Rheumatoid Factor"], ["Rheumatoid Arthritis Factor", "Rheumatoid Factor"],
  ["Sodium Na", "Sodium"], ["Potassium K", "Potassium"], ["Chloride Cl", "Chloride"],
  ["Protein Total", "Total Protein"], ["Protein, Total", "Total Protein"], ["T Protein", "Total Protein"], ["T.Protein", "Total Protein"],
  ["HDL Cholesterol Direct", "HDL Cholesterol"], ["LDL Cholesterol Direct", "LDL Cholesterol"],
  ["Vitamin D Total 25 Hydroxy", "Vitamin D (25-OH)"], ["Vitamin D 25 Hydroxy", "Vitamin D (25-OH)"], ["25 OH Vitamin D Total", "Vitamin D (25-OH)"],
  ["LDL/HDL Ratio", "LDL : HDL Ratio"], ["LDL : HDL Cholesterol", "LDL : HDL Ratio"], ["LDL HDL Ratio", "LDL : HDL Ratio"],
  ["TC/ HDL Cholesterol Ratio", "TC/HDL Ratio"], ["Cholesterol : HDL Cholesterol", "TC/HDL Ratio"],
  ["CA 19.9", "CA 19-9"], ["CA 15.3", "CA 15-3"], ["Alpha Foetoprotein", "AFP"], ["Alpha Fetoprotein", "AFP"],
  ["Serum Albumin/Globulin Ratio", "A/G Ratio"], ["Alb/Globulin Ratio", "A/G Ratio"],
  ["Billi Indirect (Unconjugated)", "Indirect Bilirubin"], ["Billi Direct (Conjugated)", "Direct Bilirubin"],
  ["Bilirubin Indirect (Unconjugated)", "Indirect Bilirubin"], ["Bilirubin Direct (Conjugated)", "Direct Bilirubin"],
  ["BUN/Creatinine Ratio", "BUN/Creatinine Ratio"], ["BUN / Sr.Creatinine Ratio", "BUN/Creatinine Ratio"], ["BUN Creatinine Ratio", "BUN/Creatinine Ratio"],
  ["Average Blood Glucose", "Estimated Average Glucose"], ["eAG", "Estimated Average Glucose"],
  ["Urinary Glucose", "Urine Glucose"], ["Urinary Protein", "Urine Protein"], ["Urine Protein (Random)", "Urine Protein"],
  ["Urinary Leucocytes (Pus Cells)", "Urine WBC"], ["Pus Cells", "Urine WBC"], ["Pus Cells (WBCs)", "Urine WBC"],
  ["ESR 1st hr", "ESR"], ["SGOT/SGPT Ratio", "AST/ALT Ratio"], ["SGOT / SGPT Ratio", "AST/ALT Ratio"],
  ["Urine Albumin-to-Creatinine Ratio", "Albumin-Creatinine Ratio (ACR)"],
  ["Vitamin B9", "Folate"], ["Folic Acid", "Folate"],
  // ── NIGHT23 Task 13 — coagulation panel ──
  ["PT", "PT (Prothrombin Time)"],
  ["Prothrombin Time", "PT (Prothrombin Time)"],
  ["International Normalised Ratio", "INR"],
  ["International Normalized Ratio", "INR"],
  ["APTT", "aPTT"],
  ["Activated Partial Thromboplastin Time", "aPTT"],
  ["PTT", "aPTT"],
  ["D dimer", "D-dimer"],
  ["D-Dimer", "D-dimer"],
  // ── NIGHT23 Task 21 — CA 72-4 ──
  ["CA72-4", "CA 72-4"],
  ["TAG-72", "CA 72-4"],
  ["Cancer Antigen 72-4", "CA 72-4"],
];

export const ALIAS_TO_CANONICAL: Map<string, string> = new Map(
  RAW_ALIASES.map(([alias, canonical]) => [normalizeAlias(alias), canonical]),
);

/**
 * Related-but-distinct parameters that must be cross-referenced, never aliased
 * into one another. Used for the "see also" network, and as the explicit record
 * of why BUN≠Urea and the bilirubin subtypes are kept separate.
 */
export const CROSS_REFERENCES: Record<string, string[]> = {
  BUN: ["Urea"],
  Urea: ["BUN"],
  "Total Bilirubin": ["Direct Bilirubin", "Indirect Bilirubin"],
  "Direct Bilirubin": ["Total Bilirubin", "Indirect Bilirubin"],
  "Indirect Bilirubin": ["Total Bilirubin", "Direct Bilirubin"],
};

/**
 * Resolve a printed parameter name to its canonical display_name via the curated
 * alias map, or null when there is no alias (the caller then falls through to
 * synonym/fuzzy matching, and ultimately to unmatched-logging — never a guess).
 */
export function resolveAlias(raw: string | null | undefined): string | null {
  const key = normalizeAlias(raw);
  if (!key) return null;
  return ALIAS_TO_CANONICAL.get(key) ?? null;
}
