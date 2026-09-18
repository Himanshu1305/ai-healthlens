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
import { NIGHT6_PATTERNS } from "@/content/patterns/night6";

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
      { q: "Should I be worried about these results?", a: "This is one of the most common patterns in blood reports, and it usually has ordinary causes such as lower iron from food [BSH]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Could my diet be causing this?", a: "It can be. Lower dietary iron, and how well iron is absorbed, are among the common reasons for this pattern [ICMR-NIN]. Iron-rich foods are worth knowing about, and your doctor can advise on what fits you." },
      { q: "Should I take iron supplements on my own?", a: "It is best not to before the cause is known. Starting iron before understanding why can hide what is going on, so your doctor confirms the cause first." },
      { q: "What happens next?", a: "Your doctor may want to check iron studies such as ferritin, and review your diet and any blood loss, to understand what is behind the pattern [BSH]." },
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
      { q: "Should I be worried about these results?", a: "This is a common pattern, and it usually has ordinary causes such as B12 or folate being lower than needed [BSH]. It is a starting point, not a diagnosis — your doctor works out the cause." },
      { q: "Could my diet be causing this?", a: "It can be. Dietary vitamin B12 is often lower on a mostly plant-based diet [ICMR-NIN]. Foods rich in B12 are worth knowing about, and your doctor can advise on what fits you." },
      { q: "Should I take supplements on my own?", a: "It is best not to before the cause is known. Starting a supplement first can hide what is going on, so your doctor confirms the cause before anything is decided." },
      { q: "What happens next?", a: "Your doctor may want to check vitamin B12 and folate, alongside your history, to understand what is behind the larger cell size [BSH]." },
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
      { q: "Should I be worried about these results?", a: "Uneven red-cell size with a low count is a common finding, usually with ordinary causes such as iron, B12 or folate being lower than needed [BSH]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It is worth noticing how you feel — for example any tiredness — and mentioning that to your doctor at your appointment." },
      { q: "Could my diet be a factor?", a: "It can be. Lower iron or vitamins from an everyday diet is a common reason for this pattern [ICMR-NIN], and your doctor can advise on foods that fit you." },
      { q: "What happens next?", a: "Your doctor may want to check iron studies, vitamin B12 and folate to understand which cause is behind the uneven cell size [BSH]." },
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
      { q: "Should I be worried about these results?", a: "A low count with a normal cell size is a common pattern, and it often reflects something temporary the body recovers from [WHO]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It is worth noticing any tiredness and mentioning it to your doctor, who reads the result with your symptoms and history." },
      { q: "Could my diet be a factor?", a: "It can be. Lower iron or vitamin intake from an everyday diet is a common contributor [ICMR-NIN], and your doctor can advise on foods that fit you." },
      { q: "What happens next?", a: "Your doctor may want to check iron studies, vitamin B12 and folate, since a normal cell size does not narrow down the cause by itself [BSH]." },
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
      { q: "Should I be worried about these results?", a: "A raised white-cell count with more neutrophils is very common, and it often just reflects the body responding to a recent infection or exercise [BSH]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there is nothing to change immediately. It helps to mention any recent illness or infection to your doctor, who reads the result in context." },
      { q: "Could my lifestyle be a factor?", a: "Recent exercise or physical stress can raise it briefly [BSH], which is one reason a doctor often repeats the count before drawing any conclusion." },
      { q: "What happens next?", a: "Your doctor may want to repeat the count and check inflammation markers to see whether the change settles or persists [BSH]." },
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
      { q: "Should I be worried about these results?", a: "This is a common finding, often discovered by chance, and many people with it feel completely well [ATA]. It is a starting point that doctors usually monitor, not a diagnosis." },
      { q: "I feel completely fine — is that normal?", a: "Yes. Many people with this subclinical pattern feel well, which is common [AACE/ATA]. How you feel is one thing your doctor weighs alongside the results." },
      { q: "Could my diet or lifestyle be a factor?", a: "For the thyroid, everyday habits have less direct impact. This pattern is usually monitored over time rather than driven by diet or activity." },
      { q: "What happens next?", a: "Your doctor may want to repeat the TSH and check thyroid antibodies, because a single reading is rarely enough to act on [ATA]." },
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
      { q: "Should I be worried about these results?", a: "This is a recognised pattern doctors see regularly, and it usually develops slowly, which gives time to understand it properly [ATA]. It is a starting point, not a diagnosis." },
      { q: "I feel completely fine — is that normal?", a: "Some people feel well and others notice symptoms. How you feel is one thing your doctor weighs alongside the results before deciding anything." },
      { q: "Could my diet or lifestyle be a factor?", a: "For the thyroid, everyday habits have limited direct impact. What happens next is guided by testing and your doctor rather than by diet or activity." },
      { q: "What happens next?", a: "Your doctor may want to check thyroid antibodies and repeat the panel to understand the cause and confirm the pattern [ATA]." },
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
      { q: "Should I be worried about these results?", a: "This is a recognised pattern, and doctors usually confirm it with a repeat test before drawing any conclusion [ATA]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to note any symptoms — such as a racing heart or feeling warm — and mention them to your doctor." },
      { q: "Could my diet or lifestyle be a factor?", a: "The thyroid is not usually driven by everyday habits. What happens next is guided by testing and your doctor rather than by diet or activity." },
      { q: "What happens next?", a: "Your doctor may want to check thyroid antibodies and, where needed, arrange a scan to understand the cause [ATA]." },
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
      { q: "Should I be worried about these results?", a: "This is a common finding, and many people with it feel well and simply have it monitored over time [AACE/ATA]. It is a starting point, not a diagnosis." },
      { q: "I feel completely fine — is that normal?", a: "Yes, that is common with this pattern. Your doctor monitors it over time and weighs how you feel alongside the results [ATA]." },
      { q: "Could my diet or lifestyle be a factor?", a: "Everyday habits have limited direct effect here. Monitoring over time is the usual approach rather than changes to diet or activity." },
      { q: "What happens next?", a: "Your doctor may want to repeat the TSH and free T4 over time, because monitoring matters more than a single reading [AACE/ATA]." },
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
      { q: "Should I be worried about these results?", a: "A raised long-term sugar with a normal fasting value is common, and everyday habits often play a role [ADA]. It is a starting point, not a diagnosis — your doctor works out the picture." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It is worth discussing with your doctor what to watch for and any everyday steps that fit you." },
      { q: "Could my diet or lifestyle be a factor?", a: "Yes. Diet and activity often influence this, and walking after meals is cited by the ADA as one of the most practical everyday approaches [ADA]." },
      { q: "Is this reversible?", a: "This pattern often responds to everyday changes over time. Your doctor can discuss specific steps that suit your situation." },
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
      { q: "Should I be worried about these results?", a: "Doctors see this combination commonly, and lifestyle plays a meaningful role, so there is usually something to work with [ADA]. It describes a pattern, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It is worth discussing with your doctor what to watch for and the everyday steps that fit you." },
      { q: "Could my diet or lifestyle be a factor?", a: "Yes. Diet and activity strongly influence this, and regular aerobic activity is cited by the ADA and RSSDI as one of the most effective approaches [ADA]." },
      { q: "Is this reversible?", a: "This pattern often responds to lifestyle changes over time. Your doctor can discuss specific steps that suit your situation." },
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
      { q: "Should I be worried about these results?", a: "A single high fasting reading with a normal long-term average is common, and it can be affected by timing or stress [ADA]. A repeat often clarifies it — it is not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to mention recent meals, sleep or stress to your doctor, who reads the reading in context." },
      { q: "Could my diet or lifestyle be a factor?", a: "Yes. Recent diet, sleep and activity can all influence a single reading [RSSDI], which is one reason a repeat test is common." },
      { q: "What happens next?", a: "Your doctor may want to repeat the fasting glucose and, where needed, arrange an oral glucose tolerance test to confirm the picture [ADA]." },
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
      { q: "Should I be worried about these results?", a: "This pattern has several common, reversible causes and is often seen in routine checks [AASLD]. Raised enzymes show the liver is under some stress — a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to mention your alcohol intake, medicines and any supplements to your doctor, who reads the result in context." },
      { q: "Could my diet or lifestyle be a factor?", a: "Often yes. Fatty deposits in the liver are common and frequently respond to dietary changes, and alcohol can play a role [AASLD]." },
      { q: "What happens next?", a: "Your doctor may want to arrange a liver ultrasound and review your medicines and alcohol to understand the cause [AASLD]." },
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
      { q: "Should I be worried about these results?", a: "Seeing several liver values together can feel alarming, but this pattern has common, often reversible causes, and doctors have clear next steps [AASLD]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to mention any recent illness, medicines or supplements to your doctor, who reads the group together." },
      { q: "Could my diet or lifestyle be a factor?", a: "It can be. Fatty deposits in the liver are very common and often respond to dietary changes [AASLD]; your doctor weighs this with imaging and your history." },
      { q: "What happens next?", a: "Your doctor may want to arrange a liver ultrasound and tests for viral hepatitis to understand what is behind the pattern [AASLD]." },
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
      { q: "Should I be worried about these results?", a: "This is a recognised pattern with often ordinary causes that imaging can clarify [AASLD]. The two values are read together as one picture — it is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to mention any recent medicines to your doctor, who reads the two values together." },
      { q: "Could my diet or lifestyle be a factor?", a: "Less directly than for some liver patterns. Imaging usually guides the next step here, and your doctor weighs it with your history [AASLD]." },
      { q: "What happens next?", a: "Your doctor may want to arrange a liver ultrasound to look further at what is behind the pattern [AASLD]." },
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
      { q: "Should I be worried about these results?", a: "This combination is not uncommon, especially as we age, and often reflects how the estimate accounts for age and body size [KDIGO]. It is one estimate, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. Staying well-hydrated supports kidney function, and your doctor can advise on any specific steps [KDIGO]." },
      { q: "Could my diet or lifestyle be a factor?", a: "For the kidneys this is complex. Hydration helps, and your doctor is the right person to advise on anything specific for you [KDIGO]." },
      { q: "What happens next?", a: "Your doctor may want to repeat the eGFR over time and, where needed, check a cystatin C to see whether the estimate is stable [KDIGO]." },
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
      { q: "Should I be worried about these results?", a: "A single reading is one moment in time, and doctors judge kidney function over weeks rather than from one result [KDIGO]. It is a starting point, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It helps to mention your hydration and any medicines to your doctor, who reads the values together." },
      { q: "Could my diet or lifestyle be a factor?", a: "For the kidneys this is complex. Hydration matters, and your doctor guides any specific steps rather than a general rule." },
      { q: "What happens next?", a: "Your doctor may want to repeat the test over time and check a urine albumin-creatinine ratio to understand the picture [KDIGO]." },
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
      { q: "Should I be worried about these results?", a: "This is one of the most common patterns in Indian reports, usually with straightforward causes such as lower dietary iron [ICMR-NIN]. It is a starting point, not a diagnosis." },
      { q: "Could my diet be causing this?", a: "Often yes. Lower iron intake and how well iron is absorbed are common reasons, and iron-rich foods are worth knowing about [BSH]." },
      { q: "Should I take iron supplements on my own?", a: "It is best not to before the cause is known. Self-supplementing can hide the picture, so your doctor confirms the cause first." },
      { q: "What happens next?", a: "Your doctor may want to review your diet and any blood loss and repeat the iron studies to understand the cause [BSH]." },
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
      { q: "Should I be worried about these results?", a: "This is a common early pattern — stores can be low before the blood count changes — and it usually has ordinary causes [BSH]. It is a starting point, not a diagnosis." },
      { q: "Could my diet be causing this?", a: "Often yes. Lower dietary iron is a common reason for low stores, and iron-rich foods are worth knowing about [ICMR-NIN]." },
      { q: "Should I take iron supplements on my own?", a: "It is best not to before the cause is known. Your doctor confirms why the stores are low before anything is decided." },
      { q: "What happens next?", a: "Your doctor may want to review your diet and any blood loss and repeat the ferritin to see how the stores change [BSH]." },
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
      { q: "Should I be worried about these results?", a: "This is a common pattern, and lifestyle plays a meaningful role, so there is usually something to work with [NCEP ATP III]. It describes a pattern, not a diagnosis." },
      { q: "What does this mean for my daily life?", a: "Usually there are no immediate restrictions. It is worth discussing your overall heart-health picture with your doctor and the everyday steps that fit you." },
      { q: "Could my diet or lifestyle be a factor?", a: "Yes. Diet and activity strongly influence this, and regular aerobic activity is cited by NCEP ATP III as one of the most effective factors [NCEP ATP III]." },
      { q: "Is this reversible?", a: "This pattern often responds to lifestyle changes over time. Your doctor can discuss specific steps that suit your situation." },
    ],
    lastReviewed: LAST_REVIEWED,
  },

  // ---- NIGHT5 Group E (Task 16) — 10 new patterns ----
{
  slug: "low-vitamin-d-low-calcium",
  patternName: "a low-bone-nutrient pattern",
  params: [
    { label: "Vitamin D (25-OH)", direction: "low", paramSlug: "vitamin-d-25-oh" },
    { label: "Calcium", direction: "low", paramSlug: "calcium" },
  ],
  primaryKeyword: "low vitamin D low calcium",
  whyTogether: "a doctor reads vitamin D alongside calcium because vitamin D helps the body take in calcium, so the two are looked at together to see the shape of the result",
  source: {
    body: "Endocrine Society",
    detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
    year: "2011",
  },
  nextTests: "repeat vitamin D and calcium, and a review of diet, sunlight exposure and any symptoms",
  nextTestsSource: {
    body: "Endocrine Society",
    detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
    year: "2011",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the two values are low, which depends on diet, sunlight, absorption and your history.",
  relatedPanelSlug: "vitamins",
  comfortNote: "Seeing two values flagged together can feel worrying. Low vitamin D is one of the most commonly seen findings in Indian reports, and it frequently has straightforward, addressable reasons.",
  commonCauses: [
    {
      cause: "Limited sunlight exposure from indoor routines or covering up",
      source: {
        body: "Endocrine Society",
        detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
        year: "2011",
      },
    },
    {
      cause: "Lower vitamin D and calcium from an everyday diet",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Nutrient Requirements for Indians",
        year: "2020",
      },
    },
    {
      cause: "Higher needs during pregnancy, breastfeeding or growth",
      source: {
        body: "WHO",
        detail: "WHO, guidance on vitamin and mineral nutrition",
        year: "2013",
      },
    },
  ],
  foodHubSlug: "vitamin-d-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This is a very commonly seen pattern and it usually has ordinary reasons such as limited sunlight or lower dietary intake [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Could my diet or lifestyle be causing this?",
      a: "It can be. Limited sunlight and lower dietary vitamin D and calcium are among the common reasons for this pattern [Endocrine Society]. Foods that carry these nutrients are worth knowing about, and your doctor can advise on what fits you.",
    },
    {
      q: "Should I take vitamin D or calcium on my own?",
      a: "It is best not to before the cause and the right approach are known. Your doctor confirms what is going on first and advises on any steps that suit you.",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat vitamin D and calcium and review your diet, sunlight and any symptoms, to understand what is behind the pattern [Endocrine Society].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-fasting-insulin-high-homa-ir",
  patternName: "an insulin-resistance pattern",
  params: [
    { label: "Fasting Insulin", direction: "high", paramSlug: "fasting-insulin" },
    { label: "HOMA-IR", direction: "high", paramSlug: "homa-ir" },
  ],
  primaryKeyword: "high fasting insulin high HOMA-IR",
  whyTogether: "a doctor reads fasting insulin together with HOMA-IR because HOMA-IR is worked out from insulin, so the two are looked at together to see the shape of the result",
  source: {
    body: "ADA",
    detail: "American Diabetes Association, Standards of Care in Diabetes",
    year: "2023",
  },
  nextTests: "fasting glucose and HbA1c, and a review of weight, activity and diet",
  nextTestsSource: {
    body: "ADA",
    detail: "American Diabetes Association, Standards of Care in Diabetes",
    year: "2023",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why insulin is higher, which depends on weight, activity, diet, sleep and your history.",
  relatedPanelSlug: "diabetes",
  comfortNote: "Seeing insulin-related values flagged can feel unsettling. This is a commonly seen pattern, and it often responds to everyday changes your doctor can guide you through.",
  commonCauses: [
    {
      cause: "Lower physical activity in day-to-day routines",
      source: {
        body: "ADA",
        detail: "American Diabetes Association, Standards of Care in Diabetes",
        year: "2023",
      },
    },
    {
      cause: "Carrying extra weight, especially around the middle",
      source: {
        body: "ADA",
        detail: "American Diabetes Association, Standards of Care in Diabetes",
        year: "2023",
      },
    },
    {
      cause: "Everyday diet patterns high in refined carbohydrates",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Dietary Guidelines for Indians",
        year: "2024",
      },
    },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This is a commonly seen pattern and it often relates to everyday factors such as activity and weight [ADA]. It is a starting point, not a diagnosis — your doctor works out what it means for you.",
    },
    {
      q: "Could my lifestyle be causing this?",
      a: "It can be. Lower activity, extra weight and refined-carbohydrate-heavy eating are among the common reasons for this pattern [ADA]. Your doctor can advise on changes that fit you.",
    },
    {
      q: "Does this mean I have diabetes?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at glucose, HbA1c and your history together before drawing any conclusion [ADA].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to check fasting glucose and HbA1c and review weight, activity and diet, to understand what is behind the pattern [ADA].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-alt-high-ggt-high-triglycerides",
  patternName: "a metabolic-liver pattern",
  params: [
    { label: "ALT (SGPT)", direction: "high", paramSlug: "alt-sgpt" },
    { label: "GGT", direction: "high", paramSlug: "ggt" },
    { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
  ],
  primaryKeyword: "high ALT high GGT high triglycerides",
  whyTogether: "a doctor reads the liver enzymes together with triglycerides because these results are often looked at side by side to see the shape of the result",
  source: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  nextTests: "repeat liver enzymes, a lipid profile and a liver ultrasound, with a review of weight, alcohol and diet",
  nextTestsSource: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the values are raised, which depends on weight, alcohol, diet, medicines and your history.",
  relatedPanelSlug: "liver",
  relatedConditionSlug: "fatty-liver",
  comfortNote: "Seeing several liver and lipid values flagged together can feel worrying. This is a commonly seen pattern, and it frequently has addressable reasons your doctor can guide you through.",
  commonCauses: [
    {
      cause: "Carrying extra weight, especially around the middle",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
    {
      cause: "Everyday diet patterns high in refined carbohydrates or sugars",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Dietary Guidelines for Indians",
        year: "2024",
      },
    },
    {
      cause: "Regular alcohol intake",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
  ],
  foodHubSlug: "omega-3-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This is a commonly seen pattern and it often relates to everyday factors such as weight and diet [AASLD]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Could my diet or weight be causing this?",
      a: "It can be. Extra weight, refined-carbohydrate-heavy eating and alcohol are among the common reasons for this pattern [AASLD]. Your doctor can advise on changes that fit you.",
    },
    {
      q: "Does this mean my liver is damaged?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at repeat tests, an ultrasound and your history together before drawing any conclusion [AASLD].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat the liver enzymes and lipid profile and consider an ultrasound, to understand what is behind the pattern [AASLD].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-uric-acid-high-triglycerides",
  patternName: "a metabolic pattern",
  params: [
    { label: "Uric Acid", direction: "high", paramSlug: "uric-acid" },
    { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
  ],
  primaryKeyword: "high uric acid high triglycerides",
  whyTogether: "a doctor reads uric acid alongside triglycerides because these results often move together, so they are looked at side by side to see the shape of the result",
  source: {
    body: "EULAR",
    detail: "European Alliance of Associations for Rheumatology, recommendations on the management of gout",
    year: "2016",
  },
  nextTests: "repeat uric acid and a lipid profile, with a review of weight, alcohol and diet",
  nextTestsSource: {
    body: "EULAR",
    detail: "European Alliance of Associations for Rheumatology, recommendations on the management of gout",
    year: "2016",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the values are raised, which depends on weight, alcohol, diet and your history.",
  relatedPanelSlug: "lipid",
  comfortNote: "Seeing two values flagged together can feel worrying. This is a commonly seen pairing, and it frequently has everyday reasons your doctor can guide you through.",
  commonCauses: [
    {
      cause: "Carrying extra weight, especially around the middle",
      source: {
        body: "EULAR",
        detail: "European Alliance of Associations for Rheumatology, recommendations on the management of gout",
        year: "2016",
      },
    },
    {
      cause: "Everyday diet patterns high in refined carbohydrates or sugary drinks",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Dietary Guidelines for Indians",
        year: "2024",
      },
    },
    {
      cause: "Regular alcohol intake",
      source: {
        body: "EULAR",
        detail: "European Alliance of Associations for Rheumatology, recommendations on the management of gout",
        year: "2016",
      },
    },
  ],
  foodHubSlug: "fibre-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This is a commonly seen pairing and it often relates to everyday factors such as weight and diet [EULAR]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Could my diet be causing this?",
      a: "It can be. Extra weight, sugary drinks and alcohol are among the common reasons for this pattern [EULAR]. Your doctor can advise on changes that fit you.",
    },
    {
      q: "Does this mean I have gout?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at repeat tests, symptoms and your history together before drawing any conclusion [EULAR].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat uric acid and a lipid profile and review weight, alcohol and diet, to understand what is behind the pattern [EULAR].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "low-anc-high-esr",
  patternName: "a low-neutrophil-with-inflammation pattern",
  params: [
    { label: "Absolute Neutrophil Count", direction: "low", paramSlug: "absolute-neutrophil-count" },
    { label: "ESR", direction: "high", paramSlug: "esr" },
  ],
  primaryKeyword: "low neutrophil count high ESR",
  whyTogether: "a doctor reads the neutrophil count alongside ESR because a marker of inflammation is read together with the white-cell count to see the shape of the result",
  source: {
    body: "BSH",
    detail: "British Society for Haematology guidelines",
    year: "2021",
  },
  nextTests: "a repeat full blood count with differential and a blood film, and a review of any recent illness and medicines",
  nextTestsSource: {
    body: "BSH",
    detail: "British Society for Haematology guidelines",
    year: "2021",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the neutrophils are lower or the ESR raised, which depends on recent illness, medicines and your history.",
  relatedPanelSlug: "cbc",
  comfortNote: "Seeing two blood count values flagged can feel worrying. These values often shift with everyday causes such as a recent viral illness, and a repeat test usually helps clarify the picture.",
  commonCauses: [
    {
      cause: "A recent viral infection temporarily lowering neutrophils",
      source: {
        body: "BSH",
        detail: "British Society for Haematology guidelines",
        year: "2021",
      },
    },
    {
      cause: "Everyday inflammation raising the ESR after an infection or minor illness",
      source: {
        body: "BSH",
        detail: "British Society for Haematology guidelines",
        year: "2021",
      },
    },
    {
      cause: "Some common medicines affecting the neutrophil count",
      source: {
        body: "BSH",
        detail: "British Society for Haematology guidelines",
        year: "2021",
      },
    },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "These values often shift with everyday causes such as a recent viral illness [BSH]. It is a starting point, not a diagnosis — your doctor works out what it means for you.",
    },
    {
      q: "Could a recent illness explain this?",
      a: "It can. A recent viral infection commonly lowers neutrophils for a while, and everyday inflammation can raise the ESR [BSH]. Your doctor may repeat the test to see how it changes.",
    },
    {
      q: "Is this a sign of something serious?",
      a: "This pattern shows the shape of the result, not a diagnosis. Your doctor looks at a repeat count, a blood film and your history together before drawing any conclusion [BSH].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want a repeat full blood count with a differential and a blood film, and to review any recent illness and medicines, to understand what is behind the pattern [BSH].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "low-albumin-high-bilirubin-high-de-ritis",
  patternName: "a liver-function-strain pattern",
  params: [
    { label: "Albumin", direction: "low", paramSlug: "albumin" },
    { label: "Total Bilirubin", direction: "high", paramSlug: "total-bilirubin" },
    { label: "AST/ALT Ratio", direction: "high", paramSlug: "ast-alt-ratio" },
  ],
  primaryKeyword: "low albumin high bilirubin high AST ALT ratio",
  whyTogether: "a doctor reads albumin, bilirubin and the AST/ALT ratio together because these results reflect different aspects of how the liver is working and are looked at side by side to see the shape of the result",
  source: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  nextTests: "repeat liver function tests, clotting tests and a liver ultrasound, with a review of alcohol, medicines and your history",
  nextTestsSource: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the values are shifted, which depends on nutrition, alcohol, medicines and your history.",
  relatedPanelSlug: "liver",
  comfortNote: "Seeing several liver values flagged together can feel worrying. Some of these values shift with everyday factors, and repeat testing usually helps your doctor clarify the picture.",
  commonCauses: [
    {
      cause: "Lower protein intake or reduced appetite affecting albumin",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Nutrient Requirements for Indians",
        year: "2020",
      },
    },
    {
      cause: "Regular alcohol intake",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
    {
      cause: "Some common medicines affecting liver values",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
  ],
  foodHubSlug: "omega-3-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "Some of these values shift with everyday factors such as diet or alcohol [AASLD]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Could my diet or alcohol be involved?",
      a: "They can be. Lower protein intake can affect albumin, and regular alcohol can affect liver values [AASLD]. Your doctor can advise on what fits you.",
    },
    {
      q: "Does this mean my liver is failing?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at repeat tests, clotting tests, an ultrasound and your history together before drawing any conclusion [AASLD].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat liver function and clotting tests and consider an ultrasound, to understand what is behind the pattern [AASLD].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-ldh-low-hemoglobin-high-esr",
  patternName: "a non-specific systemic pattern",
  params: [
    { label: "LDH", direction: "high", paramSlug: "ldh" },
    { label: "Hemoglobin", direction: "low", paramSlug: "hemoglobin" },
    { label: "ESR", direction: "high", paramSlug: "esr" },
  ],
  primaryKeyword: "high LDH low hemoglobin high ESR",
  whyTogether: "a doctor reads LDH, haemoglobin and ESR together because these are broad, non-specific markers that are looked at side by side to see the shape of the result",
  source: {
    body: "NACB",
    detail: "National Academy of Clinical Biochemistry, Laboratory Medicine Practice Guidelines",
    year: "2011",
  },
  nextTests: "a repeat full blood count with a blood film, iron studies and a review of your symptoms and history",
  nextTestsSource: {
    body: "NACB",
    detail: "National Academy of Clinical Biochemistry, Laboratory Medicine Practice Guidelines",
    year: "2011",
  },
  cannotDetermine: "These are broad, non-specific markers that describe a picture, not a cause. LDH and ESR rise in many everyday situations and haemoglobin shifts for many reasons, so this combination cannot on its own tell you what is behind the numbers — that depends on repeat testing, your symptoms and your history.",
  relatedPanelSlug: "cbc",
  comfortNote: "Seeing several general markers flagged together can feel worrying. These are non-specific values that move with many ordinary causes, and repeat testing usually helps your doctor clarify the picture.",
  commonCauses: [
    {
      cause: "A recent infection or minor illness raising ESR and LDH",
      source: {
        body: "NACB",
        detail: "National Academy of Clinical Biochemistry, Laboratory Medicine Practice Guidelines",
        year: "2011",
      },
    },
    {
      cause: "Lower iron from food contributing to a lower haemoglobin",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Nutrient Requirements for Indians",
        year: "2020",
      },
    },
    {
      cause: "Everyday sample handling factors that can raise LDH",
      source: {
        body: "NACB",
        detail: "National Academy of Clinical Biochemistry, Laboratory Medicine Practice Guidelines",
        year: "2011",
      },
    },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "These are broad, non-specific markers that move with many ordinary causes such as a recent illness [NACB]. It is a starting point, not a diagnosis — your doctor works out what it means for you.",
    },
    {
      q: "What does a non-specific pattern mean?",
      a: "It means these values describe a picture rather than pointing to one cause. LDH and ESR rise in many everyday situations, so your doctor uses repeat tests and your history to make sense of them [NACB].",
    },
    {
      q: "Is this a sign of something serious?",
      a: "This pattern shows the shape of the result, not a diagnosis. Your doctor looks at a repeat count, a blood film and your history together before drawing any conclusion [NACB].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want a repeat full blood count with a blood film and iron studies, and to review your symptoms, to understand what is behind the pattern [NACB].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-alp-high-ggt-normal-transaminases",
  patternName: "a cholestatic pattern",
  params: [
    { label: "Alkaline Phosphatase (ALP)", direction: "high", paramSlug: "alkaline-phosphatase-alp" },
    { label: "GGT", direction: "high", paramSlug: "ggt" },
    { label: "ALT (SGPT)", direction: "normal", paramSlug: "alt-sgpt" },
    { label: "AST (SGOT)", direction: "normal", paramSlug: "ast-sgot" },
  ],
  primaryKeyword: "high ALP GGT normal ALT AST",
  whyTogether: "a doctor reads ALP together with GGT because GGT helps show whether a raised ALP is coming from the liver, and the transaminases are read alongside them to see the shape of the result",
  source: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  nextTests: "repeat liver function tests and a liver ultrasound, with a review of medicines and your history",
  nextTestsSource: {
    body: "AASLD",
    detail: "American Association for the Study of Liver Diseases, Practice Guidance",
    year: "2023",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why ALP and GGT are raised while the transaminases are normal, which depends on medicines, imaging and your history.",
  relatedPanelSlug: "liver",
  comfortNote: "Seeing liver-related values flagged together can feel worrying. This pattern has several everyday explanations, and repeat testing usually helps your doctor clarify the picture.",
  commonCauses: [
    {
      cause: "Some common medicines raising ALP and GGT",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
    {
      cause: "Regular alcohol intake raising GGT",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
    {
      cause: "Everyday fatty-liver-related changes affecting these enzymes",
      source: {
        body: "AASLD",
        detail: "American Association for the Study of Liver Diseases, Practice Guidance",
        year: "2023",
      },
    },
  ],
  foodHubSlug: "omega-3-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This pattern has several everyday explanations such as medicines or alcohol [AASLD]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Why are ALP and GGT read together?",
      a: "Because GGT helps show whether a raised ALP is coming from the liver rather than elsewhere, your doctor reads them side by side [AASLD].",
    },
    {
      q: "Does this mean something is blocking my liver?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at repeat tests, an ultrasound and your history together before drawing any conclusion [AASLD].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat liver function tests and consider an ultrasound, and review your medicines, to understand what is behind the pattern [AASLD].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "low-vitamin-d-low-calcium-high-alp",
  patternName: "a disordered-bone-metabolism pattern",
  params: [
    { label: "Vitamin D (25-OH)", direction: "low", paramSlug: "vitamin-d-25-oh" },
    { label: "Calcium", direction: "low", paramSlug: "calcium" },
    { label: "Alkaline Phosphatase (ALP)", direction: "high", paramSlug: "alkaline-phosphatase-alp" },
  ],
  primaryKeyword: "low vitamin D low calcium high ALP",
  whyTogether: "a doctor reads vitamin D, calcium and ALP together because these results reflect how the body handles bone minerals and are looked at side by side to see the shape of the result",
  source: {
    body: "Endocrine Society",
    detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
    year: "2011",
  },
  nextTests: "repeat vitamin D, calcium and ALP, with a review of diet, sunlight and any symptoms",
  nextTestsSource: {
    body: "Endocrine Society",
    detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
    year: "2011",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. It cannot on its own tell you why the values are shifted, which depends on diet, sunlight, absorption, growth and your history.",
  relatedPanelSlug: "vitamins",
  comfortNote: "Seeing three related values flagged together can feel worrying. Low vitamin D is very commonly seen in Indian reports, and this pattern frequently has straightforward, addressable reasons.",
  commonCauses: [
    {
      cause: "Limited sunlight exposure from indoor routines or covering up",
      source: {
        body: "Endocrine Society",
        detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
        year: "2011",
      },
    },
    {
      cause: "Lower vitamin D and calcium from an everyday diet",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Nutrient Requirements for Indians",
        year: "2020",
      },
    },
    {
      cause: "Naturally higher ALP during growth, pregnancy or breastfeeding",
      source: {
        body: "Endocrine Society",
        detail: "Endocrine Society, Clinical Practice Guideline on vitamin D",
        year: "2011",
      },
    },
  ],
  foodHubSlug: "vitamin-d-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This pattern frequently has straightforward reasons such as limited sunlight or lower dietary intake [Endocrine Society]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Why is ALP read with vitamin D and calcium?",
      a: "Because ALP relates to how bone minerals are handled, your doctor reads it alongside vitamin D and calcium to see the fuller shape of the result [Endocrine Society].",
    },
    {
      q: "Should I take vitamin D or calcium on my own?",
      a: "It is best not to before the cause and the right approach are known. Your doctor confirms what is going on first and advises on any steps that suit you.",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat vitamin D, calcium and ALP and review your diet, sunlight and any symptoms, to understand what is behind the pattern [Endocrine Society].",
    },
  ],
  lastReviewed: "2026-09-14",
},
{
  slug: "high-ferritin-high-triglycerides-high-ldl",
  patternName: "a raised-ferritin-with-lipids pattern",
  params: [
    { label: "Ferritin", direction: "high", paramSlug: "ferritin" },
    { label: "Triglycerides", direction: "high", paramSlug: "triglycerides" },
    { label: "LDL Cholesterol", direction: "high", paramSlug: "ldl-cholesterol" },
  ],
  primaryKeyword: "high ferritin high triglycerides high LDL",
  whyTogether: "a doctor reads ferritin alongside the lipid values because these results can move together, so they are looked at side by side to see the shape of the result",
  source: {
    body: "American Heart Association",
    detail: "American Heart Association, scientific statement on cardiovascular risk factors",
    year: "2021",
  },
  nextTests: "a repeat lipid profile, repeat ferritin with inflammation markers, and a review of weight, alcohol and diet",
  nextTestsSource: {
    body: "American Heart Association",
    detail: "American Heart Association, scientific statement on cardiovascular risk factors",
    year: "2021",
  },
  cannotDetermine: "This combination describes the shape of the result, not its cause. Ferritin also rises with everyday inflammation, so this cannot on its own tell you why the values are raised, which depends on repeat testing, weight, alcohol, diet and your history.",
  relatedPanelSlug: "lipid",
  comfortNote: "Seeing ferritin and lipid values flagged together can feel worrying. Ferritin often rises with ordinary factors such as recent inflammation, and repeat testing usually helps your doctor clarify the picture.",
  commonCauses: [
    {
      cause: "Everyday inflammation, such as after a recent illness, raising ferritin",
      source: {
        body: "American Heart Association",
        detail: "American Heart Association, scientific statement on cardiovascular risk factors",
        year: "2021",
      },
    },
    {
      cause: "Carrying extra weight, especially around the middle",
      source: {
        body: "American Heart Association",
        detail: "American Heart Association, scientific statement on cardiovascular risk factors",
        year: "2021",
      },
    },
    {
      cause: "Everyday diet patterns high in saturated fat or refined carbohydrates",
      source: {
        body: "ICMR-NIN",
        detail: "Indian Council of Medical Research – National Institute of Nutrition, Dietary Guidelines for Indians",
        year: "2024",
      },
    },
  ],
  foodHubSlug: "omega-3-rich-foods",
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
    {
      q: "Should I be worried about these results?",
      a: "This pattern often relates to everyday factors, and ferritin in particular rises with ordinary inflammation [American Heart Association]. It is a starting point, not a diagnosis — your doctor works out the cause.",
    },
    {
      q: "Why might ferritin be raised here?",
      a: "Ferritin goes up with everyday inflammation as well as with iron stores, so a raised value on its own is not specific. Your doctor may repeat it with inflammation markers to make sense of it [American Heart Association].",
    },
    {
      q: "Does this mean I have heart disease?",
      a: "No. This pattern shows the shape of the result, not a diagnosis. Your doctor looks at repeat tests, your overall risk and your history together before drawing any conclusion [American Heart Association].",
    },
    {
      q: "What happens next?",
      a: "Your doctor may want to repeat the lipid profile and ferritin with inflammation markers, and review weight, alcohol and diet, to understand what is behind the pattern [American Heart Association].",
    },
  ],
  lastReviewed: "2026-09-14",
},

  // ---- NIGHT5 Task 28 — 3 bridge pattern pages ----
{
  slug: "pcos-markers",
  patternName: "a PCOS marker pattern",
  params: [
   {
    label: "LH",
    direction: "high",
    paramSlug: "lh",
   },
   {
    label: "FSH",
    direction: "normal",
    paramSlug: "fsh",
   },
   {
    label: "Total Testosterone",
    direction: "high",
    paramSlug: "total-testosterone",
   },
  ],
  primaryKeyword: "PCOS marker",
  whyTogether:
   "a doctor reads LH alongside FSH and testosterone together, because the balance between these hormones — an LH that sits higher than FSH with a raised androgen — is one recognised shape of result, not a single value on its own",
  source: {
   body: "American Society for Reproductive Medicine",
   detail:
    "American Society for Reproductive Medicine, evaluation of androgen excess and ovulatory dysfunction",
   year: "2018",
  },
  nextTests:
   "a pelvic ultrasound and a review of your cycle history",
  nextTestsSource: {
   body: "American Society for Reproductive Medicine",
   detail:
    "American Society for Reproductive Medicine, guidance on assessing ovulatory dysfunction",
   year: "2018",
  },
  cannotDetermine:
   "Blood markers alone cannot confirm PCOS. The Rotterdam criteria require at least two of three findings — irregular ovulation, elevated androgens, and polycystic ovaries on ultrasound. An elevated androgen together with an LH:FSH ratio is one criterion, not a complete picture, so this pattern describes the shape of the result and not its cause.",
  relatedPanelSlug: "hormones",
  relatedConditionSlug: "pcos",
  comfortNote:
   "Seeing hormone values flagged together can feel unsettling. This is a commonly seen pattern, and it has several possible explanations — PCOS is only one of them, and this result is a starting point for a conversation with your doctor, never a conclusion.",
  commonCauses: [
   {
    cause:
     "Normal variation between individuals and across the menstrual cycle, since these hormones shift naturally through the month",
    source: {
     body: "American Society for Reproductive Medicine",
     detail:
      "American Society for Reproductive Medicine, on cyclical variation in reproductive hormones",
     year: "2018",
    },
   },
   {
    cause:
     "Ordinary ovarian function that produces a higher LH relative to FSH without any underlying condition",
    source: {
     body: "Endocrine Society",
     detail:
      "Endocrine Society clinical practice guideline on androgen excess",
     year: "2018",
    },
   },
   {
    cause:
     "Adrenal sources of androgens, which can raise testosterone independently of the ovaries",
    source: {
     body: "Endocrine Society",
     detail:
      "Endocrine Society clinical practice guideline on evaluating androgen excess",
     year: "2018",
    },
   },
   {
    cause:
     "Thyroid or prolactin differences, which can affect the balance of these hormones and are checked separately",
    source: {
     body: "Endocrine Society",
     detail:
      "Endocrine Society guidance on the workup of menstrual and androgen concerns",
     year: "2018",
    },
   },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
   {
    q: "Does this pattern mean I have PCOS?",
    a: "No. Blood markers on their own cannot confirm PCOS — the Rotterdam criteria need at least two of three findings, including an ultrasound and a picture of your cycles [American Society for Reproductive Medicine]. This is one criterion, not a diagnosis, and your doctor puts it together with the rest.",
   },
   {
    q: "Why are LH and FSH read together?",
    a: "The balance between them matters more than either value alone — an LH that sits higher than FSH is one recognised shape of result, but it is only meaningful alongside your androgen level, cycle history and an ultrasound [American Society for Reproductive Medicine].",
   },
   {
    q: "Could there be another explanation for a raised testosterone?",
    a: "Yes. Androgens can come from the adrenal glands as well as the ovaries, and there is also normal variation between people, so a single raised value has several possible explanations that your doctor works through [Endocrine Society].",
   },
   {
    q: "What happens next?",
    a: "Your doctor may suggest a pelvic ultrasound and a review of your cycle history to understand what is behind the pattern [American Society for Reproductive Medicine]. These are steps to gather more information, not treatment.",
   },
   {
    q: "Should I start any treatment based on this result?",
    a: "No. This pattern is a starting point, not a diagnosis, so the sensible next step is understanding the cause with your doctor rather than acting on the numbers alone [Endocrine Society].",
   },
  ],
  lastReviewed: "2026-09-14",
 },
 {
  slug: "thyroid-antibody",
  patternName: "a thyroid-antibody pattern",
  params: [
   {
    label: "Anti-TPO Antibody",
    direction: "high",
    paramSlug: "anti-tpo-antibody",
   },
   {
    label: "TSH",
    direction: "normal",
    paramSlug: "tsh",
   },
  ],
  primaryKeyword: "thyroid antibody",
  whyTogether:
   "a doctor reads thyroid antibodies alongside the TSH, because the antibodies describe an immune process while the TSH shows how the thyroid is currently working — the two answer different questions and are read side by side",
  source: {
   body: "ATA",
   detail:
    "American Thyroid Association guidelines on thyroid antibodies and autoimmune thyroid disease",
   year: "2016",
  },
  nextTests:
   "periodic TSH monitoring over time",
  nextTestsSource: {
   body: "ATA",
   detail:
    "American Thyroid Association guidance on monitoring thyroid function",
   year: "2016",
  },
  cannotDetermine:
   "Antibodies present with a normal TSH cannot say whether or when thyroid function will change. That question can only be answered by monitoring over time, so this pattern describes the shape of the result and not what will happen next.",
  relatedPanelSlug: "thyroid",
  relatedConditionSlug: "thyroid-disorders",
  comfortNote:
   "Having thyroid antibodies does not mean your thyroid is currently malfunctioning. Many people with positive antibodies have normal thyroid function for years. Antibodies indicate an autoimmune process — the body producing antibodies against thyroid tissue — while a normal TSH shows the thyroid is working within its usual range for now. Over time, doctors watch the TSH to see whether that picture stays steady.",
  commonCauses: [
   {
    cause:
     "A common and often stable autoimmune tendency, since positive thyroid antibodies are frequently found in people whose thyroid keeps working normally",
    source: {
     body: "ATA",
     detail:
      "American Thyroid Association, on the prevalence of thyroid antibodies in the general population",
     year: "2016",
    },
   },
   {
    cause:
     "A family or personal history of autoimmune conditions, which is a recognised reason antibodies may be present",
    source: {
     body: "ATA",
     detail:
      "American Thyroid Association guidance on autoimmune thyroid disease",
     year: "2016",
    },
   },
   {
    cause:
     "An earlier immune response that has left antibodies detectable while thyroid function remains within its usual range",
    source: {
     body: "ATA",
     detail:
      "American Thyroid Association, on antibody positivity with normal thyroid function",
     year: "2016",
    },
   },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
   {
    q: "Do thyroid antibodies mean my thyroid is not working?",
    a: "No. Antibodies point to an autoimmune process, but many people with positive antibodies keep normal thyroid function for years, which is why a normal TSH alongside them is reassuring [ATA].",
   },
   {
    q: "What is the difference between the antibodies and the TSH?",
    a: "They answer different questions: the antibodies describe an immune process, while the TSH shows how the thyroid is currently working [ATA]. That is why a doctor reads them together rather than either one alone.",
   },
   {
    q: "Will my thyroid definitely change over time?",
    a: "Not necessarily. Antibodies present with a normal TSH cannot say whether or when function will change — only monitoring over time can show that, so this is watched rather than predicted [ATA].",
   },
   {
    q: "What do doctors do about this pattern?",
    a: "They typically keep an eye on it with periodic TSH monitoring, so any change is noticed early [ATA]. This is observation to gather information, not treatment.",
   },
   {
    q: "Should I be worried about these results?",
    a: "This is a commonly seen pattern, and positive antibodies with a normal TSH often stay stable for a long time [ATA]. It is a reason to monitor, not a diagnosis, and your doctor guides what fits you.",
   },
  ],
  lastReviewed: "2026-09-14",
 },
 {
  slug: "anaemia-subtypes",
  patternName: "an anaemia-subtype pattern",
  params: [
   {
    label: "Hemoglobin",
    direction: "low",
    paramSlug: "hemoglobin",
   },
   {
    label: "MCV",
    direction: "low",
    paramSlug: "mcv",
   },
  ],
  primaryKeyword: "anaemia subtype MCV",
  whyTogether:
   "a doctor reads the haemoglobin together with the MCV, because the red-cell size sorts a low haemoglobin into subtypes — small cells, normal-sized cells, or large cells — and that sorting points to which investigations come next",
  source: {
   body: "British Society for Haematology",
   detail:
    "British Society for Haematology guidelines on the investigation of anaemia",
   year: "2021",
  },
  nextTests:
   "iron studies, and vitamin B12 and folate levels",
  nextTestsSource: {
   body: "British Society for Haematology",
   detail:
    "British Society for Haematology guidance on investigating the cause of anaemia",
   year: "2021",
  },
  cannotDetermine:
   "MCV sorts anaemia by red-cell size but not by its cause. Confirming why the cells are the size they are needs iron studies, vitamin B12 and folate, and your history, so this pattern describes the shape of the result and not its cause.",
  relatedPanelSlug: "cbc",
  relatedConditionSlug: "anaemia",
  comfortNote:
   "Seeing a low haemoglobin with a red-cell size flagged can feel worrying. The MCV is helpful because it groups a low haemoglobin into subtypes — microcytic with small cells (low MCV, often related to iron), normocytic with normal-sized cells, and macrocytic with large cells (high MCV, often related to vitamin B12 or folate). Each subtype simply points to a different next investigative step, and this is a very commonly seen pattern with straightforward things to check.",
  commonCauses: [
   {
    cause:
     "Lower iron availability, the most common reason for small cells (a low MCV) with a low haemoglobin",
    source: {
     body: "British Society for Haematology",
     detail:
      "British Society for Haematology guidelines on iron deficiency and microcytic anaemia",
     year: "2021",
    },
   },
   {
    cause:
     "Increased iron needs during pregnancy or growth, which can shift red cells towards the small end",
    source: {
     body: "WHO",
     detail:
      "WHO, Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity",
     year: "2011",
    },
   },
   {
    cause:
     "Lower vitamin B12 or folate, a common reason for large cells (a high MCV) that is checked with the same next tests",
    source: {
     body: "British Society for Haematology",
     detail:
      "British Society for Haematology guidelines on the investigation of macrocytosis",
     year: "2021",
    },
   },
  ],
  faqs: [
      { q: "Should I be worried about these results?", a: "Seeing flagged results can feel worrying, but this is a commonly seen pattern and usually has ordinary, addressable causes. It is a starting point, not a diagnosis — your doctor works out the cause." },
   {
    q: "What does the MCV tell my doctor?",
    a: "It sorts a low haemoglobin by red-cell size into subtypes — microcytic (small cells), normocytic (normal-sized), and macrocytic (large cells) — which points to the next investigations, but it does not by itself give the cause [British Society for Haematology].",
   },
   {
    q: "Does a low MCV mean I am iron deficient?",
    a: "Not on its own. Small cells with a low haemoglobin are often related to iron, but that has to be confirmed with iron studies rather than assumed from the size alone [British Society for Haematology].",
   },
   {
    q: "What about the other MCV bands?",
    a: "Normal-sized cells (a normal MCV) and large cells (a high MCV) each suggest different next steps; large cells are often related to vitamin B12 or folate, which is why those are checked [British Society for Haematology].",
   },
   {
    q: "What tests come next?",
    a: "Your doctor may check iron studies along with vitamin B12 and folate, and review your history, to understand what is behind the pattern [British Society for Haematology]. These are steps to find the cause, not treatment.",
   },
   {
    q: "Should I be worried about these results?",
    a: "This is one of the most commonly seen patterns in blood reports, and it usually has ordinary, checkable causes [WHO]. It is a starting point for finding the cause, not a diagnosis.",
   },
  ],
  lastReviewed: "2026-09-14",
 },
  // ---- NIGHT6 Task 6 — 17 new patterns (33 → 50), content/patterns/night6.ts ----
  ...NIGHT6_PATTERNS,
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
