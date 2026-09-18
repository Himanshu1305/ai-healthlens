/**
 * content/conditions/night6.ts — NIGHT6 Task 7. Condition pages 20 → 30, same
 * structure as content/conditions/data.ts ("Blood tests commonly used when
 * evaluating X" — pre-test intent, never a conclusion).
 *
 * Five of the ten conditions in the Night-6 spec already had pages (vitamin B12
 * deficiency, NAFLD/MASLD, hypothyroidism, hyperthyroidism, gout); those gain the
 * new `characterisedBy` line (NIGHT6_CHARACTERISED_BY below). The ten NEW pages are
 * the five remaining spec conditions plus five conditions that pair with the
 * Night-6 pattern pages (hypercalcaemia, hyponatraemia, hyperkalaemia,
 * eosinophilia, low testosterone).
 *
 * Every page describes the condition in general ("This condition is
 * characterised by …") and never says "you have". T2-clean. Cited.
 */
import type { ConditionPage } from "@/content/conditions/data";

const REVIEWED = "2026-09-18";

export const NIGHT6_CONDITIONS: ConditionPage[] = [
  {
    slug: "anaemia-of-chronic-disease",
    label: "anaemia of chronic disease (anaemia of inflammation)",
    primaryKeyword: "blood tests for anaemia of chronic disease",
    helps: "show the blood count, the size of the red cells, the body's iron stores and how much inflammation is present",
    citationBody: "British Society for Haematology",
    characterisedBy:
      "a lower haemoglobin that develops alongside long-running inflammation, in which iron is held in storage rather than used to make red cells — so ferritin is often normal or raised even though less iron reaches the blood",
    tests: [
      { label: "Hemoglobin", paramSlug: "hemoglobin" },
      { label: "MCV", paramSlug: "mcv" },
      { label: "Ferritin", paramSlug: "ferritin" },
      { label: "Transferrin Saturation", paramSlug: "transferrin-saturation" },
      { label: "CRP", paramSlug: "crp" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A doctor interprets the blood count with iron studies, inflammation markers and your history — no single value confirms this condition or tells it apart from iron deficiency on its own.",
    relatedPatternSlugs: ["low-hemoglobin-normal-mcv", "high-ldh-low-hemoglobin-high-esr", "low-albumin-high-crp-low-total-protein"],
    understandSlug: "anaemia-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating anaemia of chronic disease?", a: "A blood count with haemoglobin and red-cell size, iron studies such as ferritin and transferrin saturation, and an inflammation marker such as CRP. A doctor chooses which to order." },
      { q: "Why is ferritin read differently when inflammation is present?", a: "Ferritin rises with inflammation, so a normal ferritin does not always mean iron stores are plentiful. A doctor reads it together with CRP and transferrin saturation." },
      { q: "How is this different from iron deficiency?", a: "Both can lower haemoglobin, but the iron studies usually look different. A doctor compares them, and sometimes both are present at the same time." },
      { q: "Can these tests confirm anaemia of chronic disease?", a: "No. They are measurements a doctor interprets with your history and any long-running conditions; no single value names it." },
      { q: "Do I need to fast for these tests?", a: "A blood count does not usually need fasting, but some iron tests are done in the morning. Your lab will advise." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "thalassaemia-trait",
    label: "thalassaemia trait",
    primaryKeyword: "blood tests for thalassaemia trait",
    helps: "show the size and number of the red cells, the iron stores, and the types of haemoglobin present",
    citationBody: "British Society for Haematology",
    characterisedBy:
      "an inherited change in how haemoglobin is made, carried by one gene copy, in which red cells are smaller than usual (a low MCV) while the red-cell count is often normal or high and iron stores are usually normal",
    tests: [
      { label: "Hemoglobin", paramSlug: "hemoglobin" },
      { label: "MCV", paramSlug: "mcv" },
      { label: "MCH", paramSlug: "mch" },
      { label: "RBC", paramSlug: "rbc" },
      { label: "Ferritin", paramSlug: "ferritin" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Small red cells can also come from low iron, so a doctor checks iron stores first; a haemoglobin analysis (HPLC or electrophoresis) is the test used to look at haemoglobin types.",
    relatedPatternSlugs: ["low-hemoglobin-low-mcv", "anaemia-subtypes"],
    understandSlug: "anaemia-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating thalassaemia trait?", a: "A blood count with red-cell size (MCV and MCH) and red-cell count, ferritin to check iron, and then a haemoglobin analysis such as HPLC. A doctor chooses the order." },
      { q: "Why is iron checked first?", a: "Low iron also makes red cells small, so a doctor usually rules iron in or out before looking at haemoglobin types." },
      { q: "Is thalassaemia trait common in India?", a: "Yes, carrier rates are notable in many Indian communities, which is why doctors and antenatal clinics often check for it [ICMR]." },
      { q: "Why might family members be tested too?", a: "It is inherited, so doctors sometimes suggest testing partners or relatives, especially when planning a pregnancy." },
      { q: "Can a blood count alone confirm thalassaemia trait?", a: "No. The blood count can point a doctor towards further testing, but the haemoglobin analysis and a doctor's review are needed." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "folate-deficiency",
    label: "a folate deficiency",
    primaryKeyword: "blood tests for folate deficiency",
    helps: "show the folate and vitamin B12 levels alongside the blood count and the size of the red cells",
    citationBody: "British Society for Haematology",
    characterisedBy:
      "a low level of folate (vitamin B9), which the body needs to make new cells; red cells may become larger than usual (a high MCV) because they cannot divide normally",
    tests: [
      { label: "Folate", paramSlug: "folate" },
      { label: "Vitamin B12", paramSlug: "vitamin-b12" },
      { label: "MCV", paramSlug: "mcv" },
      { label: "Hemoglobin", paramSlug: "hemoglobin" },
      { label: "Homocysteine", paramSlug: "homocysteine" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Folate levels can change with recent meals, so a doctor reads them with B12, the blood count, your diet and history — a single value does not confirm a deficiency.",
    relatedPatternSlugs: ["low-hemoglobin-high-mcv", "high-homocysteine-low-b12-low-folate"],
    understandSlug: "folate",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating a folate deficiency?", a: "Folate and vitamin B12 are usually checked together, often with a blood count including haemoglobin and MCV, and sometimes homocysteine." },
      { q: "Why is B12 checked alongside folate?", a: "The two vitamins work together and can produce similar blood-count changes, so a doctor reviews both before drawing conclusions." },
      { q: "Can a recent meal affect the folate result?", a: "Yes. Serum folate reflects recent intake, which is one reason a doctor reads it with the other tests and your diet." },
      { q: "Can these tests confirm a folate deficiency?", a: "No. A doctor interprets the level together with B12, the blood count, your diet and history before drawing any conclusion." },
      { q: "Do I need to fast for these tests?", a: "Some labs prefer a fasting sample for folate. Follow the instructions from your lab or doctor." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "hyperprolactinaemia",
    label: "hyperprolactinaemia (high prolactin)",
    primaryKeyword: "blood tests for high prolactin",
    helps: "show the prolactin level, the hormones that drive the menstrual cycle and fertility, and whether the thyroid is involved",
    citationBody: "Endocrine Society",
    characterisedBy:
      "a raised level of prolactin, the hormone that supports breast milk production, which can quieten the hormone signals that drive the menstrual cycle and fertility",
    tests: [
      { label: "Prolactin", paramSlug: "prolactin" },
      { label: "TSH", paramSlug: "tsh" },
      { label: "LH", paramSlug: "lh" },
      { label: "FSH", paramSlug: "fsh" },
      { label: "Beta-hCG", paramSlug: "beta-hcg" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Prolactin rises with stress, sleep, pregnancy and some medicines, so a doctor repeats a raised result and reviews your history before drawing conclusions.",
    relatedPatternSlugs: ["high-prolactin-low-lh", "high-tsh-high-prolactin"],
    understandSlug: "pcos-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating high prolactin?", a: "Prolactin itself, usually repeated, with thyroid tests, LH and FSH, and a pregnancy test where relevant. A doctor chooses which to order." },
      { q: "Why is the thyroid checked?", a: "An underactive thyroid can raise prolactin, so doctors usually check thyroid function before looking further [Endocrine Society]." },
      { q: "Why is a pregnancy test sometimes included?", a: "Prolactin rises naturally in pregnancy, so doctors often check pregnancy status first where relevant." },
      { q: "Can one prolactin result confirm this condition?", a: "No. Prolactin varies with stress, sleep and medicines, so a doctor repeats it and reviews the wider picture." },
      { q: "How should I prepare for a prolactin test?", a: "Many labs prefer a calm morning sample, avoiding strenuous exercise beforehand. Follow your lab's instructions." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "osteoporosis-osteopenia",
    label: "osteoporosis or osteopenia",
    primaryKeyword: "blood tests for osteoporosis",
    helps: "show calcium, vitamin D, parathyroid hormone and bone-activity markers that can affect bone strength",
    citationBody: "Endocrine Society",
    characterisedBy:
      "bones that are less dense than expected for age — osteopenia describes a milder reduction and osteoporosis a greater one — measured with a bone density (DEXA) scan rather than a blood test",
    tests: [
      { label: "Calcium", paramSlug: "calcium" },
      { label: "Vitamin D (25-OH)", paramSlug: "vitamin-d-25-oh" },
      { label: "Parathyroid Hormone (PTH)", paramSlug: "parathyroid-hormone-pth" },
      { label: "Alkaline Phosphatase (ALP)", paramSlug: "alkaline-phosphatase-alp" },
      { label: "Phosphorus", paramSlug: "phosphorus" },
      { label: "TSH", paramSlug: "tsh" },
    ],
    cannotDetermine:
      "These blood tests cannot measure bone density. A DEXA scan measures bone density; the blood tests help a doctor look for factors that affect bone, such as low vitamin D or a hormone imbalance.",
    relatedPatternSlugs: ["high-alp-low-vitamin-d-low-calcium-high-pth", "low-vitamin-d-low-calcium-high-alp", "low-vitamin-d-low-calcium"],
    understandSlug: "calcium",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating osteoporosis or osteopenia?", a: "Calcium, vitamin D, PTH, ALP, phosphorus and often thyroid and kidney tests — to look for factors that affect bone. A doctor chooses which to order." },
      { q: "Can a blood test measure bone density?", a: "No. Bone density is measured with a DEXA scan. Blood tests help a doctor look for things that can affect bone health." },
      { q: "Why is vitamin D checked?", a: "Vitamin D helps the body absorb calcium, so low vitamin D is one of the common factors a doctor looks for [Endocrine Society]." },
      { q: "Why is the thyroid checked?", a: "Thyroid hormone levels can affect bone turnover, so doctors often include a thyroid test when reviewing bone health." },
      { q: "Do I need to fast for these tests?", a: "Some bone-related tests are best taken fasting in the morning. Follow the instructions from your lab or doctor." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "hypercalcaemia",
    label: "hypercalcaemia (high calcium)",
    primaryKeyword: "blood tests for high calcium",
    helps: "show the calcium level, the parathyroid hormone that controls it, vitamin D and kidney function",
    citationBody: "NICE",
    characterisedBy:
      "a calcium level in the blood above the lab's range; the parathyroid hormone (PTH) result helps a doctor understand which way the calcium control system is responding",
    tests: [
      { label: "Calcium", paramSlug: "calcium" },
      { label: "Ionised Calcium", paramSlug: "ionised-calcium" },
      { label: "Parathyroid Hormone (PTH)", paramSlug: "parathyroid-hormone-pth" },
      { label: "Vitamin D (25-OH)", paramSlug: "vitamin-d-25-oh" },
      { label: "Albumin", paramSlug: "albumin" },
      { label: "Creatinine", paramSlug: "creatinine" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Calcium changes with albumin, hydration and supplements, so a doctor usually repeats it and reads it with PTH and vitamin D before drawing conclusions.",
    relatedPatternSlugs: ["high-calcium-low-pth"],
    understandSlug: "calcium",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating high calcium?", a: "A repeat calcium (often adjusted for albumin or measured as ionised calcium), PTH, vitamin D and kidney function. A doctor chooses which to order." },
      { q: "Why is PTH measured with calcium?", a: "PTH is the main hormone controlling calcium, so reading them together shows how the control system is responding [NICE]." },
      { q: "Can supplements raise calcium?", a: "Yes. Calcium and vitamin D supplements are a common reason, so bring a list of everything you take." },
      { q: "Can these tests confirm the cause of high calcium?", a: "No. A doctor interprets the results together with repeat tests, your medicines and history." },
      { q: "Do I need to fast for a calcium test?", a: "Fasting is not always needed, but some labs prefer it. Follow the instructions from your lab or doctor." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "hyponatraemia",
    label: "hyponatraemia (low sodium)",
    primaryKeyword: "blood tests for low sodium",
    helps: "show the sodium level, how dilute the blood is and how the kidneys are handling salt and water",
    citationBody: "NICE",
    characterisedBy:
      "a sodium level in the blood below the lab's range, usually because the balance between water and salt in the body has shifted towards too much water",
    tests: [
      { label: "Sodium", paramSlug: "sodium" },
      { label: "Serum Osmolality", paramSlug: "serum-osmolality" },
      { label: "Potassium", paramSlug: "potassium" },
      { label: "Creatinine", paramSlug: "creatinine" },
      { label: "TSH", paramSlug: "tsh" },
      { label: "Cortisol", paramSlug: "cortisol" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Urine sodium and urine osmolality, fluid intake and medicines are usually needed before a doctor can say why sodium is low.",
    relatedPatternSlugs: ["low-sodium-low-osmolality"],
    understandSlug: "sodium",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating low sodium?", a: "Sodium, serum osmolality, potassium and kidney function, often with thyroid and cortisol tests, plus urine sodium and urine osmolality. A doctor chooses which to order." },
      { q: "Why are urine tests often added?", a: "Urine sodium and osmolality show how the kidneys are handling salt and water, which helps a doctor tell the common causes apart [NICE]." },
      { q: "Can medicines lower sodium?", a: "Yes. Some commonly used medicines can, so bring a list of everything you take, and do not stop anything without speaking to your doctor." },
      { q: "Can one sodium result confirm this condition?", a: "No. A doctor usually repeats the test and reviews your fluids, medicines and history." },
      { q: "Do I need to fast for a sodium test?", a: "Usually not, but follow your lab's instructions, especially if other tests are ordered at the same time." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "hyperkalaemia",
    label: "hyperkalaemia (high potassium)",
    primaryKeyword: "blood tests for high potassium",
    helps: "show the potassium level, kidney function and the body's acid balance",
    citationBody: "KDIGO",
    characterisedBy:
      "a potassium level in the blood above the lab's range; because a sample that has been shaken or processed late can also read high, doctors confirm it with a repeat",
    tests: [
      { label: "Potassium", paramSlug: "potassium" },
      { label: "Creatinine", paramSlug: "creatinine" },
      { label: "eGFR", paramSlug: "egfr" },
      { label: "Bicarbonate", paramSlug: "bicarbonate" },
      { label: "Glucose (Fasting)", paramSlug: "fasting-glucose" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A raised potassium can come from the sample itself, so a doctor usually repeats it before drawing conclusions, and reads it with kidney function and your medicines.",
    relatedPatternSlugs: ["high-potassium-low-egfr"],
    understandSlug: "potassium",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating high potassium?", a: "A repeat potassium, kidney function (creatinine and eGFR), bicarbonate and sometimes glucose. A doctor chooses which to order." },
      { q: "Why is a high potassium often repeated?", a: "Potassium can leak from red cells if the sample is shaken or processed late, so a repeat checks whether the rise is real [KDIGO]." },
      { q: "Why is kidney function checked?", a: "The kidneys clear most potassium, so a doctor reads potassium together with kidney function." },
      { q: "Can these tests confirm this condition?", a: "No. A doctor interprets the results with a repeat sample, your medicines and history." },
      { q: "Do I need to fast for a potassium test?", a: "Usually not, but follow your lab's instructions, and avoid clenching your fist repeatedly during the draw." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "eosinophilia",
    label: "eosinophilia (high eosinophils)",
    primaryKeyword: "blood tests for high eosinophils",
    helps: "show the eosinophil percentage and absolute count, and help a doctor look at allergy and parasite-related causes",
    citationBody: "British Society for Haematology",
    characterisedBy:
      "a higher-than-usual number of eosinophils, the white blood cells involved in allergic reactions and in defence against parasites",
    tests: [
      { label: "Eosinophils", paramSlug: "eosinophils" },
      { label: "Absolute Eosinophil Count", paramSlug: "absolute-eosinophil-count" },
      { label: "WBC", paramSlug: "wbc" },
      { label: "ESR", paramSlug: "esr" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Allergies, parasites and some medicines can all raise eosinophils; a doctor uses your history, a total IgE and a stool test to tell them apart.",
    relatedPatternSlugs: ["high-eosinophils-high-absolute-eosinophil-count"],
    understandSlug: "cbc-test",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating high eosinophils?", a: "The eosinophil percentage and absolute count from a blood count, often with a total IgE and a stool test for parasites. A doctor chooses which to order." },
      { q: "Why is the absolute count important?", a: "The percentage depends on the other white cells, so the absolute count confirms whether eosinophils are truly raised [British Society for Haematology]." },
      { q: "Can allergies raise eosinophils?", a: "Yes. Hay fever, asthma and eczema are among the most common reasons for a raised eosinophil count." },
      { q: "Can these tests confirm the cause?", a: "No. A doctor interprets the count with your history, allergies, travel and any follow-up tests." },
      { q: "Do I need to fast for a blood count?", a: "No, a blood count does not usually need fasting. Follow your lab's instructions if other tests are ordered." },
    ],
    lastReviewed: REVIEWED,
  },
  {
    slug: "low-testosterone",
    label: "low testosterone (hypogonadism)",
    primaryKeyword: "blood tests for low testosterone",
    helps: "show the testosterone level, the brain signals that drive it and the protein that carries it",
    citationBody: "Endocrine Society",
    characterisedBy:
      "a testosterone level consistently below the expected range on early-morning tests, together with symptoms; LH and FSH show whether the signal from the brain or the response of the testes is where the change sits",
    tests: [
      { label: "Total Testosterone", paramSlug: "total-testosterone" },
      { label: "Free Testosterone", paramSlug: "free-testosterone" },
      { label: "LH", paramSlug: "lh" },
      { label: "FSH", paramSlug: "fsh" },
      { label: "SHBG", paramSlug: "shbg" },
      { label: "Prolactin", paramSlug: "prolactin" },
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Testosterone varies through the day and with illness and sleep, so guidelines ask for repeat early-morning tests and symptoms before any conclusion.",
    relatedPatternSlugs: ["low-testosterone-high-lh"],
    understandSlug: "annual-health-checkup",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating low testosterone?", a: "Early-morning total testosterone, repeated on a separate day, with LH, FSH, SHBG or free testosterone, and prolactin. A doctor chooses which to order." },
      { q: "Why must the test be early in the morning?", a: "Testosterone is highest in the morning, so guidelines recommend morning samples on two separate days [Endocrine Society]." },
      { q: "What do LH and FSH add?", a: "They are the brain's signals to the testes, so they help a doctor see where a change in testosterone begins." },
      { q: "Can one low result confirm this condition?", a: "No. A single result can dip with illness or poor sleep; a doctor needs repeat results and symptoms." },
      { q: "Do I need to fast for a testosterone test?", a: "Some labs prefer a fasting morning sample. Follow the instructions from your lab or doctor." },
    ],
    lastReviewed: REVIEWED,
  },
];

/**
 * The five Night-6 spec conditions that ALREADY had pages gain the same
 * "This condition is characterised by …" description (merged in data.ts).
 */
export const NIGHT6_CHARACTERISED_BY: Record<string, string> = {
  "vitamin-b12-deficiency":
    "a low level of vitamin B12, which the body needs to make red cells and keep nerves healthy; red cells may become larger than usual (a high MCV)",
  "nafld-masld":
    "extra fat stored in the liver that is not explained by heavy alcohol use, often seen alongside weight around the middle, higher triglycerides and higher blood sugar",
  hypothyroidism:
    "a thyroid gland that makes less thyroid hormone than the body needs, usually seen on blood tests as a raised TSH with a normal or low free T4",
  hyperthyroidism:
    "a thyroid gland that makes more thyroid hormone than the body needs, usually seen on blood tests as a suppressed TSH with raised free T4 or free T3",
  gout:
    "raised uric acid in the blood that can form crystals in a joint and cause sudden, painful swelling; many people with raised uric acid never have a gout attack",
};
