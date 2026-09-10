/**
 * content/patterns/data.ts — Session 2 Task 2 + Session 3 Tasks 1/3. The 20
 * pattern pages, now patient-first.
 *
 * DETERMINISTIC and cited. H1, title, meta and the answer block are assembled
 * from the structured fields below so the format is uniform and the SEO limits
 * (title ≤60, meta 120–155, keyword in H1+meta) always hold. No figure is
 * invented; nothing states a diagnosis (T2). The factual anchors (what is read
 * together, the next tests, what cannot be concluded) mirror the cited
 * COMBINATION_RULES from lib/questions/combinations.ts.
 *
 * Session 3 adds the emotional layer — a comfortNote, benign commonCauses listed
 * first, an optional food hub and an optional evidence-backed lifestyle note —
 * every new string on the factual side of the T2 line.
 */
import type { PatternPage } from "@/content/patterns/types";
import { filterPublished } from "@/lib/publish";

const LAST_REVIEWED = "2026-09-10";

const BSH = { body: "BSH", detail: "British Society for Haematology guidelines", year: "2021" };
const BSH_B12 = {
  body: "BSH",
  detail: "British Society for Haematology, diagnosis and treatment of cobalamin and folate disorders",
  year: "2014",
};
const WHO = {
  body: "WHO",
  detail: "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
  year: "2011",
};
const ICMR_NIN = {
  body: "ICMR-NIN",
  detail: "Indian Council of Medical Research – National Institute of Nutrition, Nutrient Requirements for Indians",
  year: "2020",
};
const ATA_HYPO = {
  body: "ATA",
  detail: "American Thyroid Association, Guidelines for the treatment of hypothyroidism",
  year: "2014",
};
const ATA_HYPER = {
  body: "ATA",
  detail: "American Thyroid Association, Guidelines for diagnosis and management of hyperthyroidism",
  year: "2016",
};
const AACE_ATA = {
  body: "AACE/ATA",
  detail: "AACE/ATA, Clinical Practice Guidelines for Hypothyroidism in Adults",
  year: "2012",
};
const ADA = { body: "ADA", detail: "American Diabetes Association, Standards of Care in Diabetes", year: "2024" };
const RSSDI = {
  body: "RSSDI",
  detail: "Research Society for the Study of Diabetes in India, Clinical Practice Recommendations",
  year: "2022",
};
const AASLD = {
  body: "AASLD",
  detail: "American Association for the Study of Liver Diseases, evaluation of abnormal liver tests",
  year: "2023",
};
const KDIGO = {
  body: "KDIGO",
  detail: "KDIGO, Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease",
  year: "2024",
};
const NCEP = {
  body: "NCEP ATP III",
  detail: "National Cholesterol Education Program, Adult Treatment Panel III",
  year: "2002",
};

