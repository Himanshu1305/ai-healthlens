/**
 * lib/questions/combinations-night6.ts — NIGHT6 Task 8. Combination rules 81–100
 * (80 → 100), same contract as COMBINATION_RULES: fire only when EVERY listed
 * parameter is present and matches; cite an approved body; the question asks a
 * doctor; groupLabel/readTogether name no condition; any patternName carries
 * patternSource + cannotConclude. Conversation prompts, never a diagnosis (T2).
 *
 * Every param is a REAL parameter (so the rule can fire). Where the spec named a
 * marker the site has no parameter for (IgE, urine sodium, anti-dsDNA, complement
 * C3/C4, fibrinogen, blood pressure), it is named in nextTests / readTogether
 * instead. Spec rule 81 (calcium + PTH inverse) already existed as rule 80
 * (`calcium-pth-inverse`), so slot 81 is the prolactin + LH cycle-context rule.
 * Each rule links to its pattern page via RULE_ID_TO_PATTERN_SLUG (synthesis.ts).
 */
import type { CombinationRule, ComboValue } from "@/lib/questions/combinations";
import type { Source } from "@/content/parameters/types";

const fmt = (v: ComboValue) => `${v.value} ${v.unit}`.trim();

const ENDO_PRL: Source = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on the diagnosis and treatment of hyperprolactinemia", year: "2011" };
const AHA_HCY: Source = {
  body: "American Heart Association",
  detail:
    "American Heart Association Nutrition Committee, Homocyst(e)ine, diet and cardiovascular diseases (1999); population meta-analysis: Wald DS et al., Homocysteine and cardiovascular disease, BMJ 2002;325:1202 (PMC135491)",
  year: "1999",
};
const BSH_B12: Source = { body: "British Society for Haematology", detail: "British Society for Haematology, diagnosis and treatment of cobalamin and folate disorders", year: "2014" };
const BSH_EOS: Source = { body: "British Society for Haematology", detail: "British Society for Haematology, Guideline for the investigation and management of eosinophilia", year: "2017" };
const NICE_NA: Source = { body: "NICE", detail: "NICE Clinical Knowledge Summaries, Hyponatraemia — interpreting serum and urine sodium and osmolality", year: "2023" };
const KDIGO: Source = { body: "KDIGO", detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease — potassium and acid-base", year: "2024" };
const ATA_HYPO: Source = { body: "ATA", detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism — thyroid function and prolactin", year: "2014" };
const AASLD: Source = { body: "AASLD", detail: "American Association for the Study of Liver Diseases, evaluation of abnormal liver tests — isolated GGT", year: "2023" };
const ENDO_PCOS: Source = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on polycystic ovary syndrome — insulin, SHBG and lipids", year: "2013" };
const BSH_ANAEMIA: Source = { body: "British Society for Haematology", detail: "British Society for Haematology, guidance on the laboratory investigation of anaemia — reticulocytes and marrow assessment", year: "2021" };
const STATPEARLS_LDH: Source = { body: "StatPearls", detail: "StatPearls (NCBI Bookshelf), Lactate Dehydrogenase — LDH, uric acid and phosphate released with cell breakdown", year: "2023" };
const STATPEARLS_ALB: Source = { body: "StatPearls", detail: "StatPearls (NCBI Bookshelf), Hypoalbuminemia — albumin as a negative acute-phase protein", year: "2023" };
const ACR_ANA: Source = { body: "American College of Rheumatology", detail: "American College of Rheumatology, position statement on antinuclear antibody testing; classification requires clinical and serological criteria", year: "2015" };
const ENDO_CORT: Source = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on the evaluation of high cortisol", year: "2008" };
const ENDO_VITD: Source = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on vitamin D — calcium, PTH and ALP", year: "2011" };
const ENDO_T: Source = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on testosterone — reading testosterone with LH and FSH", year: "2018" };
const EAS_TG: Source = { body: "European Atherosclerosis Society", detail: "European Atherosclerosis Society consensus statement on triglyceride-rich lipoproteins", year: "2021" };
const BSH_IRON: Source = { body: "British Society for Haematology", detail: "British Society for Haematology, guideline for the laboratory diagnosis of iron deficiency — ferritin, transferrin saturation, TIBC and RDW", year: "2021" };
const AASLD_MET: Source = { body: "AASLD", detail: "American Association for the Study of Liver Diseases, practice guidance on metabolic dysfunction-associated steatotic liver disease — ferritin as an inflammation marker", year: "2023" };
const AHA_CDC: Source = { body: "AHA/CDC", detail: "AHA/CDC Scientific Statement, markers of inflammation — CRP, ESR and platelet count as acute-phase measures", year: "2003" };
const KDIGO_CYS: Source = { body: "KDIGO", detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease — confirming eGFR with cystatin C", year: "2024" };

export const NIGHT6_COMBINATION_RULES: CombinationRule[] = [
  // 81 (substitute — spec 81 already existed as calcium-pth-inverse)
  {
    id: "prolactin-lh-cycle",
    params: [
      { canonical: "Prolactin", pattern: "high" },
      { canonical: "LH", pattern: "low" },
    ],
    question: ([prl, lh]) =>
      `My prolactin is high at ${fmt(prl)} and my LH is low at ${fmt(lh)} — could these be related to changes in my cycle, and should prolactin be repeated?`,
    groupLabel: "prolactin and LH",
    readTogether: "because raised prolactin can quieten the hormone signals that drive the menstrual cycle",
    source: ENDO_PRL,
    nextTests: "a repeat morning prolactin, thyroid tests and a pregnancy test where relevant",
    nextTestsSource: ENDO_PRL,
    cannotConclude:
      "A high prolactin with a low LH does not by itself explain why prolactin is raised — stress, sleep, pregnancy, medicines and thyroid function all play a part.",
    cannotConcludeSource: ENDO_PRL,
  },
  // 82
  {
    id: "homocysteine-b12-folate",
    params: [
      { canonical: "Homocysteine", pattern: "high" },
      { canonical: "Vitamin B12", pattern: "low" },
      { canonical: "Folate", pattern: "low" },
    ],
    question: ([hcy, b12, fol]) =>
      `My homocysteine is high at ${fmt(hcy)} while my vitamin B12 is low at ${fmt(b12)} and my folate is low at ${fmt(fol)} — are these linked, and how does this fit with my overall heart health?`,
    groupLabel: "homocysteine with vitamin B12 and folate",
    readTogether:
      "because the body needs B12 and folate to clear homocysteine, and in population data all three together are associated with higher cardiovascular risk",
    source: AHA_HCY,
    patternName: "a B-vitamin and homocysteine pattern",
    patternSource: BSH_B12,
    nextTests: "repeat B12 and folate and a blood count with MCV",
    nextTestsSource: BSH_B12,
    cannotConclude:
      "These three values describe a vitamin-linked rise in homocysteine, not a personal heart-risk figure — population associations describe groups, not individuals.",
    cannotConcludeSource: AHA_HCY,
  },
  // 83
  {
    id: "eosinophils-absolute-count",
    params: [
      { canonical: "Eosinophils", pattern: "high" },
      { canonical: "Absolute Eosinophil Count", pattern: "high" },
    ],
    question: ([eos, aec]) =>
      `My eosinophils are high at ${fmt(eos)} with an absolute count of ${fmt(aec)} — could this relate to allergies or a parasite, and would an IgE or stool test help?`,
    groupLabel: "the eosinophil percentage and absolute count",
    readTogether:
      "because the absolute count confirms a true rise, and a raised IgE alongside it helps a doctor weigh an allergic or parasitic process — clinical history determines which",
    source: BSH_EOS,
    patternName: "an allergy-or-parasite context pattern",
    patternSource: BSH_EOS,
    nextTests: "total IgE and a stool test for parasites",
    nextTestsSource: BSH_EOS,
    cannotConclude:
      "A raised eosinophil count does not by itself tell an allergy from a parasite — your history, IgE and a stool test tell them apart.",
    cannotConcludeSource: BSH_EOS,
  },
  // 84
  {
    id: "sodium-osmolality-low",
    params: [
      { canonical: "Sodium", pattern: "low" },
      { canonical: "Serum Osmolality", pattern: "low" },
    ],
    question: ([na, osm]) =>
      `My sodium is low at ${fmt(na)} and my serum osmolality is low at ${fmt(osm)} — should my urine sodium be checked, and could my fluids or medicines be involved?`,
    groupLabel: "sodium and serum osmolality",
    readTogether:
      "because osmolality shows whether the blood is genuinely dilute, and urine sodium then shows whether the kidneys are holding on to or losing salt",
    source: NICE_NA,
    nextTests: "urine sodium and urine osmolality",
    nextTestsSource: NICE_NA,
    cannotConclude:
      "A low sodium with a low osmolality does not by itself explain the cause — fluids, medicines, hormones and kidney handling each play a part.",
    cannotConcludeSource: NICE_NA,
  },
  // 85
  {
    id: "potassium-egfr-bicarbonate",
    params: [
      { canonical: "Potassium", pattern: "high" },
      { canonical: "eGFR", pattern: "low" },
      { canonical: "Bicarbonate", pattern: "low" },
    ],
    question: ([k, egfr, hco3]) =>
      `My potassium is high at ${fmt(k)}, my eGFR is low at ${fmt(egfr)} and my bicarbonate is low at ${fmt(hco3)} — should these be repeated together, and what would you check?`,
    groupLabel: "potassium, eGFR and bicarbonate",
    readTogether:
      "because the kidneys clear potassium and help keep the body's acid balance, so a doctor reads filtration, potassium and bicarbonate as a triad",
    source: KDIGO,
    patternName: "a kidney-electrolyte triad",
    patternSource: KDIGO,
    nextTests: "a repeat potassium and kidney function with a review of medicines",
    nextTestsSource: KDIGO,
    cannotConclude:
      "These values do not by themselves show whether the potassium rise is in the body or the sample, or how long eGFR has been lower — repeat tests answer both.",
    cannotConcludeSource: KDIGO,
  },
  // 86
  {
    id: "prolactin-tsh",
    params: [
      { canonical: "Prolactin", pattern: "high" },
      { canonical: "TSH", pattern: "high" },
    ],
    question: ([prl, tsh]) =>
      `My prolactin is high at ${fmt(prl)} and my TSH is high at ${fmt(tsh)} — should my thyroid be looked at before the prolactin on its own?`,
    groupLabel: "thyroid function and prolactin",
    readTogether:
      "because a slower thyroid can raise prolactin, so thyroid function is interpreted alongside prolactin",
    source: ATA_HYPO,
    patternName: "a thyroid-prolactin link pattern",
    patternSource: ENDO_PRL,
    nextTests: "free T4 and a repeat prolactin",
    nextTestsSource: ENDO_PRL,
    cannotConclude:
      "A high TSH with a high prolactin does not by itself show which came first or whether stress or a medicine is involved.",
    cannotConcludeSource: ENDO_PRL,
  },
  // 87
  {
    id: "ggt-isolated-alt-ast-normal",
    params: [
      { canonical: "GGT", pattern: "high" },
      { canonical: "ALT (SGPT)", pattern: "normal" },
      { canonical: "AST (SGOT)", pattern: "normal" },
    ],
    question: ([ggt]) =>
      `My GGT is high at ${fmt(ggt)} while my ALT and AST are within range — could alcohol, a medicine or my weight be behind this, and should it be repeated?`,
    groupLabel: "GGT with ALT and AST",
    readTogether:
      "because GGT can rise with alcohol, certain medicines, extra weight or bile-flow irritation without liver-cell stress, which ALT and AST reflect",
    source: AASLD,
    patternName: "an isolated GGT pattern",
    patternSource: AASLD,
    nextTests: "a repeat GGT with ALP and bilirubin",
    nextTestsSource: AASLD,
    cannotConclude:
      "A raised GGT with normal ALT and AST does not by itself say which everyday factor is responsible.",
    cannotConcludeSource: AASLD,
  },
  // 88
  {
    id: "shbg-insulin-tg",
    params: [
      { canonical: "SHBG", pattern: "low" },
      { canonical: "Fasting Insulin", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
    ],
    question: ([shbg, ins, tg]) =>
      `My SHBG is low at ${fmt(shbg)}, my fasting insulin is high at ${fmt(ins)} and my triglycerides are high at ${fmt(tg)} — are these connected, and would glucose tests help?`,
    groupLabel: "SHBG, fasting insulin and triglycerides",
    readTogether:
      "because higher insulin lowers SHBG production and raises triglycerides, so a doctor reads the three as markers of how the body is handling insulin",
    source: ENDO_PCOS,
    patternName: "an insulin-SHBG-lipid triad",
    patternSource: ENDO_PCOS,
    nextTests: "fasting glucose and HbA1c",
    nextTestsSource: ENDO_PCOS,
    cannotConclude:
      "These three values describe how the body is handling insulin, not a diagnosis, which a doctor confirms with glucose tests and your history.",
    cannotConcludeSource: ENDO_PCOS,
  },
  // 89
  {
    id: "normocytic-normal-stores",
    params: [
      { canonical: "RBC", pattern: "low" },
      { canonical: "MCV", pattern: "normal" },
      { canonical: "Serum Iron", pattern: "normal" },
      { canonical: "Vitamin B12", pattern: "normal" },
      { canonical: "Folate", pattern: "normal" },
    ],
    question: ([rbc]) =>
      `My red-cell count is low at ${fmt(rbc)} while my red-cell size, iron, B12 and folate are within range — would a reticulocyte count help show what is going on?`,
    groupLabel: "the red-cell count with red-cell size, iron, B12 and folate",
    readTogether:
      "because normal-sized red cells with normal iron and vitamin stores narrow where a doctor looks next",
    source: BSH_ANAEMIA,
    nextTests: "a reticulocyte count, kidney and thyroid function and a blood film",
    nextTestsSource: BSH_ANAEMIA,
    cannotConclude:
      "A low red-cell count with normal stores does not by itself explain the cause; a reticulocyte count comes first, and bone marrow assessment is only occasionally needed.",
    cannotConcludeSource: BSH_ANAEMIA,
  },
  // 90
  {
    id: "ldh-urate-phosphate",
    params: [
      { canonical: "LDH", pattern: "high" },
      { canonical: "Uric Acid", pattern: "high" },
      { canonical: "Phosphorus", pattern: "high" },
    ],
    question: ([ldh, ua, p]) =>
      `My LDH is high at ${fmt(ldh)}, my uric acid is high at ${fmt(ua)} and my phosphate is high at ${fmt(p)} — could the sample or recent exercise explain this, and should it be repeated?`,
    groupLabel: "LDH, uric acid and phosphate",
    readTogether:
      "because all three are released when cells break down rapidly, so a doctor reads them as a cell-turnover triad and the clinical picture determines the cause",
    source: STATPEARLS_LDH,
    patternName: "a cell turnover pattern",
    patternSource: STATPEARLS_LDH,
    nextTests: "a promptly handled repeat sample with potassium, calcium and kidney function",
    nextTestsSource: STATPEARLS_LDH,
    cannotConclude:
      "These three values do not by themselves show whether the rise happened in the body or in the tube, or why.",
    cannotConcludeSource: STATPEARLS_LDH,
  },
  // 91
  {
    id: "albumin-crp-esr-protein",
    params: [
      { canonical: "Albumin", pattern: "low" },
      { canonical: "CRP", pattern: "high" },
      { canonical: "ESR", pattern: "high" },
      { canonical: "Total Protein", pattern: "low" },
    ],
    question: ([alb, crp, esr, tp]) =>
      `My albumin is low at ${fmt(alb)} and total protein low at ${fmt(tp)}, while my CRP is ${fmt(crp)} and ESR ${fmt(esr)} are high — is inflammation lowering my albumin rather than my diet?`,
    groupLabel: "albumin and total protein with CRP and ESR",
    readTogether:
      "because inflammation suppresses albumin production independently of dietary intake, so the protein results are read alongside the inflammation markers",
    source: STATPEARLS_ALB,
    patternName: "an inflammation-protein pattern",
    patternSource: STATPEARLS_ALB,
    nextTests: "repeat tests once any illness settles, with liver, kidney and urine protein checks",
    nextTestsSource: STATPEARLS_ALB,
    cannotConclude:
      "These values do not by themselves show whether food intake is involved, because inflammation lowers albumin on its own.",
    cannotConcludeSource: STATPEARLS_ALB,
  },
  // 92 — closest to the T2 line: context only, never a diagnosis.
  {
    id: "ana-esr-autoimmune-context",
    params: [
      { canonical: "ANA", pattern: "high" },
      { canonical: "ESR", pattern: "high" },
    ],
    question: ([ana, esr]) =>
      `My ANA is positive at ${fmt(ana)} and my ESR is high at ${fmt(esr)} — given my symptoms, are anti-dsDNA or complement tests worth doing, or is this commonly seen in healthy people?`,
    groupLabel: "ANA and ESR",
    readTogether:
      "because an antibody screen and a general inflammation marker are interpreted together, and doctors may add anti-dsDNA and complement C3 and C4 when symptoms fit — any conclusion requires clinical and serological criteria",
    source: ACR_ANA,
    nextTests: "anti-dsDNA and complement C3 and C4, guided by symptoms",
    nextTestsSource: ACR_ANA,
    cannotConclude:
      "A positive ANA with a high ESR describes laboratory markers only; a positive ANA is common in healthy people, and only a clinical assessment with agreed criteria can say more.",
    cannotConcludeSource: ACR_ANA,
  },
  // 93 (blood pressure = context)
  {
    id: "cortisol-glucose-stress",
    params: [
      { canonical: "Cortisol", pattern: "high" },
      { canonical: "Fasting Glucose", pattern: "high" },
    ],
    question: ([cort, glu]) =>
      `My cortisol is high at ${fmt(cort)} and my fasting glucose is high at ${fmt(glu)} — could stress or the timing of the test explain both, and should my blood pressure be checked too?`,
    groupLabel: "cortisol and fasting glucose",
    readTogether:
      "because cortisol raises blood sugar, and in population data chronic stress and raised cortisol are associated with both higher glucose and higher blood pressure",
    source: ENDO_CORT,
    patternName: "a stress-metabolic pattern",
    patternSource: ENDO_CORT,
    nextTests: "a repeat cortisol at a set time, HbA1c and a blood-pressure check",
    nextTestsSource: ENDO_CORT,
    cannotConclude:
      "A single cortisol result depends heavily on the time of day, stress and sleep, so these values do not by themselves explain either rise.",
    cannotConcludeSource: ENDO_CORT,
  },
  // 94
  {
    id: "alp-vitd-ca-pth",
    params: [
      { canonical: "Alkaline Phosphatase (ALP)", pattern: "high" },
      { canonical: "Vitamin D (25-OH)", pattern: "low" },
      { canonical: "Calcium", pattern: "low" },
      { canonical: "Parathyroid Hormone (PTH)", pattern: "high" },
    ],
    question: ([alp, vd, ca, pth]) =>
      `My ALP is high at ${fmt(alp)}, vitamin D low at ${fmt(vd)}, calcium low at ${fmt(ca)} and PTH high at ${fmt(pth)} — how are these connected, and what should we check next?`,
    groupLabel: "ALP, vitamin D, calcium and PTH",
    readTogether:
      "because together they describe how the body is balancing bone minerals — vitamin D for absorption, PTH defending calcium and ALP reflecting bone activity",
    source: ENDO_VITD,
    patternName: "a bone mineral pattern",
    patternSource: ENDO_VITD,
    nextTests: "repeat calcium and vitamin D with phosphate and kidney function",
    nextTestsSource: ENDO_VITD,
    cannotConclude:
      "These four values describe a significant shift in bone-mineral balance, not its cause or the state of the bones.",
    cannotConcludeSource: ENDO_VITD,
  },
  // 95
  {
    id: "testosterone-lh-fsh",
    params: [
      { canonical: "Total Testosterone", pattern: "low" },
      { canonical: "LH", pattern: "high" },
      { canonical: "FSH", pattern: "high" },
    ],
    question: ([t, lh, fsh]) =>
      `My testosterone is low at ${fmt(t)} while my LH is high at ${fmt(lh)} and FSH high at ${fmt(fsh)} — should this be confirmed with early-morning tests, and what would you look at next?`,
    groupLabel: "testosterone with LH and FSH",
    readTogether:
      "because LH and FSH are the brain's signals to the testes — high signals with a low testosterone show the signal is present while the gland's response is reduced",
    source: ENDO_T,
    patternName: "a primary gonadal context pattern",
    patternSource: ENDO_T,
    nextTests: "repeat early-morning testosterone and prolactin",
    nextTestsSource: ENDO_T,
    cannotConclude:
      "These values describe where the signal-and-response balance sits, not a diagnosis; testosterone varies through the day, so repeat morning tests come first.",
    cannotConcludeSource: ENDO_T,
  },
  // 96
  {
    id: "tg-vldl-hdl-ldl-normal",
    params: [
      { canonical: "Triglycerides", pattern: "high" },
      { canonical: "VLDL Cholesterol", pattern: "high" },
      { canonical: "HDL Cholesterol", pattern: "low" },
      { canonical: "LDL Cholesterol", pattern: "normal" },
    ],
    question: ([tg, vldl, hdl]) =>
      `My triglycerides are high at ${fmt(tg)} and VLDL high at ${fmt(vldl)}, with HDL low at ${fmt(hdl)} while my LDL is within range — how should we read my lipids given the normal LDL?`,
    groupLabel: "triglycerides and VLDL with HDL and LDL",
    readTogether:
      "because with a normal LDL the lipid picture is read through the triglyceride-to-HDL balance and the size of the cholesterol-carrying particles",
    source: EAS_TG,
    patternName: "an isolated triglyceride pattern",
    patternSource: EAS_TG,
    nextTests: "non-HDL cholesterol or ApoB and a fasting glucose or HbA1c",
    nextTestsSource: EAS_TG,
    cannotConclude:
      "These values describe the shape of the lipid result, not a personal heart-risk figure, which a doctor estimates from all your risk factors.",
    cannotConcludeSource: EAS_TG,
  },
  // 97
  {
    id: "ferritin-tsat-tibc-rdw",
    params: [
      { canonical: "Ferritin", pattern: "low" },
      { canonical: "Transferrin Saturation", pattern: "low" },
      { canonical: "TIBC", pattern: "high" },
      { canonical: "RDW", pattern: "high" },
    ],
    question: ([fer, tsat, tibc, rdw]) =>
      `My ferritin is low at ${fmt(fer)} and transferrin saturation low at ${fmt(tsat)}, with TIBC high at ${fmt(tibc)} and RDW high at ${fmt(rdw)} — what do these iron results mean together, and what is the next step?`,
    groupLabel: "the iron studies with RDW",
    readTogether:
      "because low stores, low saturation and a high binding capacity describe iron supply, and a high RDW reflects the mixed red-cell sizes produced when iron runs short",
    source: BSH_IRON,
    patternName: "an iron-deficient pattern with anisocytosis",
    patternSource: BSH_IRON,
    nextTests: "a blood count review and a look at possible sources of iron loss",
    nextTestsSource: BSH_IRON,
    cannotConclude:
      "These values describe iron supply and red-cell sizes, not why iron is low — diet, absorption and blood loss are worked out by your doctor.",
    cannotConcludeSource: BSH_IRON,
  },
  // 98
  {
    id: "alt-ggt-ferritin-tg",
    params: [
      { canonical: "ALT (SGPT)", pattern: "high" },
      { canonical: "GGT", pattern: "high" },
      { canonical: "Ferritin", pattern: "high" },
      { canonical: "Triglycerides", pattern: "high" },
    ],
    question: ([alt, ggt, fer, tg]) =>
      `My ALT is high at ${fmt(alt)}, GGT high at ${fmt(ggt)}, ferritin high at ${fmt(fer)} and triglycerides high at ${fmt(tg)} — could these be related to my weight, diet or alcohol, and what should we check?`,
    groupLabel: "ALT and GGT with ferritin and triglycerides",
    readTogether:
      "because ferritin is an inflammation marker as well as an iron marker, so the liver enzymes, ferritin and triglycerides are read together as a metabolic-inflammatory liver cluster",
    source: AASLD_MET,
    patternName: "a metabolic-inflammatory liver cluster",
    patternSource: AASLD_MET,
    nextTests: "transferrin saturation, fasting glucose or HbA1c and a liver ultrasound where your doctor advises",
    nextTestsSource: AASLD_MET,
    cannotConclude:
      "These four values describe the shape of the result, not a diagnosis; a high ferritin here does not by itself mean too much iron.",
    cannotConcludeSource: AASLD_MET,
  },
  // 99 (fibrinogen = next test)
  {
    id: "hscrp-esr-platelets-inflammation",
    params: [
      { canonical: "hs-CRP", pattern: "high" },
      { canonical: "ESR", pattern: "high" },
      { canonical: "Platelet Count", pattern: "high" },
    ],
    question: ([crp, esr, plt]) =>
      `My hs-CRP is high at ${fmt(crp)}, my ESR is high at ${fmt(esr)} and my platelets are high at ${fmt(plt)} — could a recent illness explain this, and should they be repeated?`,
    groupLabel: "hs-CRP, ESR and the platelet count",
    readTogether:
      "because these three respond through different inflammation pathways, so when all three are raised together a doctor reads it as significant systemic inflammation",
    source: AHA_CDC,
    nextTests: "a repeat after any illness settles, with fibrinogen and a blood film where your doctor advises",
    nextTestsSource: AHA_CDC,
    cannotConclude:
      "Three raised inflammation markers do not by themselves say where the inflammation is or what is causing it.",
    cannotConcludeSource: AHA_CDC,
  },
  // 100
  {
    id: "egfr-creatinine-cystatin",
    params: [
      { canonical: "eGFR", pattern: "low" },
      { canonical: "Creatinine", pattern: "high" },
      { canonical: "Cystatin C", pattern: "high" },
    ],
    question: ([egfr, cr, cys]) =>
      `My eGFR is low at ${fmt(egfr)}, with creatinine high at ${fmt(cr)} and cystatin C high at ${fmt(cys)} — since both markers agree, what does this mean for how we follow my kidney function?`,
    groupLabel: "the creatinine-based and cystatin C-based kidney markers",
    readTogether:
      "because cystatin C does not depend on muscle mass, so when both kidney estimates agree a doctor has a firmer picture of filtration",
    source: KDIGO_CYS,
    nextTests: "a urine albumin-to-creatinine ratio and a repeat in three months",
    nextTestsSource: KDIGO_CYS,
    cannotConclude:
      "Agreement between the two markers describes filtration at one point in time; kidney function is judged on repeat results over months, not one set.",
    cannotConcludeSource: KDIGO_CYS,
  },
];
