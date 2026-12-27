# scripts/data/global-test-catalogue.py — Dec 2026. Names printed by US (Quest,
# Labcorp), Canadian (LifeLabs, Dynacare), UK (NHS trusts, Randox, Medichecks) and
# Australian labs that the India catalogue does not already cover. Same shape as
# india-test-catalogue.py; build with scripts/build-catalogue-migration.py.
C = []
def add(cat, rows):
    for r in rows:
        C.append((r[0], r[1], cat, r[2], r[3] if len(r) > 3 else []))

add("cbc", [
    ("plasma_viscosity", "Plasma Viscosity", "mPa·s", ["PV (Plasma Viscosity)", "Viscosity, Plasma"]),
    ("nlr", "Neutrophil/Lymphocyte Ratio", "ratio", ["NLR", "Neutrophil to Lymphocyte Ratio", "Neutrophil-to-Lymphocyte Ratio"]),
    ("immature_cells", "Immature Cells", "", ["Immature Cells (Smear)"]),
    ("hypochromic_rbc", "Hypochromic Red Cells", "%", ["% Hypochromic Cells", "HRC"]),
    ("reticulocyte_hb", "Reticulocyte Haemoglobin (Ret-He)", "pg", ["Ret-He", "CHr", "Reticulocyte Hemoglobin"]),
])
add("stool", [
    ("fit", "Faecal Immunochemical Test (FIT)", "µg Hb/g", ["FIT", "qFIT", "Fecal Immunochemical Test", "Faecal Haemoglobin", "Fecal Hemoglobin", "iFOBT"]),
])
add("liver", [
    ("fib4", "FIB-4 Index", "", ["FIB 4 Index", "FIB-4", "Fibrosis-4 Index"]),
    ("elf_score", "ELF Score", "", ["Enhanced Liver Fibrosis Score", "ELF Test"]),
])
add("kidney", [
    ("kfre", "Kidney Failure Risk (KFRE)", "%", ["KFRE", "Kidney Failure Risk Equation"]),
    ("urine_albumin", "Urine Albumin", "mg/L", ["Albumin, Urine", "Urine Microalbumin Concentration"]),
    ("egfr_creat_cys", "eGFR (Creatinine-Cystatin C)", "mL/min/1.73m²", ["eGFRcr-cys", "eGFR Creatinine-Cystatin C"]),
])
add("cardiac", [
    ("hs_troponin_i", "High-Sensitivity Troponin I", "ng/L", ["hs-Troponin I", "hs-TnI", "Troponin I, High Sensitivity", "hsTnI"]),
    ("ldl_particle_number", "LDL Particle Number", "nmol/L", ["LDL-P", "LDL Particle Number (LDL-P)"]),
    ("omega3_index", "Omega-3 Index", "%", ["Omega 3 Index"]),
    ("tmao", "TMAO", "µM", ["Trimethylamine N-Oxide"]),
    ("mpo", "Myeloperoxidase (MPO)", "pmol/L", ["Myeloperoxidase"]),
    ("galectin_3", "Galectin-3", "ng/mL", []),
])
add("diabetes", [
    ("insulin_resistance_score", "Insulin Resistance Score", "", ["IR Score"]),
])
add("hormones", [
    ("estradiol_sensitive", "Estradiol, Sensitive", "pg/mL", ["Estradiol, Ultrasensitive, LC/MS"]),
    ("bioavailable_testosterone", "Bioavailable Testosterone", "ng/dL", ["Testosterone, Bioavailable"]),
    ("cortisol_saliva", "Salivary Cortisol", "nmol/L", ["Cortisol, Saliva", "Late-Night Salivary Cortisol"]),
    ("plgf", "PlGF (Placental Growth Factor)", "pg/mL", ["PlGF", "Placental Growth Factor"]),
    ("sflt1_plgf_ratio", "sFlt-1/PlGF Ratio", "ratio", ["sFlt-1/PlGF"]),
])
add("vitamins", [
    ("methylmalonic_acid", "Methylmalonic Acid (MMA)", "nmol/L", ["MMA", "Methylmalonic Acid"]),
    ("active_b12", "Active B12 (Holotranscobalamin)", "pmol/L", ["Active B12", "Holotranscobalamin", "HoloTC"]),
])
add("inflammation", [
    ("rf_iga", "Rheumatoid Factor IgA", "U/mL", []),
    ("ena_screen", "ENA Screen", "", ["Extractable Nuclear Antigen Screen", "ENA"]),
    ("deamidated_gliadin_igg", "Deamidated Gliadin IgG", "U/mL", ["DGP IgG", "Gliadin (Deamidated) IgG"]),
    ("endomysial_iga", "Endomysial Antibody IgA", "titre", ["EMA IgA", "Endomysial IgA"]),
])
add("infection", [
    ("hba_hbc_total", "Hepatitis B Core Antibody, Total", "index", ["Anti-HBc Total", "HBcAb Total", "Hep B Core Ab, Total"]),
    ("hbeag", "HBeAg", "index", ["Hepatitis B e Antigen"]),
    ("syphilis_ab", "Syphilis Antibody", "index", ["Treponema pallidum Antibody", "T. pallidum Ab", "TPPA", "TPHA"]),
    ("measles_igg", "Measles IgG", "AU/mL", ["Rubeola IgG", "Measles Antibody IgG"]),
    ("mumps_igg", "Mumps IgG", "AU/mL", ["Mumps Antibody IgG"]),
    ("varicella_igg", "Varicella-Zoster IgG", "index", ["VZV IgG", "Varicella IgG"]),
    ("ebv_vca_igm", "EBV VCA IgM", "U/mL", ["Epstein-Barr VCA IgM"]),
    ("ebv_vca_igg", "EBV VCA IgG", "U/mL", ["Epstein-Barr VCA IgG"]),
    ("lyme_ab", "Lyme Disease Antibody", "index", ["Borrelia burgdorferi Antibody", "Lyme Ab Screen"]),
])
add("drug_levels", [
    ("ethanol_blood", "Ethanol (Blood Alcohol)", "mg/dL", ["Blood Alcohol", "Ethanol", "Alcohol, Blood"]),
    ("peth", "Phosphatidylethanol (PEth)", "ng/mL", ["PEth"]),
    ("cdt", "Carbohydrate-Deficient Transferrin (CDT)", "%", ["CDT", "%CDT"]),
])