export const PATTERN_PAGES: PatternPage[] = [
  // ---- CBC ----------------------------------------------------------------
  {
    slug: "low-hemoglobin-low-mcv",
    patternName: "a microcytic pattern",
    params: [
      { label: "Hemoglobin", direction: "low", paramSlug: "hemoglobin" },
      { label: "MCV", direction: "low", paramSlug: "mcv" },
    ],
    primaryKeyword: "low hemoglobin low MCV",
    whyTogether: "a doctor reads the blood count together with the red-cell size to see the shape of the result",
    source: BSH,
    nextTests: "iron studies and a review of diet and any blood loss",
    nextTestsSource: BSH,
    cannotDetermine:
      "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the cells are small, which depends on iron status, diet, blood loss and your history.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing two blood count values flagged can feel worrying. This is one of the most commonly seen patterns in Indian blood reports, and it frequently has straightforward, addressable causes.",
    commonCauses: [
      { cause: "Iron from food not being absorbed as well as usual", source: BSH },
      { cause: "Increased iron needs during pregnancy or growth", source: WHO },
      { cause: "Lower iron intake from an everyday diet", source: ICMR_NIN },
    ],
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "What does low haemoglobin with low MCV mean?", a: "It describes red cells that are fewer and smaller than usual. Doctors call this a microcytic pattern and read the two values together rather than alone. It is a starting point for further tests, not a conclusion." },
      { q: "Which tests does a doctor usually do next?", a: "Iron studies (such as ferritin and serum iron) are commonly checked, along with a review of diet and any source of blood loss, to understand what is behind the pattern." },
      { q: "Does this pattern confirm iron deficiency?", a: "No. A small-cell pattern is often associated with low iron, but it does not confirm the cause on its own — your doctor interprets it with the iron studies and your history." },
      { q: "Should I be worried about this result?", a: "A single pattern is information, not a diagnosis. Share the full report with your doctor, who will decide whether anything more is needed based on your symptoms and history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "low-hemoglobin-high-mcv",
    patternName: "a macrocytic pattern",
    params: [
      { label: "Hemoglobin", direction: "low", paramSlug: "hemoglobin" },
      { label: "MCV", direction: "high", paramSlug: "mcv" },
    ],
    primaryKeyword: "low hemoglobin high MCV",
    whyTogether: "larger red cells with a low count point a doctor to a particular set of tests",
    source: BSH_B12,
    nextTests: "vitamin B12 and folate",
    nextTestsSource: BSH_B12,
    cannotDetermine:
      "Larger red cells with a low count describe the result, not the cause. This pattern cannot tell you on its own whether B12, folate or something else is behind it — that needs further tests.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing two blood count values flagged can feel unsettling. This is a common pattern in blood reports, and it usually points a doctor toward a small set of straightforward checks.",
    commonCauses: [
      { cause: "Vitamin B12 or folate that is lower than the body needs", source: BSH_B12 },
      { cause: "Lower dietary vitamin B12, which is common on a mostly plant-based diet", source: ICMR_NIN },
      { cause: "A recent change in diet or in how nutrients are absorbed", source: WHO },
    ],
    foodHubSlug: "vitamin-b12-rich-foods",
    faqs: [
      { q: "What does low haemoglobin with high MCV mean?", a: "It describes red cells that are fewer but larger than usual — doctors call this a macrocytic pattern. The two values are read together as the shape of the result, not a diagnosis." },
      { q: "Which tests does a doctor usually do next?", a: "Vitamin B12 and folate are commonly checked, because larger red cells are often reviewed alongside these vitamins." },
      { q: "Does a high MCV mean I have a vitamin deficiency?", a: "Not on its own. A larger red-cell size is one signal a doctor reads together with B12, folate and your history before drawing any conclusion." },
      { q: "What should I do with this result?", a: "Bring the full report to your doctor. They will decide whether the next tests are needed based on the whole picture, not this pattern alone." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "low-hemoglobin-high-rdw",
    patternName: "an anisocytosis pattern",
    params: [
      { label: "Hemoglobin", direction: "low", paramSlug: "hemoglobin" },
      { label: "RDW", direction: "high", paramSlug: "rdw" },
    ],
    primaryKeyword: "low hemoglobin high RDW",
    whyTogether: "uneven red-cell size with a low count guides which tests a doctor considers next",
    source: BSH,
    nextTests: "iron studies, vitamin B12 and folate",
    nextTestsSource: BSH_B12,
    cannotDetermine:
      "Uneven red-cell size with a low count describes the result, not the reason. It cannot on its own tell you which deficiency or process is behind it.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing flagged blood count values can feel worrying. Uneven red-cell size with a low count is a common finding, and it usually has ordinary, checkable causes.",
    commonCauses: [
      { cause: "Iron, vitamin B12 or folate that is lower than the body needs", source: BSH_B12 },
      { cause: "The body recovering from a recent illness over some weeks", source: WHO },
      { cause: "Lower iron intake from an everyday diet", source: ICMR_NIN },
    ],
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "What does a high RDW with low haemoglobin mean?", a: "RDW describes how much the red cells vary in size. A high RDW with a low count means the cells are uneven — doctors read this together as one picture, not a diagnosis." },
      { q: "Which tests come next?", a: "Iron studies, vitamin B12 and folate are commonly reviewed, because uneven cell size can accompany more than one cause." },
      { q: "Is a high RDW serious?", a: "On its own it is simply a measurement of variation in cell size. Your doctor interprets it with the rest of the blood count and your history." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who will decide whether further tests are useful." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "low-hemoglobin-normal-mcv",
    patternName: "a normocytic pattern",
    params: [
      { label: "Hemoglobin", direction: "low", paramSlug: "hemoglobin" },
      { label: "MCV", direction: "normal", paramSlug: "mcv" },
    ],
    primaryKeyword: "low hemoglobin normal MCV",
    whyTogether: "a doctor reads the blood count together with the red-cell size even when the size is normal",
    source: WHO,
    nextTests: "iron studies, vitamin B12 and folate",
    nextTestsSource: BSH_B12,
    cannotDetermine:
      "A low count with a normal cell size describes the shape of the result, not its cause. It cannot on its own explain why, which depends on further tests and your history.",
    relatedPanelSlug: "cbc",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing a low blood count value can feel concerning. A low count with a normal cell size is a common pattern, and it often reflects something temporary that the body recovers from.",
    commonCauses: [
      { cause: "A recent or ongoing illness the body recovers from over weeks", source: WHO },
      { cause: "Lower iron or vitamin intake from an everyday diet", source: ICMR_NIN },
      { cause: "A temporary dip that a repeat test can clarify", source: WHO },
    ],
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "What does low haemoglobin with a normal MCV mean?", a: "It describes a low count where the red cells are of usual size — doctors call this a normocytic pattern. It is the starting point for further tests, not a conclusion." },
      { q: "Which tests does a doctor consider next?", a: "Iron studies, vitamin B12 and folate are commonly checked to understand the cause, because a normal cell size does not narrow it down by itself." },
      { q: "Does a normal MCV mean nothing is wrong?", a: "A normal cell size is reassuring about one feature, but the low count is still read by your doctor together with your symptoms and other tests." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who decides whether anything further is needed." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-wbc-high-neutrophils",
    patternName: "a neutrophilia pattern",
    params: [
      { label: "WBC", direction: "high", paramSlug: "wbc" },
      { label: "Neutrophils", direction: "high", paramSlug: "neutrophils" },
    ],
    primaryKeyword: "high WBC high neutrophils",
    whyTogether: "a doctor reads the total white-cell count together with the neutrophil share",
    source: BSH,
    nextTests: "a repeat count and inflammation markers",
    nextTestsSource: BSH,
    cannotDetermine:
      "A raised neutrophil count can follow ordinary things such as a recent infection, stress or exercise. This pattern cannot on its own tell you the cause.",
    relatedPanelSlug: "cbc",
    comfortNote:
      "Seeing white-cell values flagged can feel alarming. A raised count with more neutrophils is one of the most common findings, and it very often reflects an everyday response the body makes.",
    commonCauses: [
      { cause: "A recent infection the body is responding to", source: BSH },
      { cause: "Physical stress or recent exercise", source: BSH },
      { cause: "The body recovering from a recent illness", source: WHO },
    ],
    faqs: [
      { q: "What does a high WBC with high neutrophils mean?", a: "It describes more white cells overall, with neutrophils making up a larger share — doctors call this neutrophilia. The two values are read together as one picture." },
      { q: "What can raise neutrophils?", a: "Many everyday things can, including a recent infection, physical stress and exercise. That is why a doctor reads the result in context rather than alone." },
      { q: "Which tests come next?", a: "A repeat count and inflammation markers are commonly reviewed to see whether the change persists and to understand the picture." },
      { q: "Is this result dangerous?", a: "On its own it is a measurement. Your doctor interprets it with your symptoms and history before deciding anything." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Thyroid ------------------------------------------------------------
  {
    slug: "high-tsh-normal-ft4",
    patternName: "a subclinical hypothyroid pattern",
    params: [
      { label: "TSH", direction: "high", paramSlug: "tsh" },
      { label: "Free T4 (FT4)", direction: "normal", paramSlug: "free-t4-ft4" },
    ],
    primaryKeyword: "high TSH normal FT4",
    whyTogether: "a doctor reads the thyroid signal (TSH) together with the thyroid hormone (FT4)",
    source: ATA_HYPO,
    nextTests: "thyroid antibodies and a repeat TSH",
    nextTestsSource: ATA_HYPO,
    cannotDetermine:
      "This thyroid pattern describes where the numbers sit, not whether any treatment is needed — that is decided with repeat testing, antibodies and how you feel.",
    relatedPanelSlug: "thyroid",
    relatedConditionSlug: "thyroid-disorders",
    comfortNote:
      "A TSH above your lab's range with a normal T4 is a common finding. Many people with this pattern feel completely well, and it is frequently discovered incidentally during routine testing.",
    commonCauses: [
      { cause: "The thyroid working slightly harder than usual without a significant drop in hormone output", source: ATA_HYPO },
      { cause: "A normal variation that resolves on its own", source: AACE_ATA },
      { cause: "An early-stage change that doctors often monitor before any action", source: ATA_HYPO },
    ],
    faqs: [
      { q: "What does a high TSH with normal free T4 mean?", a: "It describes a raised signal hormone while the thyroid hormone itself is still in range — doctors call this a subclinical pattern. It is read together, not as a diagnosis." },
      { q: "Which tests come next?", a: "Thyroid antibodies and a repeat TSH are commonly reviewed, because a single reading is rarely enough to act on." },
      { q: "Does this mean I need thyroid medication?", a: "Not by itself. Whether anything is needed depends on repeat testing, antibodies and your symptoms — a decision for your doctor." },
      { q: "Should this be rechecked?", a: "A repeat test after some weeks is common, because TSH can vary. Your doctor will advise on timing." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-tsh-low-ft4",
    patternName: "an overt hypothyroid pattern",
    params: [
      { label: "TSH", direction: "high", paramSlug: "tsh" },
      { label: "Free T4 (FT4)", direction: "low", paramSlug: "free-t4-ft4" },
    ],
    primaryKeyword: "high TSH low FT4",
    whyTogether: "a doctor reads the signal (TSH) and the hormone (FT4) as one picture",
    source: ATA_HYPO,
    nextTests: "thyroid antibodies and a repeat thyroid panel",
    nextTestsSource: ATA_HYPO,
    cannotDetermine:
      "This pattern describes where the thyroid numbers sit, not the cause or the plan — antibodies, a repeat test and your symptoms all feed into that.",
    relatedPanelSlug: "thyroid",
    relatedConditionSlug: "thyroid-disorders",
    comfortNote:
      "Seeing thyroid values flagged can feel worrying. This is a recognised pattern doctors see regularly, and it usually develops slowly, which gives time to understand it properly.",
    commonCauses: [
      { cause: "The thyroid producing less hormone than usual", source: ATA_HYPO },
      { cause: "An autoimmune tendency that doctors commonly check for", source: AACE_ATA },
      { cause: "A change that often develops gradually over time", source: ATA_HYPO },
    ],
    faqs: [
      { q: "What does a high TSH with low free T4 mean?", a: "It describes a raised signal hormone alongside a low thyroid hormone — doctors read the two together as one picture. It names the shape of the result, not a diagnosis." },
      { q: "Which tests come next?", a: "Thyroid antibodies and a repeat thyroid panel are commonly reviewed to understand the cause and confirm the pattern." },
      { q: "Why are TSH and FT4 read together?", a: "TSH is the signal the brain sends; FT4 is the hormone the thyroid makes. Reading both shows how they relate, which no single value can." },
      { q: "What should I do with this result?", a: "Bring the full report to your doctor, who interprets it with your symptoms and decides on next steps." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "low-tsh-high-ft4",
    patternName: "a hyperthyroid pattern",
    params: [
      { label: "TSH", direction: "low", paramSlug: "tsh" },
      { label: "Free T4 (FT4)", direction: "high", paramSlug: "free-t4-ft4" },
    ],
    primaryKeyword: "low TSH high FT4",
    whyTogether: "a low signal with a high hormone is read by a doctor as one picture",
    source: ATA_HYPER,
    nextTests: "thyroid antibodies and, where needed, a thyroid scan",
    nextTestsSource: ATA_HYPER,
    cannotDetermine:
      "This pattern shows where the thyroid numbers sit, not the cause — which tests come next depends on antibodies, symptoms and your history.",
    relatedPanelSlug: "thyroid",
    relatedConditionSlug: "thyroid-disorders",
    comfortNote:
      "Seeing thyroid values flagged can feel unsettling. This is a recognised pattern, and doctors usually confirm it with a repeat test before drawing any conclusion.",
    commonCauses: [
      { cause: "The thyroid being temporarily more active than usual", source: ATA_HYPER },
      { cause: "A change doctors confirm with repeat testing", source: ATA_HYPER },
      { cause: "A normal variation seen in some people", source: AACE_ATA },
    ],
    faqs: [
      { q: "What does a low TSH with high free T4 mean?", a: "It describes a low signal hormone alongside a high thyroid hormone — doctors call this a hyperthyroid pattern and read the two together." },
      { q: "Which tests come next?", a: "Thyroid antibodies and, where needed, a thyroid scan are commonly considered to understand the cause." },
      { q: "Is this pattern the same as a diagnosis?", a: "No. It describes the shape of the result. Your doctor confirms the cause with further tests and your symptoms." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who decides what follow-up is useful." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-tsh-high-anti-tpo",
    patternName: "an autoimmune thyroid pattern",
    params: [
      { label: "TSH", direction: "high", paramSlug: "tsh" },
      { label: "Anti-TPO Antibody", direction: "high", paramSlug: "anti-tpo-antibody" },
    ],
    primaryKeyword: "high TSH high anti-TPO",
    whyTogether: "a doctor reads the thyroid signal alongside the thyroid antibody result",
    source: AACE_ATA,
    nextTests: "a repeat TSH and free T4",
    nextTestsSource: AACE_ATA,
    cannotDetermine:
      "Raised thyroid antibodies with a high signal describe the pattern, not what you will experience — monitoring and your symptoms guide what happens next.",
    relatedPanelSlug: "thyroid",
    relatedConditionSlug: "thyroid-disorders",
    comfortNote:
      "Seeing a raised TSH alongside thyroid antibodies can feel worrying. This is a common finding, and many people with it feel well and simply have it monitored over time.",
    commonCauses: [
      { cause: "An autoimmune tendency that is common and often stable", source: AACE_ATA },
      { cause: "A pattern doctors monitor over time rather than act on immediately", source: ATA_HYPO },
      { cause: "A finding many people have without feeling unwell", source: AACE_ATA },
    ],
    faqs: [
      { q: "What does a high TSH with high anti-TPO mean?", a: "It describes a raised signal hormone alongside raised thyroid antibodies — doctors read the two together. It names a pattern, not a diagnosis." },
      { q: "What is the anti-TPO test?", a: "It checks for antibodies the immune system can make that interact with thyroid tissue. It is one piece of the picture a doctor reviews." },
      { q: "Which tests come next?", a: "A repeat TSH and free T4 are commonly reviewed, because monitoring over time matters more than a single reading." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who interprets the antibodies with your other results and symptoms." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Diabetes / metabolic ----------------------------------------------
  {
    slug: "high-hba1c-normal-fasting-glucose",
    patternName: "a long-term sugar pattern",
    params: [
      { label: "HbA1c", direction: "high", paramSlug: "hba1c" },
      { label: "Fasting Glucose", direction: "normal", paramSlug: "fasting-glucose" },
    ],
    primaryKeyword: "high HbA1c normal fasting glucose",
    whyTogether: "one reading is a months-long average while the other is a single fasting moment",
    source: ADA,
    nextTests: "a repeat HbA1c and, where needed, a post-meal glucose",
    nextTestsSource: ADA,
    cannotDetermine:
      "A raised average with an in-range fasting value does not settle anything on its own — timing, the testing method and a repeat test all matter.",
    relatedPanelSlug: "diabetes",
    relatedConditionSlug: "diabetes",
    comfortNote:
      "Seeing a raised long-term sugar value can feel worrying. This is a common pattern, and everyday habits often play a meaningful role in it, which usually means there is something to work with.",
    commonCauses: [
      { cause: "A diet higher in refined carbohydrates and sugars", source: ADA },
      { cause: "Lower physical activity in recent months", source: RSSDI },
      { cause: "A gradual rise in average sugar that builds over time", source: ADA },
    ],
    foodHubSlug: "fibre-rich-foods",
    lifestyleNote:
      "Walking after meals is cited by the ADA as one of the most practical everyday approaches for blood sugar.",
    lifestyleSource: ADA,
    faqs: [
      { q: "What does a high HbA1c with normal fasting glucose mean?", a: "HbA1c reflects your average sugar over recent months, while fasting glucose is a single moment. A raised average with a normal fasting value is read together, not as a diagnosis." },
      { q: "Why might the two disagree?", a: "They measure different time windows. Fasting glucose can be in range on the test day while the months-long average sits higher — which is why doctors read both." },
      { q: "Which tests come next?", a: "A repeat HbA1c and, where needed, a post-meal glucose are commonly reviewed to confirm the picture." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who interprets these together with your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-hba1c-high-triglycerides-low-hdl",
    patternName: "a metabolic pattern",
    params: [
      { label: "HbA1c", direction: "high", paramSlug: "hba1c" },
      { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
      { label: "HDL Cholesterol", direction: "low", paramSlug: "hdl-cholesterol" },
    ],
    primaryKeyword: "high HbA1c high triglycerides low HDL",
    whyTogether: "a doctor often reads long-term sugar and these two lipids as one group",
    source: RSSDI,
    nextTests: "a fasting lipid profile and a review of blood pressure and waist size",
    nextTestsSource: ADA,
    cannotDetermine:
      "These sugar and lipid numbers describe a pattern, not a verdict on your overall risk, which a doctor weighs with blood pressure, weight and history.",
    relatedPanelSlug: "lipid",
    relatedConditionSlug: "heart-health",
    comfortNote:
      "Seeing three lipid and sugar-related values together can feel overwhelming. This is a pattern that doctors commonly see together, and lifestyle factors play a meaningful role in it.",
    commonCauses: [
      { cause: "A diet high in refined carbohydrates and sugars", source: ADA },
      { cause: "Low physical activity levels", source: RSSDI },
      { cause: "A family tendency toward this pattern", source: ADA },
    ],
    foodHubSlug: "omega-3-rich-foods",
    lifestyleNote:
      "Regular aerobic activity — even 30 minutes of brisk walking on most days — is cited by both the ADA and RSSDI as one of the most effective approaches for this pattern.",
    lifestyleSource: ADA,
    faqs: [
      { q: "What does high HbA1c with high triglycerides and low HDL mean?", a: "It is a combination a doctor often reads as one group: a higher long-term sugar alongside a particular lipid balance. It describes a pattern, not a diagnosis." },
      { q: "Why are these read together?", a: "Sugar handling and these lipids often move together, so the group is more informative than any single number." },
      { q: "Which tests come next?", a: "A fasting lipid profile and a review of blood pressure and waist size are commonly considered to complete the picture." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who interprets the group with your other results and history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-fasting-glucose-normal-hba1c",
    patternName: "a single-moment sugar pattern",
    params: [
      { label: "Fasting Glucose", direction: "high", paramSlug: "fasting-glucose" },
      { label: "HbA1c", direction: "normal", paramSlug: "hba1c" },
    ],
    primaryKeyword: "high fasting glucose normal HbA1c",
    whyTogether: "one is a single fasting reading and the other is a months-long average",
    source: ADA,
    nextTests: "a repeat fasting glucose and, where needed, an OGTT",
    nextTestsSource: ADA,
    cannotDetermine:
      "A single high fasting sugar with an in-range average does not settle anything on its own — fasting, timing and a repeat test all matter.",
    relatedPanelSlug: "diabetes",
    relatedConditionSlug: "diabetes",
    comfortNote:
      "Seeing a single high sugar reading can feel worrying. A raised fasting value with a normal long-term average is a common finding, and a repeat test often clarifies the picture.",
    commonCauses: [
      { cause: "A single-day reading affected by timing or stress", source: ADA },
      { cause: "Recent changes in diet or sleep", source: RSSDI },
      { cause: "Normal day-to-day variation in blood sugar", source: ADA },
    ],
    foodHubSlug: "fibre-rich-foods",
    lifestyleNote:
      "The ADA cites 150 minutes of moderate aerobic activity per week as a meaningful everyday factor for blood sugar.",
    lifestyleSource: ADA,
    faqs: [
      { q: "What does high fasting glucose with normal HbA1c mean?", a: "Fasting glucose is a single moment after not eating, while HbA1c is a months-long average. A high fasting value with a normal average is read together, not as a diagnosis." },
      { q: "Can one high fasting sugar be misleading?", a: "Yes. Timing, stress and how long you fasted can all affect a single reading, which is why a repeat is common." },
      { q: "Which tests come next?", a: "A repeat fasting glucose and, where needed, an oral glucose tolerance test (OGTT) are commonly considered." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who decides whether a repeat is useful." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Liver --------------------------------------------------------------
  {
    slug: "high-alt-high-ggt",
    patternName: "a liver-enzyme pattern",
    params: [
      { label: "ALT (SGPT)", direction: "high", paramSlug: "alt-sgpt" },
      { label: "GGT", direction: "high", paramSlug: "ggt" },
    ],
    primaryKeyword: "high ALT high GGT",
    whyTogether: "a doctor usually reads these liver enzymes as a group",
    source: AASLD,
    nextTests: "a liver ultrasound and a review of alcohol and medicines",
    nextTestsSource: AASLD,
    cannotDetermine:
      "Raised liver enzymes show the liver is being stressed but not why — alcohol, medication, diet and further tests all feed into the answer.",
    relatedPanelSlug: "liver",
    relatedConditionSlug: "fatty-liver",
    comfortNote:
      "Two liver-related values outside your lab's range can feel alarming. This pattern has several common, reversible causes and is frequently seen in routine health checks.",
    commonCauses: [
      { cause: "Fatty deposits in the liver, which are very common and often respond to dietary changes", source: AASLD },
      { cause: "Recent use of certain medications or supplements", source: AASLD },
      { cause: "Higher alcohol intake than usual", source: AASLD },
    ],
    faqs: [
      { q: "What does a high ALT with high GGT mean?", a: "Both are liver enzymes that a doctor reads as a group. Raised together, they show the liver is under some stress — a starting point, not a diagnosis." },
      { q: "What can raise these enzymes?", a: "Many everyday things can, including alcohol, certain medicines and diet. A doctor reads the result in context rather than alone." },
      { q: "Which tests come next?", a: "A liver ultrasound and a review of alcohol and medicines are commonly considered to understand the cause." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who interprets the enzymes with your history and other tests." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-alt-high-ast-high-bilirubin",
    patternName: "a hepatocellular pattern",
    params: [
      { label: "ALT (SGPT)", direction: "high", paramSlug: "alt-sgpt" },
      { label: "AST (SGOT)", direction: "high", paramSlug: "ast-sgot" },
      { label: "Total Bilirubin", direction: "high", paramSlug: "total-bilirubin" },
    ],
    primaryKeyword: "high ALT high AST high bilirubin",
    whyTogether: "a doctor reads the liver enzymes and bilirubin together to see the liver picture",
    source: AASLD,
    nextTests: "a liver ultrasound and tests for viral hepatitis",
    nextTestsSource: AASLD,
    cannotDetermine:
      "Raised enzymes with a high bilirubin describe the shape of the liver results, not the cause — imaging, history and further tests are what a doctor uses.",
    relatedPanelSlug: "liver",
    relatedConditionSlug: "fatty-liver",
    comfortNote:
      "Seeing several liver values flagged together can feel alarming. This pattern has common, often reversible causes, and doctors have clear next steps to understand it.",
    commonCauses: [
      { cause: "Fatty deposits in the liver, which are very common", source: AASLD },
      { cause: "Recent use of certain medications or supplements", source: AASLD },
      { cause: "The body recovering from a recent illness", source: WHO },
    ],
    faqs: [
      { q: "What does high ALT, AST and bilirubin together mean?", a: "A doctor reads the liver enzymes alongside bilirubin to see the overall picture — doctors call this a hepatocellular pattern. It describes the result, not a diagnosis." },
      { q: "Why read these three together?", a: "Each describes a different aspect of liver function; together they show the shape of the result more clearly than any one alone." },
      { q: "Which tests come next?", a: "A liver ultrasound and tests for viral hepatitis are commonly considered to understand the cause." },
      { q: "What should I do next?", a: "Bring the full report to your doctor, who interprets the group with imaging and your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-alp-high-ggt",
    patternName: "a cholestatic pattern",
    params: [
      { label: "Alkaline Phosphatase (ALP)", direction: "high", paramSlug: "alkaline-phosphatase-alp" },
      { label: "GGT", direction: "high", paramSlug: "ggt" },
    ],
    primaryKeyword: "high ALP high GGT",
    whyTogether: "a raised ALP with a raised GGT is read by a doctor as one picture",
    source: AASLD,
    nextTests: "a liver ultrasound",
    nextTestsSource: AASLD,
    cannotDetermine:
      "This pattern describes where the numbers sit, not the cause — the raised GGT confirms the ALP is liver-related, but imaging is what looks further.",
    relatedPanelSlug: "liver",
    relatedConditionSlug: "fatty-liver",
    comfortNote:
      "Seeing two liver-related values flagged can feel worrying. This is a recognised pattern, and it often has ordinary causes that imaging and a review can clarify.",
    commonCauses: [
      { cause: "Changes in bile flow that are often temporary", source: AASLD },
      { cause: "Recent use of certain medications", source: AASLD },
      { cause: "A finding doctors commonly confirm with imaging", source: AASLD },
    ],
    faqs: [
      { q: "What does a high ALP with high GGT mean?", a: "ALP can come from the liver or the bones; a raised GGT alongside it points a doctor to the bile-flow part of the liver. The two are read together as one picture." },
      { q: "Why is GGT read with ALP?", a: "A raised GGT helps confirm that a raised ALP is liver-related rather than from bone, which is why doctors read them together." },
      { q: "Which tests come next?", a: "A liver ultrasound is commonly considered to look further at the cause." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who interprets the two values with imaging and your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Kidney -------------------------------------------------------------
  {
    slug: "normal-creatinine-low-egfr",
    patternName: "an age-and-muscle pattern",
    params: [
      { label: "Creatinine", direction: "normal", paramSlug: "creatinine" },
      { label: "eGFR", direction: "low", paramSlug: "egfr" },
    ],
    primaryKeyword: "normal creatinine low eGFR",
    whyTogether: "eGFR is estimated from creatinine along with age and sex",
    source: KDIGO,
    nextTests: "a repeat eGFR over time and, where needed, a cystatin C",
    nextTestsSource: KDIGO,
    cannotDetermine:
      "An in-range creatinine with a low eGFR can reflect age or muscle mass, so a single reading does not confirm kidney health — a repeat over time is what counts.",
    relatedPanelSlug: "kidney",
    relatedConditionSlug: "kidney-disease",
    comfortNote:
      "Seeing a normal creatinine but a lower eGFR can be confusing. This combination is not uncommon, especially as we age, and often reflects how the calculation accounts for age and body size.",
    commonCauses: [
      { cause: "Normal variation based on age, sex and body composition", source: KDIGO },
      { cause: "Muscle mass being lower than the calculation assumes", source: KDIGO },
    ],
    lifestyleNote:
      "Staying well-hydrated supports kidney function. Your doctor is the right person to advise on any specific steps.",
    lifestyleSource: KDIGO,
    faqs: [
      { q: "What does a normal creatinine with a low eGFR mean?", a: "eGFR is calculated from creatinine together with age and sex, so the two can appear to disagree. A doctor reads them together rather than alone." },
      { q: "Why might eGFR be low when creatinine is normal?", a: "Because eGFR depends on age and other factors, an in-range creatinine can still give a lower estimate. It is one estimate, not a final answer." },
      { q: "Which tests come next?", a: "A repeat eGFR over time and, where needed, a cystatin C are commonly considered to see whether the estimate is stable." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who interprets the estimate with your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "high-creatinine-low-egfr",
    patternName: "a kidney-filtration pattern",
    params: [
      { label: "Creatinine", direction: "high", paramSlug: "creatinine" },
      { label: "eGFR", direction: "low", paramSlug: "egfr" },
    ],
    primaryKeyword: "high creatinine low eGFR",
    whyTogether: "the eGFR score is calculated from the creatinine value",
    source: KDIGO,
    nextTests: "a repeat test over time and a urine albumin-creatinine ratio",
    nextTestsSource: KDIGO,
    cannotDetermine:
      "A single raised creatinine with a low eGFR reflects one moment in time, not long-term kidney health, which needs repeat testing over several weeks.",
    relatedPanelSlug: "kidney",
    relatedConditionSlug: "kidney-disease",
    comfortNote:
      "Seeing kidney-related values flagged can feel worrying. A single reading is one moment in time, and doctors judge kidney function over weeks rather than from one result.",
    commonCauses: [
      { cause: "Being less hydrated than usual on the test day", source: KDIGO },
      { cause: "Normal variation based on muscle mass and body size", source: KDIGO },
      { cause: "A single reading that a repeat test can clarify", source: KDIGO },
    ],
    faqs: [
      { q: "What does a high creatinine with a low eGFR mean?", a: "eGFR is calculated from creatinine, so a raised creatinine usually comes with a lower eGFR. A doctor reads them together as one picture, not a diagnosis." },
      { q: "Is one reading enough to know?", a: "No. A single result reflects one moment; kidney function is judged over time, which is why a repeat is common." },
      { q: "Which tests come next?", a: "A repeat test over time and a urine albumin-creatinine ratio are commonly considered to understand the picture." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who decides whether a repeat and further tests are useful." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Iron ---------------------------------------------------------------
  {
    slug: "low-ferritin-low-serum-iron-high-tibc",
    patternName: "an iron-studies pattern",
    params: [
      { label: "Ferritin", direction: "low", paramSlug: "ferritin" },
      { label: "Serum Iron", direction: "low", paramSlug: "serum-iron" },
      { label: "TIBC", direction: "high", paramSlug: "tibc" },
    ],
    primaryKeyword: "low ferritin low serum iron high TIBC",
    whyTogether: "a doctor reads the iron stores, the circulating iron and the carrying capacity together",
    source: BSH,
    nextTests: "a review of diet and any blood loss, and a repeat of the iron studies",
    nextTestsSource: BSH,
    cannotDetermine:
      "These iron studies describe the shape of the result, not the cause. They cannot on their own tell you why iron is low, which depends on diet, blood loss and your history.",
    relatedPanelSlug: "iron",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing several iron values flagged can feel worrying. This is one of the most common patterns in Indian blood reports, and it frequently has straightforward, addressable causes.",
    commonCauses: [
      { cause: "Lower iron intake from an everyday diet", source: ICMR_NIN },
      { cause: "Iron from food not being absorbed as well as usual", source: BSH },
      { cause: "Increased iron needs during growth or pregnancy", source: WHO },
    ],
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "What does low ferritin, low serum iron and high TIBC mean together?", a: "Ferritin is iron stores, serum iron is circulating iron, and TIBC is the blood's carrying capacity. A doctor reads the three as one picture — it describes the result, not a diagnosis." },
      { q: "Why is TIBC high when iron is low?", a: "The carrying capacity often rises when stores are low, which is why the three values are read together rather than alone." },
      { q: "Which tests come next?", a: "A review of diet and any blood loss, and a repeat of the iron studies, are commonly considered to understand the cause." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who interprets the iron studies with your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "low-ferritin-normal-hemoglobin",
    patternName: "an early iron-stores pattern",
    params: [
      { label: "Ferritin", direction: "low", paramSlug: "ferritin" },
      { label: "Hemoglobin", direction: "normal", paramSlug: "hemoglobin" },
    ],
    primaryKeyword: "low ferritin normal hemoglobin",
    whyTogether: "a doctor reads the iron stores together with the blood count even when the count is normal",
    source: BSH,
    nextTests: "a review of diet and any blood loss, and a repeat ferritin",
    nextTestsSource: BSH,
    cannotDetermine:
      "Low stores with a normal count describe the shape of the result, not its cause. This pattern cannot on its own tell you why the stores are low.",
    relatedPanelSlug: "iron",
    relatedConditionSlug: "anaemia",
    comfortNote:
      "Seeing your iron stores flagged while your blood count is normal can feel confusing. This is a common early pattern, and it often reflects stores being drawn down before the count changes.",
    commonCauses: [
      { cause: "Iron stores being drawn down before the blood count changes", source: BSH },
      { cause: "Lower iron intake from an everyday diet", source: ICMR_NIN },
      { cause: "Increased iron needs during growth or pregnancy", source: WHO },
    ],
    foodHubSlug: "iron-rich-foods",
    faqs: [
      { q: "What does low ferritin with normal haemoglobin mean?", a: "Ferritin is the body's iron store, which can be low while the blood count is still normal. A doctor reads the two together — it describes the result, not a diagnosis." },
      { q: "Can iron stores be low before the blood count changes?", a: "The store value and the count are separate measurements that a doctor reads together; a normal count does not by itself tell the whole story." },
      { q: "Which tests come next?", a: "A review of diet and any blood loss, and a repeat ferritin, are commonly considered." },
      { q: "What should I do next?", a: "Share the full report with your doctor, who decides whether anything further is useful." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  // ---- Lipid --------------------------------------------------------------
  {
    slug: "high-ldl-high-triglycerides-low-hdl",
    patternName: "an atherogenic lipid pattern",
    params: [
      { label: "LDL Cholesterol", direction: "high", paramSlug: "ldl-cholesterol" },
      { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
      { label: "HDL Cholesterol", direction: "low", paramSlug: "hdl-cholesterol" },
    ],
    primaryKeyword: "high LDL high triglycerides low HDL",
    whyTogether: "the balance between these lipids matters more to a doctor than any single number",
    source: NCEP,
    nextTests: "a repeat fasting lipid profile and a review of blood pressure and family history",
    nextTestsSource: NCEP,
    cannotDetermine:
      "This lipid pattern describes the balance of your cholesterol numbers, not your overall heart risk, which a doctor weighs with blood pressure, family history and other factors.",
    relatedPanelSlug: "lipid",
    relatedConditionSlug: "heart-health",
    comfortNote:
      "Seeing several cholesterol values flagged together can feel overwhelming. This is a common pattern, and lifestyle factors play a meaningful role, which usually means there is something to work with.",
    commonCauses: [
      { cause: "A diet higher in saturated fat and refined carbohydrates", source: NCEP },
      { cause: "Lower physical activity levels", source: NCEP },
      { cause: "A family tendency toward this pattern", source: NCEP },
    ],
    foodHubSlug: "omega-3-rich-foods",
    lifestyleNote:
      "Regular aerobic activity is cited by NCEP ATP III as one of the most effective lifestyle factors for this pattern. Even 30 minutes of brisk walking on most days is considered meaningful.",
    lifestyleSource: NCEP,
    faqs: [
      { q: "What does high LDL with high triglycerides and low HDL mean?", a: "It describes a particular lipid balance a doctor reads as one group. The balance matters more than any single value — and it describes a pattern, not a diagnosis." },
      { q: "Why read these three together?", a: "Heart-risk assessment looks at the balance between them, so a doctor reads the group rather than one number in isolation." },
      { q: "Which tests come next?", a: "A repeat fasting lipid profile and a review of blood pressure and family history are commonly considered." },
      { q: "What should I do with this result?", a: "Take the full report to your doctor, who weighs the lipids with your other risk factors." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
];

export function publishedPatternPages(): PatternPage[] {
  return filterPublished(PATTERN_PAGES);
}

const BY_SLUG = new Map(PATTERN_PAGES.map((p) => [p.slug, p]));
export function getPatternPage(slug: string): PatternPage | null {
  return BY_SLUG.get(slug) ?? null;
}

export const ALL_PATTERN_SLUGS: string[] = PATTERN_PAGES.map((p) => p.slug);

// --- Derived display fields (uniform format, SEO-safe) -----------------------

const DIR_WORD: Record<string, string> = { low: "low", high: "high", normal: "normal" };

/** "your haemoglobin is low and your MCV is within range" */
function paramsPhrase(p: PatternPage): string {
  return p.params.map((x) => `your ${x.label} is ${DIR_WORD[x.direction]}`).join(" and ");
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** H1 — the descriptive combination sentence (no length cap on H1). */
export function patternH1(p: PatternPage): string {
  return `${cap(p.patternName)} — what it means when ${paramsPhrase(p)}`;
}

/** <title> ≤60 chars, carrying the primary keyword. */
export function patternTitle(p: PatternPage): string {
  const t = `${cap(p.primaryKeyword)}: what it means`;
  return t.length <= 60 ? t : t.slice(0, 60);
}

/** Meta description, 120–155 chars, carrying the primary keyword near the start. */
export function patternMeta(p: PatternPage): string {
  const base = `${cap(p.primaryKeyword)}: why doctors read these results together, what the combination can and cannot tell you, and which tests a doctor may consider next.`;
  let out = base.replace(/\s+/g, " ").trim();
  if (out.length > 155) out = out.slice(0, 154).replace(/[\s,;:]+\S*$/, "").trim() + "…";
  if (out.length < 120)
    out = `${out} Read it alongside your symptoms, history and your doctor's advice.`.slice(0, 155);
  return out;
}

/** The answer block (40–60 words): what the combination is + why read together. */
export function patternAnswer(p: PatternPage): string {
  return `When ${paramsPhrase(p)}, doctors call this ${p.patternName} — a combination they read together [${p.source.body}]. It describes the shape of the result, not a diagnosis, and points to the tests a doctor may consider next.`;
}
