/**
 * content/blog/microalbumin.ts — Blog article: microalbumin urine test (ACR)
 * Target keyword: microalbumin urine test (US ~1,900/mo, KD 15 — Semrush, Jan 2027)
 * Timed for World Kidney Day, 11 March 2027.
 *
 * Categories are KDIGO 2012 (A1 <30, A2 30–300, A3 >300 mg/g). Copy rules:
 * no medicine names or doses, no self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const MICROALBUMIN_ARTICLE: BlogArticle = {
  slug: "microalbumin-urine-test",
  title: "Microalbumin Urine Test: What Under 30, 30–300 and Over 300 Mean",
  h1: "Microalbumin Urine Test: What Your ACR Number Means",
  metaDescription:
    "Urine albumin-to-creatinine ratio (ACR) under 30 mg/g is normal; 30–300 is moderately increased. Why one high result is not enough, and what can raise it for a day.",
  primaryKeyword: "microalbumin urine test",
  secondaryKeywords: [
    "urine albumin creatinine ratio",
    "ACR test",
    "microalbumin normal range",
    "microalbumin high",
    "UACR",
    "microalbuminuria",
    "albumin in urine",
  ],
  publishDate: "2027-01-02",
  lastReviewed: "2027-01-02",
  lede:
    "A microalbumin test measures small amounts of albumin, a protein, leaking into urine. Labs report it as the albumin-to-creatinine ratio (ACR): under 30 mg/g is normal, 30–300 mg/g is moderately increased, and over 300 mg/g is severely increased. One high reading isn't enough to go on — at least two of three tests over three to six months need to be high.",
  parameter: {
    href: "/parameters/albumin-creatinine-ratio-acr",
    label: "See the full Albumin-Creatinine Ratio (ACR) reference page",
  },
  medicalTest: {
    name: "Urine albumin-to-creatinine ratio (microalbumin)",
    alternateName: ["Microalbumin", "UACR", "ACR", "Urine microalbumin"],
    specialty: "Nephrology",
  },
  sections: [
    {
      h2: "What 'microalbumin' means",
      body: `Albumin is the main protein in your blood. Healthy kidneys keep almost all of it in the blood, so only a trace reaches the urine. When the kidney's filters are under strain, more albumin slips through — often years before any blood test like creatinine or eGFR changes.

"Micro" refers to amounts too small for an ordinary urine dipstick to pick up. The lab measures albumin and creatinine in the same sample and divides one by the other. That ratio corrects for how concentrated or dilute your urine is, so a single spot sample is enough.`,
    },
    {
      h2: "The three categories",
      body: `Most labs and guidelines (KDIGO) use these bands:

| ACR (mg/g) | ACR (mg/mmol) | Category |
|---|---|---|
| Under 30 | Under 3 | A1 — normal to mildly increased |
| 30–300 | 3–30 | A2 — moderately increased (the old name was "microalbuminuria") |
| Over 300 | Over 30 | A3 — severely increased |

If your report uses mg/mmol (common in the UK, Europe and parts of India), divide the mg/g figure by about 9 to compare.`,
    },
    {
      h2: "Why one high result isn't enough",
      body: `Albumin in urine changes a lot from day to day. Guidelines ask for **two of three** samples to be high, collected over **three to six months**, before calling it persistent.

Things that can raise it for a day or two:
- Hard exercise in the previous 24 hours
- Fever or any acute illness
- A urinary tract infection
- Very high blood sugar or very high blood pressure on the day
- Menstrual blood in the sample

If any of these applied, your doctor will usually wait and repeat the test.`,
    },
    {
      h2: "Who gets this test, and how often",
      body: `The American Diabetes Association recommends checking urine ACR and eGFR **at least once a year** for everyone with type 2 diabetes, and for people with type 1 diabetes from five years after diagnosis. It is also commonly checked in people with high blood pressure or a family history of kidney disease.

ACR and eGFR are read together: eGFR shows how well the kidneys filter, and ACR shows whether they are leaking. Each can change while the other stays normal.`,
    },
    {
      h2: "What usually happens after a high result",
      body: `- A **repeat test** in the following weeks or months, with a first-morning sample if possible
- A look at your **eGFR, blood pressure and blood sugar** alongside it
- If it stays high, your doctor will talk about how to protect the kidneys and how often to recheck

A raised ACR is common and is an early signal, which is exactly why it's useful: it gives time to act.`,
    },
  ],
  faqs: [
    {
      q: "What is a normal microalbumin level?",
      a: "An albumin-to-creatinine ratio under 30 mg/g (under 3 mg/mmol) is considered normal to mildly increased.",
    },
    {
      q: "Is 35 mg/g microalbumin bad?",
      a: "It falls in the moderately increased band (30–300 mg/g). On its own it needs repeating: two of three results over three to six months must be high before it counts as persistent.",
    },
    {
      q: "Can exercise raise microalbumin?",
      a: "Yes. Strenuous exercise in the 24 hours before the sample can raise urine albumin for a short time. Avoid hard workouts the day before the test.",
    },
    {
      q: "Is microalbumin the same as urine protein?",
      a: "Not quite. The standard urine protein dipstick only detects larger amounts. The microalbumin (ACR) test measures albumin at much lower levels.",
    },
  ],
  relatedLinks: [
    { label: "Microalbumin", href: "/parameters/microalbumin", note: "reference page with ranges." },
    { label: "eGFR", href: "/parameters/egfr", note: "how well the kidneys filter; read together with ACR." },
    { label: "eGFR calculator", href: "/calculators/egfr", note: "work out eGFR from your creatinine." },
    { label: "Urine protein", href: "/parameters/urine-protein", note: "the dipstick protein test." },
    { label: "Creatinine", href: "/parameters/creatinine", note: "the blood test used to estimate eGFR." },
  ],
  sources: [
    "KDIGO 2012 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney Int Suppl. 2013;3:1–150.",
    "American Diabetes Association. Standards of Care in Diabetes — chronic kidney disease and risk management.",
    "Labcorp test 140285: Albumin/Creatinine Ratio, Random Urine — limitations and interfering factors.",
  ],
};
