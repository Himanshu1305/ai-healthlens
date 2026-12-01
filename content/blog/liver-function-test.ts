/**
 * content/blog/liver-function-test.ts — Blog article: Liver function test (LFT) explained
 * Target keyword: liver function test / LFT test
 *
 * India focus: fatty liver (MASLD) prevalence, hepatitis A/E in monsoon,
 * hepatitis B, alcohol, TB treatment and herbal products affecting the liver.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const LFT_ARTICLE: BlogArticle = {
  slug: "liver-function-test",
  title: "Liver Function Test (LFT): Normal Values for SGPT, SGOT and Bilirubin",
  h1: "Liver Function Test (LFT): How to Read Your Report",
  metaDescription:
    "An LFT checks SGPT (ALT), SGOT (AST), ALP, GGT, bilirubin, albumin and total protein. See the normal range for each, what high SGPT or bilirubin means, and why fatty liver is so common in India.",
  primaryKeyword: "liver function test",
  secondaryKeywords: [
    "LFT test",
    "LFT normal range",
    "SGPT normal range",
    "SGOT normal range",
    "high SGPT",
    "bilirubin normal range",
    "ALT AST ratio",
    "fatty liver blood test",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "A liver function test (LFT) is a group of blood tests — SGPT (ALT), SGOT (AST), ALP, GGT, bilirubin, albumin and total protein — that together show whether your liver is inflamed, whether bile is flowing normally, and how well the liver is making proteins. The most common abnormal finding in India is a mildly raised SGPT, very often linked to fatty liver.",
  parameter: {
    href: "/parameters/alt-sgpt",
    label: "See the full ALT (SGPT) reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Liver function test (LFT)",
    alternateName: ["LFT", "Liver panel", "Hepatic function panel", "Liver function tests"],
    specialty: "Gastroenterology",
  },
  sections: [
    {
      h2: "What does a liver function test check?",
      body: `Your liver filters toxins, processes nutrients, makes proteins and produces bile to digest fat. An LFT does not measure "function" with a single number — it is a set of markers, each pointing at a different part of the liver's work.

| Test | Also called | What it tells you |
|---|---|---|
| ALT | SGPT | Liver cell damage — the most liver-specific enzyme |
| AST | SGOT | Cell damage in the liver, but also muscle and heart |
| ALP | Alkaline phosphatase | Bile flow; also comes from bone |
| GGT | Gamma-GT | Bile flow; sensitive to alcohol |
| Total bilirubin | — | Yellow pigment; high levels cause jaundice |
| Direct bilirubin | Conjugated | Bilirubin the liver has processed |
| Albumin | — | Main protein the liver makes |
| Total protein / globulin | — | Overall protein levels; A/G ratio |

**Why your doctor orders it:** routine health check-ups, yellow eyes or skin, abdominal pain, nausea, dark urine, monitoring alcohol use, fatty liver or hepatitis, and before and during medicines that can affect the liver (including tuberculosis treatment).`,
    },
    {
      h2: "What are the normal LFT values?",
      body: `Ranges vary between labs and test methods, so always use the range printed on your own report. Typical adult values on Indian reports are:

| Test | Typical normal range |
|---|---|
| SGPT (ALT) | Up to about 40–45 U/L (often lower in women) |
| SGOT (AST) | Up to about 35–40 U/L |
| ALP | About 40–130 U/L in adults |
| GGT | Up to about 40–60 U/L (higher in men) |
| Total bilirubin | 0.3–1.2 mg/dL |
| Direct bilirubin | Up to 0.3 mg/dL |
| Indirect bilirubin | Up to 0.9 mg/dL |
| Albumin | 3.5–5.0 g/dL |
| Total protein | 6.0–8.3 g/dL |
| A/G ratio | About 1.1–2.5 |

**Children and teenagers** normally have much higher ALP because their bones are growing — this is not a liver problem.`,
    },
    {
      h2: "What does high SGPT or SGOT mean?",
      body: `SGPT (ALT) and SGOT (AST) leak into the blood when liver cells are irritated or damaged. How high they go, and which one is higher, gives important clues.

**Mild rise (up to about 3 times the upper limit):**
- **Fatty liver** (now called MASLD) — the most common cause in India, linked to excess weight, diabetes and high triglycerides
- **Alcohol**
- **Medicines and herbal products** — including some painkillers, tuberculosis treatment, and some unregulated herbal or bodybuilding products
- **Chronic hepatitis B or C**
- Hard exercise or muscle injury (raises SGOT more than SGPT)

**Large rise (more than 10 times the upper limit):**
- **Acute viral hepatitis** — hepatitis A and E are common in India, especially during and after the monsoon, from contaminated food and water
- **Drug-induced liver injury**
- A sudden drop in blood supply to the liver

**The SGOT/SGPT (AST/ALT) ratio:**
- **SGPT higher than SGOT** is typical of fatty liver and viral hepatitis
- **SGOT more than twice SGPT** is a classic pattern in alcohol-related liver disease
- A high ratio can also be seen in advanced scarring (cirrhosis)

People with liver problems sometimes mention tiredness, loss of appetite, nausea, discomfort under the right ribs, dark urine or yellow eyes to their doctor — but fatty liver often causes no sensation at all.`,
    },
    {
      h2: "What does high bilirubin, ALP or GGT mean?",
      body: `**High bilirubin** causes jaundice — yellow eyes and skin — once it goes above about 2–3 mg/dL. Which type is high helps locate the problem:

- **Mainly indirect (unconjugated) bilirubin high:** extra breakdown of red blood cells (haemolysis), or **Gilbert's syndrome** — a harmless, inherited condition where bilirubin rises slightly during fasting, illness or stress. Gilbert's affects about 5–10% of people and needs no treatment.
- **Mainly direct (conjugated) bilirubin high:** a problem inside the liver (hepatitis) or a blockage of bile flow (gallstones, narrowing of bile ducts, tumours).

**High ALP with high GGT** points to a problem with bile flow — gallstones, bile duct blockage, or certain liver conditions. **High ALP with normal GGT** usually comes from bone (growth, healing fractures, vitamin D deficiency, bone disease) rather than the liver. ALP also rises normally in pregnancy.

**High GGT alone** is very common with regular alcohol intake, fatty liver and some medicines.

**Low albumin** can mean long-standing liver disease, but also malnutrition, kidney disease that leaks protein, or a recent illness.`,
    },
    {
      h2: "Fatty liver and liver health in India",
      body: `**Fatty liver is extremely common.** Large Indian studies estimate that roughly **one in three adults** has fatty liver disease — now called **MASLD** (metabolic dysfunction-associated steatotic liver disease) — including many people who are not obviously overweight. It is closely tied to diabetes, prediabetes, high triglycerides and fat around the waist, all very common in India.

Fatty liver often shows up first as a **mildly raised SGPT** on a routine LFT, or as "fatty liver" on an abdominal ultrasound. Over years, in some people it can progress to inflammation, scarring (fibrosis) and cirrhosis. The encouraging news: losing about 7–10% of body weight can significantly reduce liver fat and inflammation.

**Other India-specific liver issues:**
- **Hepatitis A and E** — spread through contaminated water and food; outbreaks are common in the monsoon. Hepatitis E is particularly dangerous in pregnancy.
- **Hepatitis B** — an estimated 2–4% of Indians carry it, often without knowing. A simple HBsAg blood test checks for it, and vaccination prevents it.
- **Alcohol-related liver disease** — a leading cause of cirrhosis in India.
- **Tuberculosis treatment** — some TB medicines can affect the liver, so doctors monitor LFTs during treatment.
- **Herbal and unregulated products** — some can cause liver injury; always tell your doctor about everything you take.`,
    },
    {
      h2: "How to prepare for an LFT",
      body: `Many labs ask for **8–12 hours of fasting**, mainly because LFTs are often done together with sugar or lipid tests. For an LFT alone, fasting is not strictly necessary, but follow your lab's instructions.

For accurate results:
- **Avoid alcohol** for at least 24 hours before the test
- **Avoid very strenuous exercise** for a day or two, as it can raise SGOT
- **Tell your doctor about all medicines, supplements and herbal products** you take

A single, mildly abnormal LFT is often repeated after a few weeks before further tests are ordered.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your SGPT or SGOT is above the normal range, even mildly, especially on repeat tests
- Your report or ultrasound mentions fatty liver
- Your GGT or ALP is raised
- You have never been tested for hepatitis B

**Seek urgent care if:**
- You develop yellow eyes or skin, dark urine, or pale stools
- Your SGPT or SGOT is more than 10 times the upper limit
- You have severe abdominal pain, persistent vomiting, confusion, or unusual drowsiness
- You are pregnant and develop jaundice

Most mildly abnormal LFTs turn out to be fatty liver, which responds well to weight loss, exercise and cutting sugar and alcohol. Finding it early is what makes the difference.`,
    },
  ],
  relatedLinks: [
    {
      label: "ALT (SGPT) reference page",
      href: "/parameters/alt-sgpt",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "AST (SGOT)",
      href: "/parameters/ast-sgot",
      note: "the second liver enzyme, also found in muscle.",
    },
    {
      label: "AST/ALT ratio",
      href: "/parameters/ast-alt-ratio",
      note: "the ratio that helps separate fatty liver from alcohol-related damage.",
    },
    {
      label: "Total bilirubin",
      href: "/parameters/total-bilirubin",
      note: "the pigment behind jaundice.",
    },
    {
      label: "GGT",
      href: "/parameters/ggt",
      note: "a bile-flow enzyme that is sensitive to alcohol.",
    },
    {
      label: "Albumin",
      href: "/parameters/albumin",
      note: "the main protein your liver makes.",
    },
    {
      label: "Understanding your liver function test",
      href: "/understand/liver-function-test",
      note: "a short plain-language walk-through of the panel.",
    },
    {
      label: "Understanding liver function tests (SGPT, SGOT and bilirubin)",
      href: "/learn/understanding-results/understanding-liver-function-tests-sgpt-sgot",
      note: "a deeper look at the three most-asked-about LFT values.",
    },
  ],
  sources: [
    "Kwo PY, Cohen SM, Lim JK. ACG clinical guideline: evaluation of abnormal liver chemistries. Am J Gastroenterol. 2017;112(1):18–35.",
    "Newsome PN, et al. Guidelines on the management of abnormal liver blood tests. Gut. 2018;67(1):6–19.",
    "Rinella ME, et al. A multisociety Delphi consensus statement on new fatty liver disease nomenclature. J Hepatol. 2023;79(6):1542–1556.",
    "Shalimar, et al. Prevalence of non-alcoholic fatty liver disease in India: a systematic review and meta-analysis. J Clin Exp Hepatol. 2022;12(3):818–829.",
    "Puri P. Tackling the hepatitis B disease burden in India. J Clin Exp Hepatol. 2014;4(4):312–319.",
    "Ministry of Health and Family Welfare, Government of India. National Viral Hepatitis Control Program: Operational Guidelines. 2018.",
  ],
  faqs: [
    {
      q: "What is the normal range of SGPT?",
      a: "On most Indian reports, normal SGPT (ALT) is up to about 40–45 U/L, and often slightly lower for women. Ranges vary between labs, so compare your result with the range printed on your report.",
    },
    {
      q: "Is an SGPT of 60 dangerous?",
      a: "An SGPT of 60 U/L is mildly raised — less than twice the usual upper limit. The most common reason in India is fatty liver; alcohol, medicines, herbal products and hepatitis B or C are other causes. It is not an emergency, but it should be discussed with your doctor and usually repeated.",
    },
    {
      q: "Do I need to fast for a liver function test?",
      a: "Many labs ask for 8–12 hours of fasting, mainly because LFTs are often combined with sugar or cholesterol tests. Avoid alcohol for at least 24 hours and strenuous exercise for a day or two before the test, and follow your lab's instructions.",
    },
    {
      q: "What bilirubin level causes jaundice?",
      a: "Jaundice — yellowing of the eyes and skin — usually becomes visible when total bilirubin rises above about 2–3 mg/dL. Normal total bilirubin is about 0.3–1.2 mg/dL.",
    },
    {
      q: "What is Gilbert's syndrome?",
      a: "Gilbert's syndrome is a common, harmless inherited condition in which the liver processes bilirubin a little more slowly. It causes a mildly raised indirect bilirubin, especially during fasting, illness or stress, with otherwise normal liver tests. It needs no treatment.",
    },
    {
      q: "Can fatty liver be reversed?",
      a: "In many people, yes. Losing about 7–10% of body weight, regular physical activity, and cutting sugar, refined carbohydrates and alcohol can significantly reduce liver fat and bring SGPT back towards normal. Your doctor will guide follow-up tests.",
    },
    {
      q: "What does SGOT higher than SGPT mean?",
      a: "When SGOT (AST) is more than about twice SGPT (ALT), it is a classic pattern in alcohol-related liver disease, and it can also appear with advanced liver scarring or muscle injury. In fatty liver and viral hepatitis, SGPT is usually higher than SGOT.",
    },
  ],
};
