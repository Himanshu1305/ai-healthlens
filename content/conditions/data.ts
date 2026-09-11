/**
 * content/conditions/data.ts — Session 2 Task 3. The /conditions/[slug] cluster:
 * "Blood tests commonly used when evaluating [condition]" — the PRE-TEST intent
 * (which tests a doctor orders and why), complementary to the RESULT-intent
 * /understand/*-tests pages (which each condition page links to — no duplication).
 *
 * DETERMINISTIC and cited. NEVER names a condition as a conclusion: the framing
 * is "commonly used when evaluating", never "tests that confirm", and no page
 * ever says "you have X".
 */
import { filterPublished } from "@/lib/publish";

const LAST_REVIEWED = "2026-09-10";

export interface ConditionTest {
  label: string;
  paramSlug: string;
}

export interface ConditionFaq {
  q: string;
  a: string;
}

export interface ConditionPage {
  slug: string;
  /** Plain label used in the H1 after "evaluating" (e.g. "thyroid disorders"). */
  label: string;
  primaryKeyword: string;
  /** What these tests help a doctor understand — one sentence, cited. */
  helps: string;
  citationBody: string;
  /** The tests commonly ordered, each linked to its parameter page. */
  tests: ConditionTest[];
  /** Explicit limitation — never a diagnosis. */
  cannotDetermine: string;
  /** Related pattern pages (/patterns/[slug]). */
  relatedPatternSlugs: string[];
  /** The /understand/[slug] result-intent counterpart. */
  understandSlug: string;
  faqs: ConditionFaq[];
  lastReviewed: string;
  publishEnv?: "staging" | "production";
}

const T = (label: string, paramSlug: string): ConditionTest => ({ label, paramSlug });

