/**
 * content/blog/hba1c.ts — Blog article: HbA1c test explained
 * Target keyword: HbA1c test
 *
 * India focus: ICMR-INDIAB-17 diabetes/prediabetes burden, anaemia and
 * haemoglobin variants that distort HbA1c.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const HBA1C_ARTICLE: BlogArticle = {
  slug: "hba1c-test",
  title: "HbA1c Test: Normal Range, Prediabetes and Diabetes Levels",
  h1: "HbA1c Test: What Your 3-Month Sugar Result Means",
  metaDescription:
    "HbA1c shows your average blood sugar over 2–3 months. Below 5.7% is normal, 5.7–6.4% is prediabetes, and 6.5% or above suggests diabetes. Chart, eAG conversion, and what can make HbA1c wrong.",
  primaryKeyword: "HbA1c test",
  secondaryKeywords: [
    "HbA1c normal range",
    "A1c test",
    "glycated haemoglobin",
    "HbA1c level chart",
    "HbA1c 6.5",
    "prediabetes HbA1c",
    "3 month sugar test",
    "HbA1c to average blood sugar",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "An HbA1c test shows your average blood sugar over the past 2–3 months. A result below 5.7% is normal, 5.7–6.4% is prediabetes, and 6.5% or higher on two tests indicates diabetes. Most adults who already have diabetes aim for an HbA1c below about 7%, but your doctor sets your personal target.",
  parameter: {
    href: "/parameters/hba1c",
    label: "See the full HbA1c reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Glycated haemoglobin (HbA1c) test",
    alternateName: ["HbA1c", "A1c test", "Glycosylated haemoglobin", "Haemoglobin A1c"],
    specialty: "Endocrinology",
  },
  sections: [
    {
      h2: "What is HbA1c?",
      body: `Sugar (glucose) in your blood sticks to haemoglobin, the protein inside red blood cells. The higher your blood sugar has been, the more haemoglobin gets "sugar-coated". This coated haemoglobin is called **glycated haemoglobin**, or **HbA1c**.

Red blood cells live for about 120 days, so HbA1c reflects your average blood sugar over roughly the **last 2–3 months**, weighted towards the most recent weeks. That makes it very different from a fasting or after-meal sugar test, which only shows a single moment.

Indian reports may call it **HbA1c**, **A1c**, **glycosylated haemoglobin**, or simply the **3-month sugar test**.

**Why your doctor orders it:**
- To check for diabetes or prediabetes, especially if you are over 30, overweight, or have a family history
- To track how well diabetes is controlled — usually every 3 months until on target, then every 6 months
- During a routine health package
- Before surgery, if you have diabetes`,
    },
    {
      h2: "What is the normal HbA1c range?",
      body: `The American Diabetes Association (ADA) cut-offs below are used by most Indian labs and doctors:

| HbA1c | Category |
|---|---|
| Below 5.7% | Normal |
| 5.7–6.4% | Prediabetes (higher risk) |
| 6.5% or above | Diabetes (confirmed with a repeat test) |

Some reports also print HbA1c in **mmol/mol** (IFCC units). 5.7% is about 39 mmol/mol, and 6.5% is about 48 mmol/mol.

**One high result is not enough.** A single HbA1c of 6.5% or more is normally confirmed with a second test, or with a high fasting or random sugar, before diabetes is confirmed.

**Targets for people with diabetes.** For many adults with diabetes, guidelines suggest an HbA1c below about **7%**. Your doctor may set a tighter target (for example, if you are young and newly found to have diabetes) or a more relaxed one (for example, in older people or anyone prone to low sugars).`,
    },
    {
      h2: "HbA1c to average blood sugar (eAG) chart",
      body: `Your HbA1c can be converted into an **estimated average glucose (eAG)** — the average blood sugar you would see on a glucometer — using the ADA formula: eAG (mg/dL) = 28.7 × HbA1c − 46.7.

| HbA1c | Average blood sugar (mg/dL) | Average blood sugar (mmol/L) |
|---|---|---|
| 5.0% | 97 | 5.4 |
| 5.7% | 117 | 6.5 |
| 6.0% | 126 | 7.0 |
| 6.5% | 140 | 7.8 |
| 7.0% | 154 | 8.6 |
| 8.0% | 183 | 10.2 |
| 9.0% | 212 | 11.7 |
| 10.0% | 240 | 13.3 |
| 11.0% | 269 | 14.9 |
| 12.0% | 298 | 16.5 |

Every 1% rise in HbA1c means an average blood sugar about 29 mg/dL higher. Use our **A1C calculator** to convert any value in either direction.`,
    },
    {
      h2: "What does a high HbA1c mean?",
      body: `A high HbA1c means your blood sugar has been running high for weeks to months.

**5.7–6.4% (prediabetes):** your body is starting to struggle to control sugar. This stage is common and, importantly, often reversible. Large studies show that weight loss, regular physical activity and diet changes can delay or prevent progression to diabetes.

**6.5% or above:** on a repeat test, this indicates diabetes. The higher the number, the higher the long-term risk of damage to the eyes, kidneys, nerves, heart and blood vessels.

**Above 9–10%:** blood sugar has been very high. Many people at this level mention thirst, passing urine often, weight loss or tiredness to their doctor. This needs prompt medical review.

**Why lower HbA1c matters:** every 1% reduction in HbA1c is linked to a meaningful fall in the risk of eye, kidney and nerve complications. Even moving from 9% to 8% is worthwhile.`,
    },
    {
      h2: "Diabetes and HbA1c in India",
      body: `The **ICMR-INDIAB-17** national study (published 2023) estimated that about **101 million Indians have diabetes** (11.4% of adults) and another **136 million have prediabetes** (15.3%). Many do not know it.

A few India-specific points matter when reading your HbA1c:

**1. Diabetes starts younger.** Indians tend to develop diabetes about a decade earlier than people of European descent, often at a lower body weight. Testing from your 30s is sensible, especially with a family history.

**2. Anaemia can distort HbA1c.** Iron-deficiency anaemia — very common in Indian women — can falsely **raise** HbA1c. Recent blood loss, haemolysis or a recent blood transfusion can falsely **lower** it.

**3. Haemoglobin variants.** Thalassaemia trait, HbE (common in the North-East and Bengal) and sickle-cell trait (common in parts of central India and some tribal communities) can make certain HbA1c methods unreliable. If your HbA1c does not match your glucometer readings, tell your doctor — a different test method or a fructosamine test may be needed.

**4. Kidney disease and pregnancy** also change how HbA1c should be read.`,
    },
    {
      h2: "How to prepare for an HbA1c test",
      body: `**No fasting is needed.** HbA1c reflects months of blood sugar, so what you ate this morning barely changes it. You can test at any time of day.

If the same sample is also being used for a fasting sugar or lipid profile, follow the fasting instructions for those tests.

**How often to repeat it:**
- **Normal result, no risk factors:** every 3 years from age 35 is a common recommendation
- **Prediabetes:** at least once a year
- **Diabetes, not yet on target:** about every 3 months
- **Diabetes, stable and on target:** about every 6 months

Repeating sooner than 3 months is rarely useful, because HbA1c changes slowly.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your HbA1c is 5.7% or higher
- Your HbA1c has risen compared with your last report
- You have diabetes and your HbA1c is above the target your doctor set
- Your HbA1c and glucometer readings do not match

**Seek urgent care if:**
- Your HbA1c is very high (for example above 10%) and you feel very thirsty, are passing a lot of urine, are vomiting, or feel drowsy or confused
- You have diabetes and experience repeated low sugars (shaking, sweating, confusion)

A prediabetes result is one of the most useful warnings a blood test can give — there is often time to change the trajectory.`,
    },
  ],
  relatedLinks: [
    {
      label: "HbA1c reference page",
      href: "/parameters/hba1c",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "A1C calculator",
      href: "/calculators/a1c",
      note: "convert HbA1c to average blood sugar and back, in mg/dL or mmol/L.",
    },
    {
      label: "Understanding your HbA1c results",
      href: "/understand/hba1c",
      note: "a short plain-language walk-through of your HbA1c number.",
    },
    {
      label: "HbA1c to average blood sugar conversion",
      href: "/learn/understanding-results/hba1c-to-average-blood-sugar-conversion",
      note: "the full conversion chart and formula.",
    },
    {
      label: "Fasting glucose",
      href: "/parameters/fasting-glucose",
      note: "the single-moment sugar test often done alongside HbA1c.",
    },
    {
      label: "HOMA-IR calculator",
      href: "/calculators/homa-ir",
      note: "estimate insulin resistance from fasting glucose and insulin.",
    },
    {
      label: "Hemoglobin blood test guide",
      href: "/blog/hemoglobin-blood-test",
      note: "anaemia can make HbA1c read falsely high.",
    },
  ],
  sources: [
    "American Diabetes Association Professional Practice Committee. 2. Diagnosis and Classification of Diabetes: Standards of Care in Diabetes—2025. Diabetes Care. 2025;48(Suppl 1):S27–S49.",
    "Nathan DM, et al. Translating the A1C assay into estimated average glucose values. Diabetes Care. 2008;31(8):1473–1478.",
    "Anjana RM, et al. Metabolic non-communicable disease health report of India: the ICMR-INDIAB national cross-sectional study (ICMR-INDIAB-17). Lancet Diabetes Endocrinol. 2023;11(7):474–489.",
    "Tuomilehto J, et al. Prevention of type 2 diabetes mellitus by changes in lifestyle among subjects with impaired glucose tolerance. N Engl J Med. 2001;344(18):1343–1350.",
    "Stratton IM, et al. Association of glycaemia with macrovascular and microvascular complications of type 2 diabetes (UKPDS 35). BMJ. 2000;321(7258):405–412.",
    "English E, et al. The effect of anaemia and abnormalities of erythrocyte indices on HbA1c analysis: a systematic review. Diabetologia. 2015;58(7):1409–1421.",
  ],
  faqs: [
    {
      q: "What is the normal HbA1c level?",
      a: "A normal HbA1c is below 5.7%. Between 5.7% and 6.4% is prediabetes, and 6.5% or above — confirmed on a repeat test — indicates diabetes.",
    },
    {
      q: "Is HbA1c of 6.0 normal?",
      a: "No. An HbA1c of 6.0% falls in the prediabetes range (5.7–6.4%). It corresponds to an average blood sugar of about 126 mg/dL. It is a useful early warning: weight loss, regular activity and diet changes can often bring it back down. Discuss it with your doctor.",
    },
    {
      q: "Do I need to fast for an HbA1c test?",
      a: "No. HbA1c reflects your average blood sugar over 2–3 months, so a recent meal barely affects it. You only need to fast if other tests, such as fasting glucose or a lipid profile, are being done on the same sample.",
    },
    {
      q: "What HbA1c level is dangerous?",
      a: "There is no single danger line, but the higher HbA1c runs, the higher the long-term risk of eye, kidney, nerve and heart complications. An HbA1c above about 9–10% means blood sugar has been very high and needs prompt medical review, especially if you feel very thirsty, drowsy or unwell.",
    },
    {
      q: "How quickly can HbA1c come down?",
      a: "HbA1c changes slowly because it reflects 2–3 months of blood sugar. After changes in diet, activity or treatment, a meaningful fall usually shows up on a repeat test after about 3 months. Testing much sooner rarely shows the full effect.",
    },
    {
      q: "Can anaemia affect HbA1c?",
      a: "Yes. Iron-deficiency anaemia can make HbA1c read falsely high, while blood loss, haemolysis or a recent transfusion can make it read falsely low. Thalassaemia trait, HbE and sickle-cell trait can also interfere with some test methods. If your HbA1c does not match your glucometer readings, tell your doctor.",
    },
    {
      q: "What is the difference between HbA1c and fasting blood sugar?",
      a: "Fasting blood sugar shows your glucose level at one moment, after an overnight fast. HbA1c shows your average blood sugar over the last 2–3 months. They answer different questions, so doctors often use both together.",
    },
  ],
};
