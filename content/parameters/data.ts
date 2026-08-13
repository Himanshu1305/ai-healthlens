/**
 * content/parameters/data.ts — parameter page content as TypeScript (Workers
 * rule: no filesystem reads). One entry per canonical parameter in the catalog.
 *
 * Content quality rules: factual, cited, informational — never diagnostic.
 * Slugs are derived from the catalog so they always match /parameters/[slug].
 * No brand name in the content (brand comes from lib/brand.ts in the chrome).
 */
import { slugifyParameter } from "@/lib/parameters/catalog";

export interface ParameterPageContent {
  canonical: string;
  slug: string;
  group: string;
  title: string;
  metaDescription: string;
  keywords: string[];
  whatItIs: string;
  whyItMatters: string;
  normalRange: { india: string; global: string; note: string };
  highMeans: string;
  lowMeans: string;
  questionsForDoctor: string[];
  relatedArticleSlugs: string[];
  citation: string;
}

const RANGE_NOTE =
  "Ranges may vary by lab equipment and method — always read the range printed on your own report.";

type Raw = Omit<ParameterPageContent, "slug">;

const RAW: Raw[] = [
  // ---- Complete Blood Count ------------------------------------------------
  {
    canonical: "Hemoglobin",
    group: "Complete Blood Count (CBC)",
    title: "Hemoglobin — What It Means in Your Blood Test",
    metaDescription:
      "Hemoglobin carries oxygen in your blood. Learn what it measures, normal ranges in India, and what high or low hemoglobin may suggest.",
    keywords: ["hemoglobin blood test", "hemoglobin normal range", "low hemoglobin meaning"],
    whatItIs:
      "Hemoglobin is the protein in red blood cells that carries oxygen from your lungs to the rest of your body.",
    whyItMatters:
      "It is a core measure of whether your blood is carrying enough oxygen, and a common first check for anemia.",
    normalRange: {
      india: "Men ~13–17 g/dL, women ~12–15 g/dL",
      global: "Men ~13.5–17.5 g/dL, women ~12–15.5 g/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can reflect dehydration or other factors and is worth discussing with your doctor in context.",
    lowMeans:
      "A low value may point toward anemia, which has many possible causes; your doctor can help find the reason.",
    questionsForDoctor: [
      "Is my hemoglobin low enough to look into further?",
      "Could my diet or an iron deficiency be involved?",
      "Should this be rechecked, and when?",
    ],
    relatedArticleSlugs: ["how-to-read-your-blood-test-report"],
    citation: "[WHO, 2011]",
  },
  {
    canonical: "RBC",
    group: "Complete Blood Count (CBC)",
    title: "RBC (Red Blood Cell Count) — What It Means",
    metaDescription:
      "Your RBC count measures how many red blood cells you have. Learn what it means, typical ranges, and what high or low values may suggest.",
    keywords: ["RBC count blood test", "red blood cell count normal range", "low RBC meaning"],
    whatItIs:
      "The red blood cell (RBC) count measures how many red cells are in a set volume of blood.",
    whyItMatters:
      "Red cells carry oxygen, so the count is read alongside hemoglobin to understand oxygen-carrying capacity.",
    normalRange: {
      india: "Men ~4.5–5.9 million/µL, women ~4.1–5.1 million/µL",
      global: "Men ~4.7–6.1 million/µL, women ~4.2–5.4 million/µL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high count can have several causes, including dehydration; it is interpreted with the rest of your CBC.",
    lowMeans:
      "A low count is often seen with anemia and is usually reviewed together with hemoglobin.",
    questionsForDoctor: [
      "Does my RBC count fit with my hemoglobin result?",
      "Do any of my other CBC values need attention?",
      "Should I have a follow-up test?",
    ],
    relatedArticleSlugs: ["how-to-read-your-blood-test-report"],
    citation: "[WHO, 2011]",
  },
  {
    canonical: "WBC",
    group: "Complete Blood Count (CBC)",
    title: "WBC (White Blood Cell Count) — What It Means",
    metaDescription:
      "Your WBC count reflects your immune cells. Learn what it measures, the typical range, and what high or low white cell counts may suggest.",
    keywords: ["WBC count blood test", "white blood cell count normal range", "high WBC meaning"],
    whatItIs:
      "The white blood cell (WBC) count measures the immune-system cells that help your body respond to infection and inflammation.",
    whyItMatters:
      "Changes in the count can reflect how your body is responding to an infection, inflammation, or other processes.",
    normalRange: {
      india: "~4,000–11,000 cells/µL",
      global: "~4,000–11,000 cells/µL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high count can accompany infection, inflammation, or stress and is read alongside your symptoms.",
    lowMeans:
      "A low count has several possible causes and is best interpreted by your doctor with the full picture.",
    questionsForDoctor: [
      "Could a recent infection explain this result?",
      "Does the differential (cell types) show anything notable?",
      "Should this be repeated?",
    ],
    relatedArticleSlugs: ["how-to-read-your-blood-test-report"],
    citation: "[WHO, 2011]",
  },
  {
    canonical: "Platelet Count",
    group: "Complete Blood Count (CBC)",
    title: "Platelet Count — What It Means in Your Blood Test",
    metaDescription:
      "Platelets help your blood clot. Learn what the platelet count measures, the typical range, and what high or low values may suggest.",
    keywords: ["platelet count blood test", "platelet count normal range", "low platelet meaning"],
    whatItIs:
      "Platelets are small cell fragments that help your blood clot; the count measures how many you have.",
    whyItMatters:
      "The count helps your doctor understand your blood's ability to clot and stop bleeding.",
    normalRange: {
      india: "~150,000–410,000 /µL",
      global: "~150,000–450,000 /µL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high count can occur temporarily after infection or inflammation and is interpreted in context.",
    lowMeans:
      "A low count has many possible causes; your doctor considers it alongside symptoms and other results.",
    questionsForDoctor: [
      "Is my platelet count a concern given the rest of my CBC?",
      "Could any medication affect this?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: ["how-to-read-your-blood-test-report"],
    citation: "[WHO, 2011]",
  },

  // ---- Lipid profile -------------------------------------------------------
  {
    canonical: "Total Cholesterol",
    group: "Lipid profile",
    title: "Total Cholesterol — What It Means in Your Blood Test",
    metaDescription:
      "Total cholesterol sums the cholesterol in your blood. Learn what it means, desirable ranges, and what a high value may suggest.",
    keywords: ["total cholesterol blood test", "total cholesterol normal range", "high cholesterol meaning"],
    whatItIs:
      "Total cholesterol is the combined amount of cholesterol carried in your blood, including LDL and HDL.",
    whyItMatters:
      "It gives a broad snapshot of your lipid status, though LDL and HDL individually tell a more complete story.",
    normalRange: {
      india: "Desirable: less than 200 mg/dL",
      global: "Desirable: less than 200 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value is a signal to look at your full lipid profile and overall cardiovascular risk with your doctor.",
    lowMeans:
      "A low total cholesterol is uncommon and is interpreted with your other lipid values.",
    questionsForDoctor: [
      "How do my LDL and HDL break down within this total?",
      "What is my overall cardiovascular risk?",
      "Which changes would help most?",
    ],
    relatedArticleSlugs: ["what-does-ldl-cholesterol-mean"],
    citation: "[Lipid Association of India, 2020]",
  },
  {
    canonical: "LDL Cholesterol",
    group: "Lipid profile",
    title: "LDL Cholesterol — What It Means in Your Blood Test",
    metaDescription:
      "LDL is the “bad” cholesterol linked to heart risk. Learn what it means, optimal ranges in India, and what a high LDL may suggest.",
    keywords: ["LDL cholesterol blood test", "LDL normal range India", "high LDL meaning"],
    whatItIs:
      "LDL (low-density lipoprotein) carries cholesterol to your cells; excess LDL can build up in artery walls.",
    whyItMatters:
      "LDL is one of the clearest markers of long-term cardiovascular risk, which is why it gets so much attention.",
    normalRange: {
      india: "Optimal: less than 100 mg/dL (stricter targets for higher-risk people)",
      global: "Optimal: less than 100 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high LDL is a signal worth understanding, interpreted alongside your total risk — not a diagnosis on its own.",
    lowMeans:
      "A low LDL is generally considered favorable and is reviewed with your other lipid values.",
    questionsForDoctor: [
      "Given my overall risk, what LDL target is right for me?",
      "Should this be rechecked, and when?",
      "Which lifestyle changes would make the biggest difference?",
    ],
    relatedArticleSlugs: ["what-does-ldl-cholesterol-mean"],
    citation: "[Lipid Association of India, 2020]",
  },
  {
    canonical: "HDL Cholesterol",
    group: "Lipid profile",
    title: "HDL Cholesterol — What It Means in Your Blood Test",
    metaDescription:
      "HDL is the “good” cholesterol. Learn what it means, healthy ranges, and what a low HDL value may suggest for your heart health.",
    keywords: ["HDL cholesterol blood test", "HDL normal range", "low HDL meaning"],
    whatItIs:
      "HDL (high-density lipoprotein) helps carry cholesterol away from the arteries back to the liver.",
    whyItMatters:
      "Higher HDL is generally protective, so unlike LDL, a higher value is usually the more favorable direction.",
    normalRange: {
      india: "At least 40 mg/dL (men), 50 mg/dL (women)",
      global: "At least 40 mg/dL (men), 50 mg/dL (women)",
      note: RANGE_NOTE,
    },
    highMeans:
      "A higher HDL is usually considered favorable and is read alongside the rest of your lipid profile.",
    lowMeans:
      "A low HDL may be discussed as part of your overall cardiovascular risk with your doctor.",
    questionsForDoctor: [
      "Is my HDL in a healthy range for me?",
      "How does it affect my overall risk picture?",
      "Would more activity help raise it?",
    ],
    relatedArticleSlugs: ["what-does-ldl-cholesterol-mean"],
    citation: "[AHA/ACC, 2018]",
  },
  {
    canonical: "Triglycerides",
    group: "Lipid profile",
    title: "Triglycerides — What They Mean in Your Blood Test",
    metaDescription:
      "Triglycerides are a type of fat in your blood. Learn what they mean, the normal range, and what a high value may suggest.",
    keywords: ["triglycerides blood test", "triglycerides normal range", "high triglycerides meaning"],
    whatItIs:
      "Triglycerides are the most common type of fat in your body, carried in the blood and stored for energy.",
    whyItMatters:
      "Elevated triglycerides are part of your cardiovascular risk picture and often relate to diet and lifestyle.",
    normalRange: {
      india: "Normal: less than 150 mg/dL",
      global: "Normal: less than 150 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value is often linked to diet, alcohol, and activity, and is discussed alongside your other lipids.",
    lowMeans:
      "A low value is usually not a concern and is interpreted with the full lipid profile.",
    questionsForDoctor: [
      "Was I fasting correctly before this test?",
      "How do my triglycerides affect my overall risk?",
      "Which dietary changes would help most?",
    ],
    relatedArticleSlugs: ["what-does-ldl-cholesterol-mean"],
    citation: "[AHA/ACC, 2018]",
  },

  // ---- Diabetes ------------------------------------------------------------
  {
    canonical: "Fasting Glucose",
    group: "Diabetes",
    title: "Fasting Glucose — What It Means in Your Blood Test",
    metaDescription:
      "Fasting glucose measures blood sugar after not eating. Learn what it means, normal ranges, and what a high value may suggest.",
    keywords: ["fasting glucose blood test", "fasting blood sugar normal range", "high fasting glucose meaning"],
    whatItIs:
      "Fasting glucose is your blood sugar level measured after not eating for several hours, usually overnight.",
    whyItMatters:
      "It is a common check of how your body manages blood sugar and is used alongside HbA1c.",
    normalRange: {
      india: "Normal: 70–99 mg/dL; 100–125 mg/dL is an intermediate range",
      global: "Normal: 70–99 mg/dL; 100–125 mg/dL is an intermediate range",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high fasting glucose is a signal to discuss your blood-sugar patterns and overall risk with your doctor.",
    lowMeans:
      "A low value can relate to fasting, medication, or other factors and is interpreted with your symptoms.",
    questionsForDoctor: [
      "Did I fast correctly before this test?",
      "Should this be confirmed with a repeat test or HbA1c?",
      "What everyday changes would help my blood sugar?",
    ],
    relatedArticleSlugs: [],
    citation: "[ICMR, 2018]",
  },
  {
    canonical: "HbA1c",
    group: "Diabetes",
    title: "HbA1c — What It Means in Your Blood Test",
    metaDescription:
      "HbA1c reflects your average blood sugar over months. Learn what it means, the reference ranges, and what a high value may suggest.",
    keywords: ["HbA1c blood test", "HbA1c normal range", "high HbA1c meaning"],
    whatItIs:
      "HbA1c reflects your average blood sugar over roughly the past two to three months.",
    whyItMatters:
      "Because it averages over time, it complements a single fasting-glucose snapshot when reviewing blood-sugar control.",
    normalRange: {
      india: "Normal: below 5.7%; 5.7–6.4% is an intermediate range",
      global: "Normal: below 5.7%; 5.7–6.4% is an intermediate range",
      note: RANGE_NOTE,
    },
    highMeans:
      "A higher HbA1c suggests higher average blood sugar and is a prompt to discuss next steps with your doctor.",
    lowMeans:
      "A low HbA1c is usually not a concern on its own and is interpreted with your other results.",
    questionsForDoctor: [
      "What does my HbA1c mean alongside my fasting glucose?",
      "How often should I recheck it?",
      "Which changes would most improve it?",
    ],
    relatedArticleSlugs: [],
    citation: "[ICMR, 2018]",
  },

  // ---- Thyroid -------------------------------------------------------------
  {
    canonical: "TSH",
    group: "Thyroid",
    title: "TSH — What It Means in Your Blood Test",
    metaDescription:
      "TSH is the most common thyroid check. Learn what it measures, the normal range, and what high or low TSH may suggest.",
    keywords: ["TSH blood test", "TSH normal range", "high TSH low TSH meaning"],
    whatItIs:
      "TSH (thyroid-stimulating hormone) is a signal from the pituitary gland that regulates the thyroid.",
    whyItMatters:
      "It is a sensitive first check of thyroid function and is usually the initial thyroid test ordered.",
    normalRange: {
      india: "~0.4–4.0 mIU/L (varies by age and pregnancy)",
      global: "~0.4–4.0 mIU/L (varies by age and pregnancy)",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high TSH may point toward an underactive thyroid and is usually reviewed with free T4 and your symptoms.",
    lowMeans:
      "A low TSH may point toward an overactive thyroid and is interpreted alongside other thyroid tests.",
    questionsForDoctor: [
      "Do I need a free T4 test alongside this?",
      "Should a borderline TSH be repeated?",
      "Could any medication be affecting it?",
    ],
    relatedArticleSlugs: ["understanding-your-thyroid-test-tsh"],
    citation: "[American Thyroid Association, 2014]",
  },

  // ---- Vitamins ------------------------------------------------------------
  {
    canonical: "Vitamin D (25-OH)",
    group: "Vitamins",
    title: "Vitamin D (25-OH) — What It Means in Your Blood Test",
    metaDescription:
      "Vitamin D (25-OH) is the standard vitamin D test. Learn what it means, the ranges, and why low vitamin D is common in India.",
    keywords: ["vitamin d blood test", "vitamin d normal range", "low vitamin d meaning"],
    whatItIs:
      "The 25-hydroxyvitamin D test is the standard way to measure your vitamin D level.",
    whyItMatters:
      "Vitamin D supports bone health and other functions, and low levels are very common in India.",
    normalRange: {
      india: "Sufficient: 30 ng/mL or above; below 20 ng/mL is often labeled deficient",
      global: "Sufficient: 30 ng/mL or above; below 20 ng/mL is often labeled deficient",
      note: RANGE_NOTE,
    },
    highMeans:
      "Very high levels are uncommon and usually relate to high-dose supplements; discuss any high value with your doctor.",
    lowMeans:
      "A low value is common and correctable; your doctor can consider your diet, sun exposure, and symptoms.",
    questionsForDoctor: [
      "Is my vitamin D low enough to act on?",
      "Would a supplement help, and at what dose?",
      "When should I recheck it?",
    ],
    relatedArticleSlugs: ["why-is-vitamin-d-low-in-indians"],
    citation: "[Endocrine Society, 2011]",
  },
  {
    canonical: "Vitamin B12",
    group: "Vitamins",
    title: "Vitamin B12 — What It Means in Your Blood Test",
    metaDescription:
      "Vitamin B12 supports nerves and blood cells. Learn what the test means, the normal range, and what a low B12 value may suggest.",
    keywords: ["vitamin b12 blood test", "b12 normal range", "low b12 meaning"],
    whatItIs:
      "Vitamin B12 is essential for healthy nerves and red blood cells; the test measures how much is in your blood.",
    whyItMatters:
      "B12 deficiency is common, especially with vegetarian diets that are widespread in India.",
    normalRange: {
      india: "~200–900 pg/mL",
      global: "~200–900 pg/mL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value often reflects supplements and is usually not a concern; discuss it with your doctor if unexpected.",
    lowMeans:
      "A low value may relate to diet or absorption and is worth discussing, as it can affect nerves and blood cells.",
    questionsForDoctor: [
      "Could my diet explain a low B12?",
      "Do I need a supplement or further tests?",
      "When should this be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[Indian J Endocrinol Metab, 2018]",
  },

  // ---- Kidney function -----------------------------------------------------
  {
    canonical: "Creatinine",
    group: "Kidney function",
    title: "Creatinine — What It Means in Your Blood Test",
    metaDescription:
      "Creatinine is a marker of kidney function. Learn what it means, the typical ranges, and what a high value may suggest.",
    keywords: ["creatinine blood test", "creatinine normal range", "high creatinine meaning"],
    whatItIs:
      "Creatinine is a waste product from muscle activity that healthy kidneys filter out of the blood.",
    whyItMatters:
      "Because the kidneys clear it, the blood level is a common marker of how well the kidneys are filtering.",
    normalRange: {
      india: "Men ~0.7–1.3 mg/dL, women ~0.6–1.1 mg/dL",
      global: "Men ~0.7–1.3 mg/dL, women ~0.6–1.1 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can reflect reduced kidney filtering, dehydration, or muscle mass and is discussed in context.",
    lowMeans:
      "A low value is usually not a concern and can relate to lower muscle mass.",
    questionsForDoctor: [
      "What is my eGFR alongside this creatinine?",
      "Could hydration or my muscle mass have affected it?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[KDIGO, 2012]",
  },
  {
    canonical: "Urea",
    group: "Kidney function",
    title: "Blood Urea — What It Means in Your Blood Test",
    metaDescription:
      "Blood urea is a kidney and hydration marker. Learn what it means, the typical range, and what a high value may suggest.",
    keywords: ["blood urea test", "urea normal range", "high urea meaning"],
    whatItIs:
      "Urea is a waste product from protein breakdown that the kidneys remove from the blood.",
    whyItMatters:
      "It is read alongside creatinine to understand kidney function and hydration.",
    normalRange: {
      india: "~15–40 mg/dL",
      global: "~15–40 mg/dL (BUN ~7–20 mg/dL)",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can reflect dehydration, a high-protein diet, or reduced kidney filtering; context matters.",
    lowMeans:
      "A low value is usually not a concern and can relate to diet or hydration.",
    questionsForDoctor: [
      "Does my urea fit with my creatinine and eGFR?",
      "Could hydration or diet explain it?",
      "Should it be repeated?",
    ],
    relatedArticleSlugs: [],
    citation: "[KDIGO, 2012]",
  },
  {
    canonical: "Uric Acid",
    group: "Kidney function",
    title: "Uric Acid — What It Means in Your Blood Test",
    metaDescription:
      "Uric acid relates to gout and metabolism. Learn what it means, the typical ranges, and what a high value may suggest.",
    keywords: ["uric acid blood test", "uric acid normal range", "high uric acid meaning"],
    whatItIs:
      "Uric acid is a waste product formed as the body breaks down purines from food and cells.",
    whyItMatters:
      "Elevated levels are associated with gout and are sometimes part of a broader metabolic picture.",
    normalRange: {
      india: "Men ~3.4–7.0 mg/dL, women ~2.4–6.0 mg/dL",
      global: "Men ~3.4–7.0 mg/dL, women ~2.4–6.0 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value is linked to gout and diet and is discussed with your doctor, especially if you have joint symptoms.",
    lowMeans:
      "A low value is usually not a concern and is interpreted with your other results.",
    questionsForDoctor: [
      "Could this be related to joint symptoms I've had?",
      "Which dietary changes would help?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[American College of Rheumatology, 2020]",
  },

  // ---- Electrolytes --------------------------------------------------------
  {
    canonical: "Sodium",
    group: "Electrolytes",
    title: "Sodium — What It Means in Your Blood Test",
    metaDescription:
      "Sodium is a key electrolyte for fluid balance. Learn what it means, the normal range, and what high or low values may suggest.",
    keywords: ["sodium blood test", "sodium normal range", "low sodium meaning"],
    whatItIs:
      "Sodium is an electrolyte that helps control the balance of fluids in and around your cells.",
    whyItMatters:
      "It is central to hydration and nerve and muscle function, so it is a routine part of many panels.",
    normalRange: {
      india: "~135–145 mEq/L",
      global: "~135–145 mmol/L",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value often relates to hydration and is interpreted alongside your other electrolytes.",
    lowMeans:
      "A low value has several possible causes and is reviewed with your symptoms and medications.",
    questionsForDoctor: [
      "Could hydration or a medication explain this?",
      "Do my other electrolytes look balanced?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[WHO, 2021]",
  },
  {
    canonical: "Potassium",
    group: "Electrolytes",
    title: "Potassium — What It Means in Your Blood Test",
    metaDescription:
      "Potassium supports heart and muscle function. Learn what it means, the normal range, and what high or low values may suggest.",
    keywords: ["potassium blood test", "potassium normal range", "high potassium meaning"],
    whatItIs:
      "Potassium is an electrolyte essential for nerve signals and normal heart and muscle function.",
    whyItMatters:
      "Because it affects the heart, potassium is an important routine measurement.",
    normalRange: {
      india: "~3.5–5.1 mEq/L",
      global: "~3.5–5.1 mmol/L",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value is reviewed carefully because potassium affects the heart; your doctor interprets it with your history.",
    lowMeans:
      "A low value can relate to fluid loss or medications and is discussed with your symptoms.",
    questionsForDoctor: [
      "Could any of my medications affect potassium?",
      "Does this need a repeat test to confirm?",
      "Are there symptoms I should watch for?",
    ],
    relatedArticleSlugs: [],
    citation: "[WHO, 2021]",
  },
  {
    canonical: "Calcium",
    group: "Electrolytes",
    title: "Calcium — What It Means in Your Blood Test",
    metaDescription:
      "Blood calcium supports bones, nerves, and muscles. Learn what it means, the normal range, and what high or low values may suggest.",
    keywords: ["calcium blood test", "calcium normal range", "high calcium meaning"],
    whatItIs:
      "Calcium in the blood supports bones, nerve signaling, muscle function, and clotting.",
    whyItMatters:
      "Blood calcium is tightly regulated, so values outside the range are worth understanding with your doctor.",
    normalRange: {
      india: "~8.5–10.5 mg/dL",
      global: "~8.5–10.5 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value is interpreted alongside other tests, as several factors can raise blood calcium.",
    lowMeans:
      "A low value can relate to vitamin D, diet, or other factors and is discussed in context.",
    questionsForDoctor: [
      "Should this be confirmed with a repeat or albumin-corrected calcium?",
      "Could my vitamin D level be involved?",
      "Do any other results explain it?",
    ],
    relatedArticleSlugs: ["why-is-vitamin-d-low-in-indians"],
    citation: "[WHO, 2021]",
  },

  // ---- Liver function ------------------------------------------------------
  {
    canonical: "ALT (SGPT)",
    group: "Liver function",
    title: "ALT (SGPT) — What It Means in Your Blood Test",
    metaDescription:
      "ALT (SGPT) is a liver enzyme. Learn what it means, the typical range, and what a high value may suggest about liver health.",
    keywords: ["ALT SGPT blood test", "SGPT normal range", "high SGPT meaning"],
    whatItIs:
      "ALT (also called SGPT) is an enzyme found mainly in the liver; it appears in the blood when liver cells are stressed.",
    whyItMatters:
      "It is a common marker in liver function tests and helps flag when the liver may need a closer look.",
    normalRange: {
      india: "~7–40 U/L",
      global: "~7–40 U/L",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can relate to fatty liver, alcohol, medications, or infections and is discussed with your doctor.",
    lowMeans:
      "A low value is usually not a concern and is interpreted with the rest of the panel.",
    questionsForDoctor: [
      "Could fatty liver or a medication explain this?",
      "Do my AST and other liver tests agree?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[AASLD, 2017]",
  },
  {
    canonical: "AST (SGOT)",
    group: "Liver function",
    title: "AST (SGOT) — What It Means in Your Blood Test",
    metaDescription:
      "AST (SGOT) is a liver and muscle enzyme. Learn what it means, the typical range, and what a high value may suggest.",
    keywords: ["AST SGOT blood test", "SGOT normal range", "high SGOT meaning"],
    whatItIs:
      "AST (also called SGOT) is an enzyme found in the liver and other tissues, including muscle.",
    whyItMatters:
      "It is read alongside ALT in liver function tests, and the ratio between them can be informative.",
    normalRange: {
      india: "~8–40 U/L",
      global: "~8–40 U/L",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can relate to the liver or, at times, muscle; your doctor interprets it with ALT and your history.",
    lowMeans:
      "A low value is usually not a concern and is read with the rest of the panel.",
    questionsForDoctor: [
      "How does my AST compare with my ALT?",
      "Could recent exercise or a medication have affected it?",
      "Should it be repeated?",
    ],
    relatedArticleSlugs: [],
    citation: "[AASLD, 2017]",
  },
  {
    canonical: "Total Bilirubin",
    group: "Liver function",
    title: "Total Bilirubin — What It Means in Your Blood Test",
    metaDescription:
      "Total bilirubin relates to the liver and red blood cells. Learn what it means, the normal range, and what a high value may suggest.",
    keywords: ["total bilirubin blood test", "bilirubin normal range", "high bilirubin meaning"],
    whatItIs:
      "Bilirubin is a yellow substance made when red blood cells break down; the liver processes and clears it.",
    whyItMatters:
      "Total bilirubin helps assess liver function and how red blood cells are being processed.",
    normalRange: {
      india: "~0.3–1.2 mg/dL",
      global: "~0.3–1.2 mg/dL",
      note: RANGE_NOTE,
    },
    highMeans:
      "A high value can relate to the liver or red-cell breakdown and is interpreted with the rest of your liver panel.",
    lowMeans:
      "A low value is usually not a concern.",
    questionsForDoctor: [
      "Do my other liver tests agree with this?",
      "Could a harmless inherited pattern (like Gilbert's) explain a mild rise?",
      "Should it be rechecked?",
    ],
    relatedArticleSlugs: [],
    citation: "[AASLD, 2017]",
  },
];

export const PARAMETER_PAGES: ParameterPageContent[] = RAW.map((r) => ({
  ...r,
  slug: slugifyParameter(r.canonical),
}));

const BY_SLUG = new Map(PARAMETER_PAGES.map((p) => [p.slug, p]));
const BY_CANONICAL = new Map(PARAMETER_PAGES.map((p) => [p.canonical, p]));

export function getParameterPage(slug: string): ParameterPageContent | null {
  return BY_SLUG.get(slug) ?? null;
}

export function getParameterPageByCanonical(
  canonical: string,
): ParameterPageContent | null {
  return BY_CANONICAL.get(canonical) ?? null;
}

/** Ordered groups for the index page. */
export const PARAMETER_GROUPS: string[] = [
  "Complete Blood Count (CBC)",
  "Lipid profile",
  "Diabetes",
  "Thyroid",
  "Vitamins",
  "Kidney function",
  "Electrolytes",
  "Liver function",
];
