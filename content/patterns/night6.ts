/**
 * content/patterns/night6.ts — NIGHT6 Task 6. Seventeen English pattern pages
 * (33 → 50), same structure as content/patterns/data.ts: comfortNote →
 * commonCauses (benign first) → food hub → lifestyle → cannotDetermine → FAQs.
 * Spread into PATTERN_PAGES; FAQPage + MedicalWebPage (+ speakable) come from the
 * /patterns/[slug] route; systems wiring is PATTERN_SYSTEMS in
 * content/systems/taxonomy.ts; the Night-6 combination rules (81–100) link here
 * via RULE_ID_TO_PATTERN_SLUG.
 *
 * Every param links to a PUBLISHED parameter page. Where the spec's marker has no
 * parameter page on the site (urine sodium, IgE, anti-dsDNA, complement C3/C4,
 * blood pressure, cycle history), the pattern is anchored on the published
 * markers and the missing one is named as a next test or as context — never as a
 * linked parameter. Nothing here states a diagnosis or predicts an outcome (T2).
 */
import type { PatternPage, PatternSource } from "@/content/patterns/types";

const REVIEWED = "2026-09-18";

const ENDO_CA: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, guidance on the evaluation of hypercalcaemia and parathyroid disorders", year: "2022" };
const NICE_PTH: PatternSource = { body: "NICE", detail: "NICE guideline NG132, Hyperparathyroidism (primary): diagnosis, assessment and initial management", year: "2019" };
const NICE_NA: PatternSource = { body: "NICE", detail: "NICE Clinical Knowledge Summaries, Hyponatraemia", year: "2023" };
const KDIGO: PatternSource = { body: "KDIGO", detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease", year: "2024" };
const ENDO_VITD: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on vitamin D", year: "2011" };
const ENDO_PRL: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on the diagnosis and treatment of hyperprolactinemia", year: "2011" };
const ENDO_PCOS: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on the diagnosis and treatment of polycystic ovary syndrome", year: "2013" };
const ENDO_CORT: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on the evaluation of high cortisol", year: "2008" };
const ADA: PatternSource = { body: "ADA", detail: "American Diabetes Association, Standards of Care in Diabetes", year: "2024" };
const BSH_ANAEMIA: PatternSource = { body: "British Society for Haematology", detail: "British Society for Haematology, guidance on the laboratory investigation of anaemia", year: "2021" };
const BSH_EOS: PatternSource = { body: "British Society for Haematology", detail: "British Society for Haematology, Guideline for the investigation and management of eosinophilia", year: "2017" };
const BSH_B12: PatternSource = { body: "British Society for Haematology", detail: "British Society for Haematology, diagnosis and treatment of cobalamin and folate disorders", year: "2014" };
const STATPEARLS_LDH: PatternSource = { body: "StatPearls", detail: "StatPearls (NCBI Bookshelf), Lactate Dehydrogenase", year: "2023" };
const CLSI_HIL: PatternSource = { body: "CLSI", detail: "CLSI C56-A, Hemolysis, Icterus, and Lipemia/Turbidity Indices as Indicators of Interference", year: "2012" };
const STATPEARLS_ALB: PatternSource = { body: "StatPearls", detail: "StatPearls (NCBI Bookshelf), Hypoalbuminemia", year: "2023" };
const WHO_CRP: PatternSource = { body: "WHO", detail: "WHO, C-reactive protein concentrations as a marker of inflammation or infection", year: "2014" };
const AASLD: PatternSource = { body: "AASLD", detail: "American Association for the Study of Liver Diseases, evaluation of abnormal liver tests", year: "2023" };
const NCEP: PatternSource = { body: "NCEP ATP III", detail: "National Cholesterol Education Program, Adult Treatment Panel III", year: "2002" };
const EAS_TG: PatternSource = { body: "European Atherosclerosis Society", detail: "European Atherosclerosis Society consensus statement on triglyceride-rich lipoproteins", year: "2021" };
const ATA_HYPO: PatternSource = { body: "ATA", detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism", year: "2014" };
const ENDO_T: PatternSource = { body: "Endocrine Society", detail: "Endocrine Society, Clinical Practice Guideline on testosterone in men with low testosterone", year: "2018" };
const ACR_ANA: PatternSource = { body: "American College of Rheumatology", detail: "American College of Rheumatology, position statement on methodology of testing for antinuclear antibodies", year: "2015" };
const WHO_NUTRITION: PatternSource = { body: "WHO", detail: "WHO, guidance on vitamin and mineral nutrition", year: "2013" };
const ICMR_NIN: PatternSource = { body: "ICMR-NIN", detail: "Indian Council of Medical Research – National Institute of Nutrition, Dietary Guidelines for Indians", year: "2024" };

const WORRIED = "Should I be worried about these results?";

export const NIGHT6_PATTERNS: PatternPage[] = [
  // 1 — High Calcium + Low PTH
  {
    slug: "high-calcium-low-pth",
    patternName: "a calcium-PTH inverse pattern",
    params: [
      { label: "Calcium", direction: "high", paramSlug: "calcium" },
      { label: "PTH", direction: "low", paramSlug: "parathyroid-hormone-pth" },
    ],
    primaryKeyword: "high calcium low PTH",
    whyTogether: "a doctor reads calcium alongside parathyroid hormone because PTH is the body's main calcium thermostat, so when calcium is up the expected response is for PTH to fall, and the two are read as a pair",
    source: ENDO_CA,
    nextTests: "a repeat calcium (often adjusted for albumin or measured as ionised calcium), vitamin D, phosphate and kidney function, and a review of supplements",
    nextTestsSource: NICE_PTH,
    cannotDetermine: "This combination describes how calcium and PTH are moving relative to each other, not why. It cannot on its own tell you the source of the extra calcium, which depends on repeat testing, supplements, vitamin D and your history.",
    relatedPanelSlug: "minerals",
    relatedConditionSlug: "hypercalcaemia",
    comfortNote: "Seeing calcium flagged high can feel unsettling. A low PTH alongside it is the body's normal response to calcium that is up, and the reason is frequently something everyday, such as supplements.",
    commonCauses: [
      { cause: "Taking calcium or vitamin D supplements, sometimes in more than one product", source: ENDO_CA },
      { cause: "Dehydration or a tight tourniquet at the blood draw, which can concentrate calcium in the sample", source: NICE_PTH },
      { cause: "A calcium result that has not been adjusted for albumin", source: NICE_PTH },
    ],
    faqs: [
      { q: WORRIED, a: "A high calcium with a low PTH is a commonly seen pairing, and it usually has ordinary causes such as supplements or dehydration [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Why is my PTH low when my calcium is high?", a: "PTH normally falls when calcium rises, so a low PTH alongside a high calcium is the expected hormone response rather than a separate problem [Endocrine Society]. Your doctor reads the two together." },
      { q: "Could my supplements be involved?", a: "They can be. Calcium and vitamin D supplements, especially when taken in more than one product, are a common reason for a raised calcium [Endocrine Society]. Mention every supplement to your doctor." },
      { q: "What happens next?", a: "Your doctor may repeat calcium and check vitamin D, phosphate and kidney function, and review your supplements, to understand what is behind the pattern [NICE]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 2 — Low Sodium + (Low Osmolality) — urine sodium is the next test
  {
    slug: "low-sodium-low-osmolality",
    patternName: "a low-sodium context pattern",
    params: [
      { label: "Sodium", direction: "low", paramSlug: "sodium" },
      { label: "Serum Osmolality", direction: "low", paramSlug: "serum-osmolality" },
    ],
    primaryKeyword: "low sodium low osmolality",
    whyTogether: "a doctor reads sodium alongside serum osmolality because osmolality shows whether the blood is genuinely dilute, and a urine sodium result is then used to see how the kidneys are handling salt",
    source: NICE_NA,
    nextTests: "urine sodium and urine osmolality, a review of fluid intake and medicines, and sometimes thyroid and cortisol tests",
    nextTestsSource: NICE_NA,
    cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why sodium is low — fluid intake, medicines, hormones and kidney handling each play a part, which is why urine sodium is usually checked next.",
    relatedPanelSlug: "electrolytes",
    relatedConditionSlug: "hyponatraemia",
    comfortNote: "Seeing sodium flagged low can feel worrying. Mildly low sodium is a commonly seen result, and it often has everyday reasons such as drinking a lot of water.",
    commonCauses: [
      { cause: "Drinking large amounts of water or other fluids in a short time", source: NICE_NA },
      { cause: "Some commonly used medicines, such as certain water tablets and antidepressants", source: NICE_NA },
      { cause: "Recent vomiting, diarrhoea or heavy sweating", source: NICE_NA },
    ],
    faqs: [
      { q: WORRIED, a: "Mildly low sodium is commonly seen and usually has ordinary causes such as high fluid intake or a medicine [NICE]. It is a starting point, not a diagnosis — your doctor works out the cause and how quickly to recheck." },
      { q: "Why does my doctor want a urine sodium test?", a: "Urine sodium shows how the kidneys are handling salt, which helps your doctor tell apart the everyday reasons for a low blood sodium [NICE]." },
      { q: "Could my medicines be involved?", a: "They can be. Some commonly used medicines can lower sodium [NICE]. Bring a list of everything you take, and do not stop anything without speaking to your doctor." },
      { q: "What happens next?", a: "Your doctor may check urine sodium and urine osmolality and review fluids and medicines, to understand what is behind the pattern [NICE]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 3 — High Potassium + Low eGFR
  {
    slug: "high-potassium-low-egfr",
    patternName: "a kidney-electrolyte pattern",
    params: [
      { label: "Potassium", direction: "high", paramSlug: "potassium" },
      { label: "eGFR", direction: "low", paramSlug: "egfr" },
    ],
    primaryKeyword: "high potassium low eGFR",
    whyTogether: "a doctor reads potassium alongside eGFR because the kidneys clear most of the body's potassium, so a lower filtration estimate and a higher potassium are looked at together",
    source: KDIGO,
    nextTests: "a repeat potassium (drawn without a tight tourniquet and processed promptly), bicarbonate, repeat kidney function and a review of medicines and diet",
    nextTestsSource: KDIGO,
    cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you whether the potassium is truly raised in your body or raised in the sample, or how long the eGFR has been lower — repeat tests answer both.",
    relatedPanelSlug: "kidney",
    relatedConditionSlug: "hyperkalaemia",
    comfortNote: "Seeing potassium and kidney numbers flagged together can feel worrying. A raised potassium is often a sample-handling effect, and a single eGFR is always confirmed with a repeat before anything is concluded.",
    commonCauses: [
      { cause: "Red cells breaking open in the sample during the draw or a delay in processing, which releases potassium", source: CLSI_HIL },
      { cause: "Dehydration on the day of the test, which can lower eGFR temporarily", source: KDIGO },
      { cause: "Some commonly used blood-pressure medicines or potassium-based salt substitutes", source: KDIGO },
    ],
    faqs: [
      { q: WORRIED, a: "This pairing is commonly seen, and a raised potassium is often a sample-handling effect [KDIGO]. It is a starting point, not a diagnosis — your doctor confirms both values with a repeat test." },
      { q: "Could the potassium result be a lab effect?", a: "It can be. Potassium can leak out of red cells if the sample is shaken, drawn with a tight tourniquet or processed late, which raises the reading [CLSI]." },
      { q: "Does one low eGFR mean my kidneys are damaged?", a: "No. A single eGFR can dip with dehydration, a high-protein meal or exercise. Kidney function is judged on repeat results over time, not one number [KDIGO]." },
      { q: "What happens next?", a: "Your doctor may repeat potassium and kidney function, check bicarbonate and review medicines and diet, to understand what is behind the pattern [KDIGO]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 4 — High ALP + Low Vitamin D + Low Calcium + High PTH
  {
    slug: "high-alp-low-vitamin-d-low-calcium-high-pth",
    patternName: "a bone mineral pattern",
    params: [
      { label: "ALP", direction: "high", paramSlug: "alkaline-phosphatase-alp" },
      { label: "Vitamin D", direction: "low", paramSlug: "vitamin-d-25-oh" },
      { label: "Calcium", direction: "low", paramSlug: "calcium" },
      { label: "PTH", direction: "high", paramSlug: "parathyroid-hormone-pth" },
    ],
    primaryKeyword: "high ALP low vitamin D high PTH",
    whyTogether: "a doctor reads these four together because vitamin D helps absorb calcium, PTH rises when calcium runs low, and bone-building activity lifts ALP, so together they describe how the body is balancing bone minerals",
    source: ENDO_VITD,
    nextTests: "repeat calcium and vitamin D, phosphate, kidney function and, where helpful, a bone-specific ALP",
    nextTestsSource: ENDO_VITD,
    cannotDetermine: "This combination describes how bone minerals are being balanced, not why. It cannot on its own tell you the cause or the state of your bones, which depends on repeat tests, diet, sunlight, absorption and your history.",
    relatedPanelSlug: "vitamins",
    relatedConditionSlug: "vitamin-d-deficiency",
    comfortNote: "Seeing four values flagged together can feel a lot to take in. They are linked by one chain — vitamin D, calcium, PTH and bone activity — and the most common starting point is simply low vitamin D, which is very common in India.",
    commonCauses: [
      { cause: "Limited sunlight exposure from indoor routines or covering up", source: ENDO_VITD },
      { cause: "Lower vitamin D and calcium in an everyday diet", source: ICMR_NIN },
      { cause: "Higher needs during pregnancy, breastfeeding or growth", source: WHO_NUTRITION },
    ],
    foodHubSlug: "calcium-rich-foods",
    faqs: [
      { q: WORRIED, a: "This is a commonly seen chain of results and it usually starts with ordinary low vitamin D [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Why are four results flagged at once?", a: "They are linked. Low vitamin D lowers calcium absorption, PTH rises to protect calcium, and bone activity lifts ALP — so one change can flag all four [Endocrine Society]." },
      { q: "Should I take vitamin D or calcium on my own?", a: "It is best not to before the cause and the right approach are known. Your doctor confirms what is going on first and advises on any steps that suit you." },
      { q: "What happens next?", a: "Your doctor may repeat calcium and vitamin D and check phosphate and kidney function, to understand what is behind the pattern [Endocrine Society]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 5 — High Prolactin (+ cycle context) — LH low
  {
    slug: "high-prolactin-low-lh",
    patternName: "a prolactin-cycle context pattern",
    params: [
      { label: "Prolactin", direction: "high", paramSlug: "prolactin" },
      { label: "LH", direction: "low", paramSlug: "lh" },
    ],
    primaryKeyword: "high prolactin low LH",
    whyTogether: "a doctor reads prolactin alongside LH because raised prolactin can quieten the signals that drive the menstrual cycle, which is why these results are often reviewed together with any change in periods",
    source: ENDO_PRL,
    nextTests: "a repeat prolactin taken calmly in the morning, a pregnancy test where relevant, thyroid tests and a review of medicines",
    nextTestsSource: ENDO_PRL,
    cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why prolactin is raised or explain a change in your cycle — stress, sleep, medicines, pregnancy and thyroid function all play a part.",
    relatedPanelSlug: "hormones",
    relatedConditionSlug: "hyperprolactinaemia",
    comfortNote: "Seeing hormone values flagged, especially alongside changes in your periods, can feel worrying. Prolactin is sensitive to everyday things like stress and a poor night's sleep, and a repeat test is common.",
    commonCauses: [
      { cause: "Stress, a difficult blood draw or exercise shortly before the test", source: ENDO_PRL },
      { cause: "Pregnancy or breastfeeding", source: ENDO_PRL },
      { cause: "Some commonly used medicines, such as certain anti-sickness and mental-health medicines", source: ENDO_PRL },
    ],
    faqs: [
      { q: WORRIED, a: "A mildly raised prolactin is commonly seen and often has ordinary causes such as stress or a medicine [Endocrine Society]. It is a starting point, not a diagnosis — your doctor usually repeats it first." },
      { q: "Could this explain my irregular periods?", a: "It can be part of the picture, because prolactin can quieten the cycle signals [Endocrine Society]. Your doctor looks at your cycle history, pregnancy status and other hormones before linking the two." },
      { q: "Why might my doctor repeat the test?", a: "Prolactin rises with stress, sleep and even the blood draw itself, so a calm morning repeat is the usual next step [Endocrine Society]." },
      { q: "What happens next?", a: "Your doctor may repeat prolactin, check thyroid function and pregnancy status where relevant, and review medicines, to understand what is behind the pattern [Endocrine Society]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 6 — Low SHBG + High Fasting Insulin
  {
    slug: "low-shbg-high-fasting-insulin",
    patternName: "an insulin-SHBG link pattern",
    params: [
      { label: "SHBG", direction: "low", paramSlug: "shbg" },
      { label: "Fasting Insulin", direction: "high", paramSlug: "fasting-insulin" },
    ],
    primaryKeyword: "low SHBG high fasting insulin",
    whyTogether: "a doctor reads SHBG alongside fasting insulin because higher insulin levels lower SHBG production in the liver, which in turn leaves more hormone free in the blood, so the two are read as a pair",
    source: ENDO_PCOS,
    nextTests: "fasting glucose, HbA1c and a lipid profile, and for women a review of cycle history and androgen levels",
    nextTestsSource: ADA,
    cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you how your body handles glucose over time or explain any hormone symptoms, which needs glucose tests and your history.",
    relatedPanelSlug: "hormones",
    relatedConditionSlug: "pcos",
    comfortNote: "Seeing these two values flagged together can feel confusing. They are connected by one everyday mechanism, and this pairing often responds to changes in activity and diet.",
    commonCauses: [
      { cause: "Lower physical activity in day-to-day routines", source: ADA },
      { cause: "Carrying extra weight, especially around the middle", source: ENDO_PCOS },
      { cause: "Everyday diet patterns high in refined carbohydrates", source: ICMR_NIN },
    ],
    foodHubSlug: "fibre-rich-foods",
    lifestyleNote: "Regular physical activity improves how the body responds to insulin, which is linked to SHBG levels [Endocrine Society]. Your doctor can suggest an activity level that suits you.",
    lifestyleSource: ENDO_PCOS,
    faqs: [
      { q: WORRIED, a: "This is a commonly seen pairing and it usually relates to everyday factors such as activity and weight [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out what it means for you." },
      { q: "Why would insulin affect SHBG?", a: "Higher insulin signals the liver to make less SHBG, the protein that carries sex hormones, so the two often move in opposite directions [Endocrine Society]." },
      { q: "Could my lifestyle be involved?", a: "It can be. Lower activity, extra weight and refined-carbohydrate-heavy eating are common reasons for this pairing [ADA]. Your doctor can advise on changes that fit you." },
      { q: "What happens next?", a: "Your doctor may check fasting glucose, HbA1c and lipids, and review cycle history where relevant, to understand what is behind the pattern [ADA]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 7 — High Cortisol + High Fasting Glucose (blood pressure = context)
  {
    slug: "high-cortisol-high-fasting-glucose",
    patternName: "a stress-metabolic pattern",
    params: [
      { label: "Cortisol", direction: "high", paramSlug: "cortisol" },
      { label: "Fasting Glucose", direction: "high", paramSlug: "fasting-glucose" },
    ],
    primaryKeyword: "high cortisol high fasting glucose",
    whyTogether: "a doctor reads cortisol alongside fasting glucose because cortisol raises blood sugar as part of the stress response, and both are usually read together with blood pressure readings",
    source: ENDO_CORT,
    nextTests: "a repeat cortisol at a set time of day (or a specialised cortisol test), HbA1c, and a blood-pressure check",
    nextTestsSource: ENDO_CORT,
    cannotDetermine: "This combination describes the shape of the result, not its cause. A single cortisol result depends heavily on the time of day, stress and sleep, so it cannot on its own tell you why either value is raised.",
    relatedPanelSlug: "hormones",
    comfortNote: "Seeing a stress hormone and blood sugar flagged together can feel unsettling. Cortisol swings a great deal through the day and with stress or poor sleep, so a single high reading is very common.",
    commonCauses: [
      { cause: "Physical or emotional stress, including the stress of the blood draw", source: ENDO_CORT },
      { cause: "A test taken at a different time of day than intended, or after a poor night's sleep", source: ENDO_CORT },
      { cause: "Some commonly used medicines, including steroid creams, inhalers or tablets", source: ENDO_CORT },
    ],
    faqs: [
      { q: WORRIED, a: "This pairing is commonly seen, and a single high cortisol usually reflects ordinary stress, sleep or timing [Endocrine Society]. It is a starting point, not a diagnosis — your doctor decides whether to retest." },
      { q: "Can stress really raise my blood sugar?", a: "Yes. Cortisol is a stress hormone that raises blood sugar, so the two often rise together on the same day [Endocrine Society]." },
      { q: "Does my blood pressure matter here?", a: "Your doctor usually looks at blood pressure alongside these two results, because cortisol affects both. Bring any home blood-pressure readings with you." },
      { q: "What happens next?", a: "Your doctor may repeat cortisol at a set time or use a specialised cortisol test, and check HbA1c and blood pressure, to understand what is behind the pattern [Endocrine Society]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 8 — Low RBC + Normal MCV + Low Reticulocyte
  {
    slug: "low-rbc-normal-mcv-low-reticulocyte",
    patternName: "a low red-cell production pattern",
    params: [
      { label: "RBC", direction: "low", paramSlug: "rbc" },
      { label: "MCV", direction: "normal", paramSlug: "mcv" },
      { label: "Reticulocyte Count", direction: "low", paramSlug: "reticulocyte-count" },
    ],
    primaryKeyword: "low RBC normal MCV low reticulocyte count",
    whyTogether: "a doctor reads these together because the reticulocyte count shows how many new red cells the bone marrow is releasing, and a normal MCV means the cells are a usual size, which narrows where to look",
    source: BSH_ANAEMIA,
    nextTests: "iron studies, B12 and folate, kidney and thyroid function, and a blood film",
    nextTestsSource: BSH_ANAEMIA,
    cannotDetermine: "This combination describes red-cell production, not its cause. It cannot on its own tell you why fewer new red cells are being released — that needs the follow-up tests and your history, and only occasionally a specialist bone marrow assessment.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "anaemia-of-chronic-disease",
    comfortNote: "Seeing red-cell values flagged can feel worrying. A slower release of new red cells is commonly temporary, for example after a recent illness, and your doctor has clear tests to look at next.",
    commonCauses: [
      { cause: "A recent viral illness, which can briefly slow red-cell production", source: BSH_ANAEMIA },
      { cause: "An early shortfall of iron, B12 or folate, before cell size has changed", source: BSH_ANAEMIA },
      { cause: "Long-running inflammation from an everyday condition such as arthritis", source: BSH_ANAEMIA },
    ],
    faqs: [
      { q: WORRIED, a: "This is a commonly seen combination and it often has ordinary, temporary causes such as a recent illness [British Society for Haematology]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "What does the reticulocyte count tell my doctor?", a: "It shows how many new red cells are being released into the blood, which tells your doctor whether production is keeping pace [British Society for Haematology]." },
      { q: "Will I need a bone marrow test?", a: "Usually not. Blood tests such as iron studies, B12, folate and kidney and thyroid function come first, and most causes are found that way [British Society for Haematology]." },
      { q: "What happens next?", a: "Your doctor may check iron studies, B12, folate, kidney and thyroid function and a blood film, to understand what is behind the pattern [British Society for Haematology]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 9 — High Eosinophils (+ IgE as next test)
  {
    slug: "high-eosinophils-high-absolute-eosinophil-count",
    patternName: "an allergy-or-parasite context pattern",
    params: [
      { label: "Eosinophils", direction: "high", paramSlug: "eosinophils" },
      { label: "Absolute Eosinophil Count", direction: "high", paramSlug: "absolute-eosinophil-count" },
    ],
    primaryKeyword: "high eosinophil count",
    whyTogether: "a doctor reads the eosinophil percentage alongside the absolute eosinophil count because the absolute count confirms a true rise, and a total IgE test is then often used to see whether an allergic process is involved",
    source: BSH_EOS,
    nextTests: "total IgE, a stool test for parasites where relevant, and a review of allergies, asthma, skin conditions and travel",
    nextTestsSource: BSH_EOS,
    cannotDetermine: "This combination describes a rise in eosinophils, not its cause. It cannot on its own tell you whether an allergy or a parasite is responsible — your history, IgE and a stool test tell those apart.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "eosinophilia",
    comfortNote: "Seeing eosinophils flagged can feel puzzling. A raised eosinophil count is commonly seen, and most often it reflects everyday allergies or, in many regions, a treatable parasite.",
    commonCauses: [
      { cause: "Allergies such as hay fever, asthma or eczema", source: BSH_EOS },
      { cause: "Intestinal worms, which are common in many regions including India", source: BSH_EOS },
      { cause: "A reaction to a recently started medicine", source: BSH_EOS },
    ],
    faqs: [
      { q: WORRIED, a: "A raised eosinophil count is commonly seen and usually has ordinary causes such as allergies or a parasite [British Society for Haematology]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Why might my doctor check IgE?", a: "IgE is the antibody linked to allergic reactions, so a raised IgE alongside high eosinophils helps your doctor weigh up an allergic cause [British Society for Haematology]." },
      { q: "Could this be worms?", a: "It can be, especially after travel or in regions where intestinal worms are common. A stool test and your history help your doctor decide [British Society for Haematology]." },
      { q: "What happens next?", a: "Your doctor may check total IgE and a stool test and review allergies, skin, breathing and medicines, to understand what is behind the pattern [British Society for Haematology]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 10 — High Homocysteine + Low B12 + Low Folate
  {
    slug: "high-homocysteine-low-b12-low-folate",
    patternName: "a B-vitamin and homocysteine pattern",
    params: [
      { label: "Homocysteine", direction: "high", paramSlug: "homocysteine" },
      { label: "Vitamin B12", direction: "low", paramSlug: "vitamin-b12" },
      { label: "Folate", direction: "low", paramSlug: "folate" },
    ],
    primaryKeyword: "high homocysteine low B12 low folate",
    whyTogether: "a doctor reads homocysteine alongside B12 and folate because the body needs both vitamins to clear homocysteine, and in population studies raised homocysteine is associated with higher cardiovascular risk",
    source: BSH_B12,
    nextTests: "repeat B12 and folate, a full blood count with MCV, and sometimes methylmalonic acid, with a review of diet and absorption",
    nextTestsSource: BSH_B12,
    cannotDetermine: "This combination describes a vitamin-linked rise in homocysteine, not a personal risk figure. Population associations cannot tell you what will happen to you, and the combination cannot on its own tell you why B12 and folate are low.",
    relatedPanelSlug: "vitamins",
    relatedConditionSlug: "vitamin-b12-deficiency",
    comfortNote: "Seeing three linked values flagged can feel worrying, especially when you read about heart risk. The link runs through two vitamins, and low B12 and folate are commonly seen, frequently with dietary reasons.",
    commonCauses: [
      { cause: "A vegetarian or vegan diet with little B12 from dairy, eggs or fortified foods", source: BSH_B12 },
      { cause: "Lower intake of green leafy vegetables and pulses, the main folate sources", source: ICMR_NIN },
      { cause: "Regular alcohol intake, which lowers folate", source: BSH_B12 },
    ],
    foodHubSlug: "folate-rich-foods",
    faqs: [
      { q: WORRIED, a: "This is a commonly seen combination and it usually starts with ordinary low B12 or folate intake [British Society for Haematology]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Does high homocysteine mean I will have heart trouble?", a: "No. The link comes from population studies and describes groups, not individuals. Your doctor weighs homocysteine with your other heart-health factors [British Society for Haematology]." },
      { q: "Could my diet be involved?", a: "It can be. Low B12 is common on vegetarian diets and folate comes mainly from leafy greens and pulses [British Society for Haematology]. The food guide shows good sources." },
      { q: "What happens next?", a: "Your doctor may repeat B12 and folate and check a blood count, to understand what is behind the pattern and whether absorption needs a look [British Society for Haematology]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 11 — High LDH + High Uric Acid + High Phosphate
  {
    slug: "high-ldh-high-uric-acid-high-phosphorus",
    patternName: "a cell turnover pattern",
    params: [
      { label: "LDH", direction: "high", paramSlug: "ldh" },
      { label: "Uric Acid", direction: "high", paramSlug: "uric-acid" },
      { label: "Phosphorus", direction: "high", paramSlug: "phosphorus" },
    ],
    primaryKeyword: "high LDH high uric acid high phosphorus",
    whyTogether: "a doctor reads these three together because all three are released when cells break down, so a rise in all of them at once points the doctor to look at cell turnover and at how the sample was handled",
    source: STATPEARLS_LDH,
    nextTests: "a repeat sample handled promptly, potassium, calcium and kidney function, and a full blood count",
    nextTestsSource: STATPEARLS_LDH,
    cannotDetermine: "This combination describes cell turnover, not its cause. It cannot on its own tell you whether the rise happened in your body or in the tube, or why — a promptly handled repeat and the clinical picture answer that.",
    relatedPanelSlug: "kidney",
    comfortNote: "Seeing three values flagged together can feel alarming. This trio very often comes from the blood sample itself — red cells breaking in the tube — or from hard exercise, so a repeat is a common first step.",
    commonCauses: [
      { cause: "Red cells breaking open in the tube during the draw, transport or a delay in processing", source: CLSI_HIL },
      { cause: "Strenuous exercise or heavy muscle work in the days before the test", source: STATPEARLS_LDH },
      { cause: "Dehydration or a diet high in red meat, seafood or alcohol, which raises uric acid", source: STATPEARLS_LDH },
    ],
    faqs: [
      { q: WORRIED, a: "This trio is commonly seen when a sample has been handled slowly or after hard exercise, and those are ordinary causes [CLSI]. It is a starting point, not a diagnosis — a repeat usually comes first." },
      { q: "Could this be a problem with the sample?", a: "It can be. When red cells break in the tube they release LDH and phosphate, which can raise the readings without any change in your body [CLSI]." },
      { q: "Can exercise affect these results?", a: "Yes. Hard exercise releases LDH from muscle and can nudge uric acid up, especially if you were short of fluids [StatPearls]." },
      { q: "What happens next?", a: "Your doctor may repeat the tests with prompt handling and check potassium, calcium, kidney function and a blood count, to understand what is behind the pattern [StatPearls]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 12 — Low Albumin + High CRP + Low Total Protein
  {
    slug: "low-albumin-high-crp-low-total-protein",
    patternName: "an inflammation-protein pattern",
    params: [
      { label: "Albumin", direction: "low", paramSlug: "albumin" },
      { label: "CRP", direction: "high", paramSlug: "crp" },
      { label: "Total Protein", direction: "low", paramSlug: "total-protein" },
    ],
    primaryKeyword: "low albumin high CRP low total protein",
    whyTogether: "a doctor reads albumin alongside CRP and total protein because inflammation signals the liver to make less albumin, so a low albumin with a raised CRP is read differently from a low albumin on its own",
    source: STATPEARLS_ALB,
    nextTests: "a repeat once any illness has settled, liver and kidney function, urine protein, and a review of recent illness, appetite and weight",
    nextTestsSource: STATPEARLS_ALB,
    cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you whether food intake is involved, because inflammation lowers albumin by itself — the clinical picture and a repeat after recovery answer that.",
    relatedPanelSlug: "liver",
    comfortNote: "Seeing protein values low and an inflammation marker high can feel worrying. This pairing very commonly follows a recent illness or infection, and it often settles as you recover.",
    commonCauses: [
      { cause: "A recent illness, infection or surgery, during which the liver makes less albumin", source: STATPEARLS_ALB },
      { cause: "Eating less than usual for a while because of illness or low appetite", source: STATPEARLS_ALB },
      { cause: "A sample taken lying down or after a large amount of intravenous fluid", source: STATPEARLS_ALB },
    ],
    foodHubSlug: "protein-rich-foods",
    faqs: [
      { q: WORRIED, a: "This pairing is commonly seen during or after an ordinary illness, and it often settles with recovery [StatPearls]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Does low albumin mean I am not eating enough protein?", a: "Not necessarily. Inflammation lowers albumin on its own, so with a raised CRP your doctor reads it as an inflammation effect first [StatPearls]." },
      { q: "Why is CRP read alongside albumin?", a: "CRP rises as albumin falls during inflammation, so seeing both helps your doctor understand why albumin is low [WHO]." },
      { q: "What happens next?", a: "Your doctor may repeat the tests after recovery and check liver, kidney and urine protein, to understand what is behind the pattern [StatPearls]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 13 — High GGT + Normal ALT/AST
  {
    slug: "high-ggt-normal-alt-ast",
    patternName: "an isolated GGT pattern",
    params: [
      { label: "GGT", direction: "high", paramSlug: "ggt" },
      { label: "ALT", direction: "normal", paramSlug: "alt-sgpt" },
      { label: "AST", direction: "normal", paramSlug: "ast-sgot" },
    ],
    primaryKeyword: "high GGT normal ALT and AST",
    whyTogether: "a doctor reads GGT alongside ALT and AST because ALT and AST reflect liver-cell stress, while GGT also responds to alcohol, medicines and bile-flow irritation, so a GGT rise on its own is read differently",
    source: AASLD,
    nextTests: "a repeat GGT after a period without alcohol, ALP and bilirubin, and a review of medicines, weight and alcohol intake",
    nextTestsSource: AASLD,
    cannotDetermine: "This combination describes an isolated GGT rise, not its cause. It cannot on its own tell you why GGT is raised — alcohol, medicines, weight and bile flow can each lift it without liver-cell damage.",
    relatedPanelSlug: "liver",
    comfortNote: "Seeing a liver enzyme flagged can feel worrying. When GGT is up but ALT and AST are normal, the reason is very often everyday, such as alcohol or a medicine.",
    commonCauses: [
      { cause: "Regular alcohol intake, even at moderate levels", source: AASLD },
      { cause: "Some commonly used medicines, including certain anti-seizure medicines", source: AASLD },
      { cause: "Carrying extra weight, which can lift GGT", source: AASLD },
    ],
    lifestyleNote: "Cutting down on alcohol often lowers GGT within weeks, which is why doctors sometimes repeat it after a break [AASLD].",
    lifestyleSource: AASLD,
    faqs: [
      { q: WORRIED, a: "An isolated GGT rise is commonly seen and usually has ordinary causes such as alcohol, weight or a medicine [AASLD]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Why are my ALT and AST normal if GGT is high?", a: "GGT responds to things like alcohol and medicines that do not necessarily stress liver cells, so it can rise alone [AASLD]." },
      { q: "Could alcohol be the reason?", a: "It can be, even at moderate intake. GGT often falls within weeks of cutting down, which is why a repeat is useful [AASLD]." },
      { q: "What happens next?", a: "Your doctor may repeat GGT and check ALP and bilirubin, and review medicines, weight and alcohol, to understand what is behind the pattern [AASLD]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 14 — High Triglycerides + Normal LDL + Low HDL
  {
    slug: "high-triglycerides-normal-ldl-low-hdl",
    patternName: "an isolated triglyceride pattern",
    params: [
      { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
      { label: "LDL Cholesterol", direction: "normal", paramSlug: "ldl-cholesterol" },
      { label: "HDL Cholesterol", direction: "low", paramSlug: "hdl-cholesterol" },
    ],
    primaryKeyword: "high triglycerides normal LDL low HDL",
    whyTogether: "a doctor reads triglycerides with LDL and HDL because a normal LDL does not tell the whole story — high triglycerides with low HDL describe a different lipid picture that is read through the triglyceride-to-HDL balance",
    source: EAS_TG,
    nextTests: "a repeat fasting lipid profile, non-HDL cholesterol or ApoB, fasting glucose or HbA1c, and a review of alcohol and diet",
    nextTestsSource: NCEP,
    cannotDetermine: "This combination describes the shape of the lipid result, not a personal risk figure. It cannot on its own tell you your heart risk, which your doctor estimates from all your risk factors together.",
    relatedPanelSlug: "lipid",
    relatedConditionSlug: "dyslipidaemia",
    comfortNote: "Seeing lipid values flagged can feel worrying even when your LDL is normal. High triglycerides with low HDL is a commonly seen picture, and it often responds well to everyday changes.",
    commonCauses: [
      { cause: "A diet high in refined carbohydrates, sweets or sugary drinks", source: EAS_TG },
      { cause: "Regular alcohol intake", source: EAS_TG },
      { cause: "Lower physical activity and extra weight around the middle", source: NCEP },
    ],
    foodHubSlug: "omega-3-rich-foods",
    lifestyleNote: "Regular aerobic activity and cutting back on refined carbohydrates and alcohol lower triglycerides and can raise HDL [European Atherosclerosis Society].",
    lifestyleSource: EAS_TG,
    faqs: [
      { q: WORRIED, a: "This is a commonly seen lipid picture and it usually relates to ordinary factors such as diet, alcohol and activity [European Atherosclerosis Society]. It is a starting point, not a diagnosis — your doctor reads your overall risk." },
      { q: "Why does my doctor care if my LDL is normal?", a: "LDL is only part of the picture. Triglycerides and HDL describe other cholesterol-carrying particles that your doctor also takes into account [European Atherosclerosis Society]." },
      { q: "Could my diet be involved?", a: "It can be. Refined carbohydrates, sugary drinks and alcohol are among the most common reasons for high triglycerides [European Atherosclerosis Society]. Your doctor can advise on changes that fit you." },
      { q: "What happens next?", a: "Your doctor may repeat a fasting lipid profile and check glucose or HbA1c, to understand what is behind the pattern [NCEP ATP III]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 15 — High TSH + High Prolactin
  {
    slug: "high-tsh-high-prolactin",
    patternName: "a thyroid-prolactin link pattern",
    params: [
      { label: "TSH", direction: "high", paramSlug: "tsh" },
      { label: "Prolactin", direction: "high", paramSlug: "prolactin" },
    ],
    primaryKeyword: "high TSH high prolactin",
    whyTogether: "a doctor reads TSH alongside prolactin because the brain signal that stimulates the thyroid can also stimulate prolactin, so an underactive thyroid picture is checked before prolactin is looked at on its own",
    source: ATA_HYPO,
    nextTests: "Free T4 and a repeat TSH, a repeat prolactin taken calmly in the morning, and a review of medicines",
    nextTestsSource: ENDO_PRL,
    cannotDetermine: "This combination describes a link between two hormones, not its cause. It cannot on its own tell you whether the prolactin rise comes from the thyroid, stress or a medicine — Free T4 and repeat tests help answer that.",
    relatedPanelSlug: "thyroid",
    relatedConditionSlug: "hypothyroidism",
    comfortNote: "Seeing two hormones flagged together can feel confusing. These two are linked by one brain signal, and prolactin often settles once the thyroid picture is sorted out.",
    commonCauses: [
      { cause: "A thyroid that is working a little slowly, which can raise both values", source: ATA_HYPO },
      { cause: "Stress or a difficult blood draw, which raises prolactin", source: ENDO_PRL },
      { cause: "Some commonly used medicines that affect either hormone", source: ENDO_PRL },
    ],
    faqs: [
      { q: WORRIED, a: "This pairing is commonly seen and usually has ordinary explanations linked to the thyroid, stress or a medicine [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "How can the thyroid raise prolactin?", a: "The brain signal that tells the thyroid to work harder can also stimulate prolactin, so the two can rise together [American Thyroid Association]." },
      { q: "Why check the thyroid before prolactin?", a: "If the thyroid picture explains both values, prolactin often settles once that is addressed, so doctors usually look at thyroid tests first [Endocrine Society]." },
      { q: "What happens next?", a: "Your doctor may check Free T4, repeat TSH and prolactin, and review medicines, to understand what is behind the pattern [ATA]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 16 — Low Testosterone + High LH
  {
    slug: "low-testosterone-high-lh",
    patternName: "a testosterone-LH context pattern",
    params: [
      { label: "Total Testosterone", direction: "low", paramSlug: "total-testosterone" },
      { label: "LH", direction: "high", paramSlug: "lh" },
    ],
    primaryKeyword: "low testosterone high LH",
    whyTogether: "a doctor reads testosterone alongside LH because LH is the brain's signal to make testosterone, so reading them together shows whether the signal or the response is where the change sits",
    source: ENDO_T,
    nextTests: "a repeat early-morning testosterone, FSH, SHBG or free testosterone, and prolactin",
    nextTestsSource: ENDO_T,
    cannotDetermine: "This combination describes where the signal-and-response balance sits, not its cause. It cannot on its own confirm a lasting change, because testosterone varies through the day and with illness — early-morning repeats are needed.",
    relatedPanelSlug: "hormones",
    relatedConditionSlug: "low-testosterone",
    comfortNote: "Seeing testosterone flagged can feel personal and worrying. A single low reading is common — testosterone varies through the day and dips with illness or poor sleep — so doctors confirm it with repeats.",
    commonCauses: [
      { cause: "A test taken later in the day, when testosterone is naturally lower", source: ENDO_T },
      { cause: "A recent illness, poor sleep or heavy training", source: ENDO_T },
      { cause: "Natural changes with age", source: ENDO_T },
    ],
    faqs: [
      { q: WORRIED, a: "A single low testosterone is commonly seen and often reflects ordinary timing, sleep or recent illness [Endocrine Society]. It is a starting point, not a diagnosis — your doctor confirms with repeat tests." },
      { q: "Why does a high LH matter?", a: "LH is the signal to make testosterone. A high LH with low testosterone tells your doctor the signal is present and helps them decide which tests to do next [Endocrine Society]." },
      { q: "Why an early-morning test?", a: "Testosterone is highest in the morning, so guidelines recommend confirming a low result with morning samples on two separate days [Endocrine Society]." },
      { q: "What happens next?", a: "Your doctor may repeat an early-morning testosterone and check FSH, SHBG and prolactin, to understand what is behind the pattern [Endocrine Society]." },
    ],
    lastReviewed: REVIEWED,
  },

  // 17 — Autoimmune marker cluster: ANA + ESR (anti-dsDNA / complement = next tests)
  {
    slug: "high-ana-high-esr",
    patternName: "an autoimmune marker context pattern",
    params: [
      { label: "ANA", direction: "high", paramSlug: "ana" },
      { label: "ESR", direction: "high", paramSlug: "esr" },
    ],
    primaryKeyword: "high ANA high ESR",
    whyTogether: "a doctor reads ANA alongside ESR because ANA is an antibody screen and ESR a general inflammation marker, and when both are raised the doctor may add anti-dsDNA and complement C3 and C4 to the picture",
    source: ACR_ANA,
    nextTests: "anti-dsDNA and other specific antibodies, complement C3 and C4, a full blood count, kidney function and urine tests, guided by symptoms",
    nextTestsSource: ACR_ANA,
    cannotDetermine: "This combination describes laboratory markers, not a condition. It cannot on its own tell you whether any autoimmune condition is present — that needs clinical assessment, specific antibody tests and agreed clinical criteria, and many people with this pairing never develop one.",
    relatedPanelSlug: "inflammation",
    comfortNote: "Seeing antibody and inflammation markers flagged can feel frightening. A positive ANA is commonly found in healthy people, and ESR rises with many everyday things, so this pairing on its own is only a starting point.",
    commonCauses: [
      { cause: "A positive ANA at a low titre, which is found in many healthy people, especially women and older adults", source: ACR_ANA },
      { cause: "A recent cold, infection or injury, which raises ESR for a while", source: ACR_ANA },
      { cause: "Age, pregnancy or a lower haemoglobin, which each raise ESR", source: WHO_CRP },
    ],
    faqs: [
      { q: WORRIED, a: "This pairing is commonly seen and a positive ANA is usually found in healthy people too [American College of Rheumatology]. It is a starting point, not a diagnosis — your doctor decides whether more tests are useful." },
      { q: "Does a positive ANA mean I have an autoimmune condition?", a: "No. ANA is a screening test and is positive in many healthy people. Only a clinical assessment with specific tests can say more [American College of Rheumatology]." },
      { q: "What are anti-dsDNA and complement tests?", a: "They are more specific tests a doctor may add when ANA is positive and symptoms fit, to understand the picture better [American College of Rheumatology]." },
      { q: "What happens next?", a: "Your doctor may review symptoms and add specific antibody tests, complement C3 and C4, kidney and urine tests where relevant [American College of Rheumatology]." },
    ],
    lastReviewed: REVIEWED,
  },
];