export const CONDITION_PAGES: ConditionPage[] = [
  {
    slug: "diabetes",
    label: "diabetes",
    primaryKeyword: "blood tests for diabetes",
    helps: "show how your body handles sugar now and on average over recent months",
    citationBody: "ADA",
    tests: [
      T("HbA1c", "hba1c"),
      T("Fasting Glucose", "fasting-glucose"),
      T("Postprandial Glucose", "postprandial-glucose"),
      T("C-Peptide", "c-peptide"),
      T("Urine Albumin-Creatinine Ratio", "albumin-creatinine-ratio-acr"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Whether diabetes is present is judged by a doctor using repeat testing, your symptoms and your history — no single value decides it.",
    relatedPatternSlugs: [
      "high-hba1c-normal-fasting-glucose",
      "high-fasting-glucose-normal-hba1c",
      "high-hba1c-high-triglycerides-low-hdl",
    ],
    understandSlug: "diabetes-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating diabetes?", a: "HbA1c and fasting glucose are the most common, often with a post-meal glucose, C-peptide and a urine albumin-creatinine ratio. A doctor chooses which to order based on your situation." },
      { q: "What is the difference between HbA1c and fasting glucose?", a: "Fasting glucose is a single reading after not eating, while HbA1c reflects your average sugar over recent months. Doctors often read both together." },
      { q: "Do these tests confirm diabetes on their own?", a: "No. They are measurements a doctor interprets with repeat testing, your symptoms and your history. No single test confirms a diagnosis." },
      { q: "Do I need to fast for these tests?", a: "Fasting tests require avoiding food and drink except water for several hours. Your lab or doctor will give exact instructions." },
      { q: "What should I do after getting these results?", a: "Share the full report with your doctor, who interprets the values together and advises on any next steps." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "thyroid-disorders",
    label: "thyroid disorders",
    primaryKeyword: "blood tests for thyroid disorders",
    helps: "show the signal the brain sends the thyroid and the hormones the thyroid makes",
    citationBody: "ATA",
    tests: [
      T("TSH", "tsh"),
      T("Free T4 (FT4)", "free-t4-ft4"),
      T("Free T3 (FT3)", "free-t3-ft3"),
      T("Anti-TPO Antibody", "anti-tpo-antibody"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A doctor interprets them together with your symptoms and, where needed, repeat testing — no single value names a thyroid condition.",
    relatedPatternSlugs: [
      "high-tsh-normal-ft4",
      "high-tsh-low-ft4",
      "low-tsh-high-ft4",
      "high-tsh-high-anti-tpo",
    ],
    understandSlug: "thyroid-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating thyroid disorders?", a: "TSH is usually first, often with free T4, free T3 and thyroid antibodies (anti-TPO). A doctor chooses the set based on your situation." },
      { q: "Why is TSH tested first?", a: "TSH is the signal the brain sends the thyroid and is a sensitive early marker, so it is often the starting point before the thyroid hormones are checked." },
      { q: "What does the anti-TPO test add?", a: "It checks for antibodies the immune system can make that interact with thyroid tissue — one more piece of the picture a doctor reviews." },
      { q: "Do these tests confirm a thyroid condition?", a: "No. They are measurements interpreted by a doctor with your symptoms and sometimes repeat testing; no single value is a diagnosis." },
      { q: "Do I need to fast before a thyroid test?", a: "Fasting rules vary by lab and whether other tests are ordered. Check with your testing centre or doctor." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "anaemia",
    label: "anaemia",
    primaryKeyword: "blood tests for anaemia",
    helps: "show the blood count, the size of the red cells and the body's iron and vitamin stores",
    citationBody: "WHO",
    tests: [
      T("Hemoglobin", "hemoglobin"),
      T("Ferritin", "ferritin"),
      T("Serum Iron", "serum-iron"),
      T("TIBC", "tibc"),
      T("Vitamin B12", "vitamin-b12"),
      T("Folate", "folate"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A doctor interprets the count alongside the iron studies, B12 and folate and your history — no single value explains the cause.",
    relatedPatternSlugs: [
      "low-hemoglobin-low-mcv",
      "low-hemoglobin-high-mcv",
      "low-hemoglobin-normal-mcv",
      "low-hemoglobin-high-rdw",
      "low-ferritin-low-serum-iron-high-tibc",
      "low-ferritin-normal-hemoglobin",
    ],
    understandSlug: "anaemia-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating anaemia?", a: "A complete blood count (including haemoglobin and the red-cell size), plus iron studies such as ferritin, serum iron and TIBC, and often vitamin B12 and folate." },
      { q: "Why are iron studies and vitamins checked together?", a: "A low count can accompany more than one cause, so a doctor reads the blood count together with iron stores and these vitamins to see the fuller picture." },
      { q: "Does a low haemoglobin on its own explain the cause?", a: "No. It is a starting point. The cause is judged by a doctor using the red-cell size, iron studies, vitamins and your history." },
      { q: "Do I need to fast for these tests?", a: "A blood count does not usually need fasting, but some iron tests are done in the morning. Your lab will advise." },
      { q: "What should I do with these results?", a: "Take the full report to your doctor, who interprets the group together and advises on next steps." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "pcos",
    label: "PCOS (polycystic ovary syndrome)",
    primaryKeyword: "blood tests for PCOS",
    helps: "show reproductive hormones and markers of how the body handles sugar",
    citationBody: "RSSDI",
    tests: [
      T("LH", "lh"),
      T("FSH", "fsh"),
      T("Total Testosterone", "total-testosterone"),
      T("Prolactin", "prolactin"),
      T("Fasting Insulin", "fasting-insulin"),
      T("HbA1c", "hba1c"),
    ],
    cannotDetermine:
      "These tests are measurements only. PCOS is not diagnosed from a blood test — a doctor or specialist evaluates it using your history, examination, ultrasound where appropriate and agreed clinical criteria. This page never says anyone has PCOS.",
    relatedPatternSlugs: ["high-hba1c-high-triglycerides-low-hdl"],
    understandSlug: "pcos-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating PCOS?", a: "A doctor may order reproductive hormones such as LH, FSH, testosterone and prolactin, along with markers of sugar handling like fasting insulin and HbA1c. The choice depends on your situation." },
      { q: "Can a blood test confirm PCOS?", a: "No. No blood test diagnoses PCOS. A doctor or specialist evaluates it using your history, an examination, an ultrasound where appropriate and agreed clinical criteria." },
      { q: "Why are sugar-handling markers checked?", a: "Because how the body handles sugar is one part a doctor may review when evaluating PCOS, these markers are sometimes ordered alongside the hormones." },
      { q: "Do I need to take these tests on a particular day?", a: "Some reproductive hormones are timed to the menstrual cycle. Your doctor or lab will advise on timing and any fasting." },
      { q: "What should I do with these results?", a: "Share the full report with a doctor or specialist, who interprets them in full clinical context — never from the numbers alone." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "fatty-liver",
    label: "fatty liver",
    primaryKeyword: "blood tests for fatty liver",
    helps: "show the liver enzymes and proteins that reflect how the liver is working",
    citationBody: "AASLD",
    tests: [
      T("ALT (SGPT)", "alt-sgpt"),
      T("AST (SGOT)", "ast-sgot"),
      T("GGT", "ggt"),
      T("Alkaline Phosphatase (ALP)", "alkaline-phosphatase-alp"),
      T("Total Bilirubin", "total-bilirubin"),
      T("Albumin", "albumin"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A doctor interprets the enzymes and proteins together with imaging, your history and sometimes further tests — the blood tests alone do not confirm fatty liver.",
    relatedPatternSlugs: ["high-alt-high-ggt", "high-alt-high-ast-high-bilirubin", "high-alp-high-ggt"],
    understandSlug: "fatty-liver-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating fatty liver?", a: "Liver enzymes (ALT, AST, GGT, ALP), bilirubin and albumin are commonly ordered as a group. A doctor chooses which based on your situation." },
      { q: "Why are the liver enzymes read as a group?", a: "Each enzyme describes a different aspect of liver function; together they show the shape of the result more clearly than any one alone." },
      { q: "Do these tests confirm fatty liver?", a: "No. They are measurements a doctor interprets with imaging (such as an ultrasound) and your history; the blood tests alone do not confirm it." },
      { q: "Do I need to fast for liver tests?", a: "Liver tests do not always need fasting, but if ordered with sugar or lipid tests, fasting may be required. Your lab will advise." },
      { q: "What should I do with these results?", a: "Take the full report to your doctor, who interprets the group together with any imaging and your history." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "kidney-disease",
    label: "kidney disease",
    primaryKeyword: "blood tests for kidney disease",
    helps: "show how well the kidneys are filtering and clearing waste from the blood",
    citationBody: "KDIGO",
    tests: [
      T("Creatinine", "creatinine"),
      T("eGFR", "egfr"),
      T("Urea", "urea"),
      T("Urine Albumin-Creatinine Ratio", "albumin-creatinine-ratio-acr"),
      T("Sodium", "sodium"),
      T("Potassium", "potassium"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Kidney function is judged over time by a doctor using repeat testing, the urine test and your history — a single reading does not confirm kidney disease.",
    relatedPatternSlugs: ["normal-creatinine-low-egfr", "high-creatinine-low-egfr"],
    understandSlug: "kidney-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating kidney disease?", a: "Creatinine and the calculated eGFR, often with urea, a urine albumin-creatinine ratio and electrolytes such as sodium and potassium. A doctor chooses the set for your situation." },
      { q: "What is eGFR and how does it relate to creatinine?", a: "eGFR is an estimate of kidney filtration calculated from creatinine together with age and sex, so the two are read together." },
      { q: "Does one result confirm kidney disease?", a: "No. A single reading reflects one moment; kidney function is judged over time with repeat testing and the urine test." },
      { q: "Do I need to fast for kidney tests?", a: "Kidney tests do not usually need fasting, but follow any instructions from your lab, especially if other tests are ordered." },
      { q: "What should I do with these results?", a: "Share the full report with your doctor, who interprets the values together and advises on any repeat testing." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "heart-health",
    label: "heart health",
    primaryKeyword: "blood tests for heart health",
    helps: "show the fats in your blood and markers linked to long-term cardiovascular risk",
    citationBody: "NCEP ATP III",
    tests: [
      T("LDL Cholesterol", "ldl-cholesterol"),
      T("HDL Cholesterol", "hdl-cholesterol"),
      T("Triglycerides", "triglycerides"),
      T("hs-CRP", "hs-crp"),
      T("Fasting Glucose", "fasting-glucose"),
      T("HbA1c", "hba1c"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. Overall cardiovascular risk is judged by a doctor using these values together with blood pressure, family history and lifestyle — no single value decides it.",
    relatedPatternSlugs: ["high-ldl-high-triglycerides-low-hdl", "high-hba1c-high-triglycerides-low-hdl"],
    understandSlug: "heart-health-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating heart health?", a: "A lipid profile (LDL, HDL and triglycerides), sometimes with hs-CRP, and sugar markers such as fasting glucose and HbA1c. A doctor chooses which to order for you." },
      { q: "Why are sugar markers checked for heart health?", a: "Sugar handling and lipids often relate, so a doctor may review them together as part of a fuller picture of cardiovascular risk." },
      { q: "Do these tests confirm heart disease?", a: "No. They are measurements a doctor weighs with blood pressure, family history and lifestyle; no single value confirms a diagnosis." },
      { q: "Do I need to fast for a lipid profile?", a: "Many labs ask you to fast for a lipid profile, especially for triglycerides. Follow your lab's instructions." },
      { q: "What should I do with these results?", a: "Take the full report to your doctor, who interprets the values together with your other risk factors." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
  {
    slug: "vitamin-deficiency",
    label: "a vitamin deficiency",
    primaryKeyword: "blood tests for vitamin deficiency",
    helps: "show the levels of key vitamins and the body's iron stores",
    citationBody: "ICMR-NIN",
    tests: [
      T("Vitamin D (25-OH)", "vitamin-d-25-oh"),
      T("Vitamin B12", "vitamin-b12"),
      T("Folate", "folate"),
      T("Ferritin", "ferritin"),
      T("Serum Iron", "serum-iron"),
    ],
    cannotDetermine:
      "These tests are measurements, not a diagnosis. A doctor interprets the levels together with your diet, symptoms and history — a single value does not on its own explain the cause.",
    relatedPatternSlugs: ["low-hemoglobin-high-mcv", "low-ferritin-normal-hemoglobin"],
    understandSlug: "vitamin-deficiency-tests",
    faqs: [
      { q: "Which blood tests are commonly used when evaluating a vitamin deficiency?", a: "Vitamin D and vitamin B12 are among the most common, often with folate and iron stores such as ferritin and serum iron. A doctor chooses which to order." },
      { q: "Why are iron stores checked alongside vitamins?", a: "Tiredness and similar symptoms can relate to either vitamins or iron, so a doctor may review them together to see the fuller picture." },
      { q: "Does a low vitamin level explain the cause?", a: "Not on its own. A doctor interprets a level together with your diet, symptoms and history before drawing any conclusion." },
      { q: "Do I need to fast for these tests?", a: "Most vitamin tests do not need fasting, but follow your lab's instructions, especially if other tests are ordered." },
      { q: "What should I do with these results?", a: "Share the full report with your doctor, who interprets the levels together and advises on next steps." },
    ],
    lastReviewed: LAST_REVIEWED,
  },
];

export function publishedConditionPages(): ConditionPage[] {
  return filterPublished(CONDITION_PAGES);
}

const BY_SLUG = new Map(CONDITION_PAGES.map((p) => [p.slug, p]));
export function getConditionPage(slug: string): ConditionPage | null {
  return BY_SLUG.get(slug) ?? null;
}

export const ALL_CONDITION_SLUGS: string[] = CONDITION_PAGES.map((p) => p.slug);

// --- Derived display fields (uniform, SEO-safe) ------------------------------

export function conditionH1(p: ConditionPage): string {
  return `Blood tests commonly used when evaluating ${p.label}`;
}

export function conditionTitle(p: ConditionPage): string {
  const short = p.slug === "pcos" ? "PCOS" : p.label;
  const t = `Blood tests for ${short}`;
  return t.length <= 60 ? t : t.slice(0, 60);
}

export function conditionMeta(p: ConditionPage): string {
  const base = `The blood tests commonly used when evaluating ${p.label}: which tests a doctor may order, why they are read together, and what they can and cannot tell you on their own.`;
  let out = base.replace(/\s+/g, " ").trim();
  if (out.length > 155) out = out.slice(0, 154).replace(/[\s,;:]+\S*$/, "").trim() + "…";
  if (out.length < 120) out = `${out} Educational only — not a diagnosis.`.slice(0, 155);
  return out;
}

export function conditionAnswer(p: ConditionPage): string {
  return `These are the blood tests a doctor commonly uses when evaluating ${p.label}. Together they ${p.helps} [${p.citationBody}]. They are ordered to inform a doctor's assessment — read alongside your symptoms, history and examination — and never to confirm a condition on their own.`;
}
