/**
 * content/blog/crp.ts — Blog article: CRP blood test explained
 * Target keyword: CRP blood test
 *
 * Covers standard CRP vs hs-CRP, mg/L vs mg/dL unit confusion on Indian
 * reports, infection vs inflammation, and heart-risk hs-CRP bands.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const CRP_ARTICLE: BlogArticle = {
  slug: "crp-blood-test",
  title: "CRP Blood Test: Normal Range, High CRP and hs-CRP",
  h1: "CRP Blood Test: What a High C-Reactive Protein Means",
  metaDescription:
    "CRP (C-reactive protein) rises with infection and inflammation. A normal CRP is usually below 5–10 mg/L. Learn what high CRP means, how hs-CRP differs, and how to avoid the mg/L vs mg/dL mix-up on Indian reports.",
  primaryKeyword: "CRP blood test",
  secondaryKeywords: [
    "CRP normal range",
    "C-reactive protein",
    "high CRP",
    "CRP test",
    "hs-CRP",
    "CRP level in infection",
    "CRP quantitative",
    "CRP vs ESR",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "A CRP blood test measures C-reactive protein, which your liver releases when there is infection or inflammation in the body. A normal CRP is usually below 5–10 mg/L, depending on the lab. A high CRP tells your doctor that something is causing inflammation — but not what or where, so it is always read alongside your symptoms and other tests.",
  parameter: {
    href: "/parameters/crp",
    label: "See the full CRP reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "C-reactive protein (CRP) test",
    alternateName: ["CRP", "C-reactive protein", "CRP quantitative", "hs-CRP"],
    specialty: "Pathology",
  },
  sections: [
    {
      h2: "What is CRP?",
      body: `C-reactive protein (CRP) is a protein made by your liver. When your body detects infection, injury or inflammation, immune signals tell the liver to release much more CRP into the blood — sometimes a hundred times more within a day or two.

That makes CRP a fast, sensitive **"something is going on"** marker. It rises within 6–8 hours of the trigger, peaks around 48 hours, and falls quickly once the cause settles. Doctors use it to:
- Check how serious an infection might be, alongside your WBC count
- Track whether an infection is responding to treatment
- Monitor inflammatory conditions such as rheumatoid arthritis or inflammatory bowel disease
- Check for complications after surgery

**What CRP cannot do:** it does not tell your doctor where the inflammation is or what is causing it.`,
    },
    {
      h2: "CRP vs hs-CRP: two different tests",
      body: `You may see two different CRP tests on Indian reports. They measure the same protein but for different purposes.

| | Standard CRP | hs-CRP (high-sensitivity) |
|---|---|---|
| Purpose | Infection and inflammation | Long-term heart and blood vessel risk |
| Usual normal | Below 5–10 mg/L | Below 1 mg/L is lowest risk |
| Typical use | Fever, infection, flare-ups | Heart health check-ups |

The **hs-CRP** test measures very low levels precisely. For heart risk, the American Heart Association grades hs-CRP as:
- **Below 1 mg/L:** lower risk
- **1–3 mg/L:** average risk
- **Above 3 mg/L:** higher risk

hs-CRP is only useful for heart risk when you are well. If you have a cold, injury or any infection, the result will be high for reasons unrelated to your heart, and it should be repeated after you recover.`,
    },
    {
      h2: "What is the normal CRP range?",
      body: `**Watch the unit.** This is the most common source of confusion on Indian reports. CRP can be printed in **mg/L** or **mg/dL**, and 1 mg/dL = 10 mg/L. A CRP of "0.8" means very different things in each unit.

| CRP (mg/L) | CRP (mg/dL) | What it usually suggests |
|---|---|---|
| Below 5–10 | Below 0.5–1.0 | Normal (check your lab's cut-off) |
| 10–40 | 1–4 | Mild inflammation, viral infection, minor injury |
| 40–100 | 4–10 | Moderate inflammation, often bacterial infection |
| Above 100 | Above 10 | Significant inflammation, often a serious bacterial infection |

These bands are rough guides, not rules. A viral infection can occasionally raise CRP above 100, and a serious infection may show only a moderate rise in its first hours.

Normal CRP also rises slightly with age, excess weight, smoking, pregnancy and poor sleep.`,
    },
    {
      h2: "What does a high CRP mean?",
      body: `A high CRP means there is inflammation somewhere in the body. Common causes include:

**Infections**
- Bacterial infections — pneumonia, urinary tract infection, abscess, skin infection, typhoid, tuberculosis
- Viral infections — usually a milder rise, including dengue, flu and COVID-19
- Infection after surgery or injury

**Inflammatory and autoimmune conditions**
- Rheumatoid arthritis, lupus, vasculitis, ankylosing spondylitis
- Inflammatory bowel disease (Crohn's disease, ulcerative colitis)
- Pancreatitis

**Other causes**
- Recent surgery, burns or injury
- Heart attack (CRP rises after the event)
- Some cancers
- Obesity and smoking (mild, persistent rise)

**How doctors use a high CRP:** they look at the pattern with your symptoms, temperature, WBC count, and other tests such as a blood culture, urine test or X-ray. A falling CRP on repeat tests is a reassuring sign that treatment is working.`,
    },
    {
      h2: "CRP vs ESR: what is the difference?",
      body: `ESR (erythrocyte sedimentation rate) is an older inflammation test that is still very common in India. Both rise with inflammation, but they behave differently:

| | CRP | ESR |
|---|---|---|
| How fast it rises | Within hours | Over days |
| How fast it falls | Within days of improvement | Over weeks |
| Affected by anaemia, age, pregnancy | Less | More |
| Best for | Acute infection, tracking response | Some chronic conditions |

Because CRP changes faster and is less affected by other factors, many doctors prefer it for tracking infections. Both are sometimes ordered together.`,
    },
    {
      h2: "How to prepare for a CRP test",
      body: `**No fasting is needed** for CRP or hs-CRP alone.

For an **hs-CRP** heart-risk test, try to test when you have been well for at least two weeks — no cold, fever, injury, dental infection or intense exercise in the days before. If the result is above 3 mg/L, doctors often repeat it after about two weeks and use the lower of the two values.

Tell your doctor about any recent illness, vaccination, injury, or anti-inflammatory medicines, as these can affect the result.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your CRP is above the normal range and you are unsure why
- Your hs-CRP is above 3 mg/L on two tests when you are well
- Your CRP stays high on repeat tests

**Seek urgent care if:**
- Your CRP is very high (above 100 mg/L) and you have fever, chills, breathlessness, confusion or severe pain
- You have had recent surgery and develop fever, increasing pain, redness or discharge from the wound

A mildly raised CRP during a cold is common and settles on its own. A very high or persistently raised CRP always deserves a doctor's attention.`,
    },
  ],
  relatedLinks: [
    {
      label: "CRP reference page",
      href: "/parameters/crp",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "hs-CRP",
      href: "/parameters/hs-crp",
      note: "the high-sensitivity test used for heart risk.",
    },
    {
      label: "ESR",
      href: "/parameters/esr",
      note: "the older inflammation marker often ordered with CRP.",
    },
    {
      label: "ESR vs CRP",
      href: "/understand/esr-vs-crp",
      note: "a side-by-side comparison of the two tests.",
    },
    {
      label: "Understanding your CRP results",
      href: "/understand/crp",
      note: "a short plain-language walk-through of your CRP number.",
    },
    {
      label: "WBC blood test guide",
      href: "/blog/wbc-blood-test",
      note: "the white cell count doctors read with CRP during infection.",
    },
    {
      label: "Lipid profile test guide",
      href: "/blog/lipid-profile-test",
      note: "hs-CRP adds to the heart-risk picture from your cholesterol.",
    },
  ],
  sources: [
    "Pearson TA, et al. Markers of inflammation and cardiovascular disease: application to clinical and public health practice (AHA/CDC scientific statement). Circulation. 2003;107(3):499–511.",
    "Pepys MB, Hirschfield GM. C-reactive protein: a critical update. J Clin Invest. 2003;111(12):1805–1812.",
    "Sproston NR, Ashworth JJ. Role of C-reactive protein at sites of inflammation and infection. Front Immunol. 2018;9:754.",
    "Bray C, et al. Erythrocyte sedimentation rate and C-reactive protein measurements and their relevance in clinical medicine. WMJ. 2016;115(6):317–321.",
    "Ridker PM. C-reactive protein: eighty years from discovery to emergence as a major risk marker for cardiovascular disease. Clin Chem. 2009;55(2):209–215.",
  ],
  faqs: [
    {
      q: "What is the normal CRP level?",
      a: "A normal CRP is usually below 5–10 mg/L (0.5–1.0 mg/dL), depending on the lab. Always check the unit and the reference range printed on your report, because 1 mg/dL equals 10 mg/L.",
    },
    {
      q: "What CRP level indicates a bacterial infection?",
      a: "There is no exact cut-off, but a CRP above about 40–100 mg/L makes a bacterial infection more likely, while viral infections usually cause a smaller rise. Doctors always combine CRP with your symptoms, WBC count and other tests.",
    },
    {
      q: "Is a CRP of 20 mg/L serious?",
      a: "A CRP of 20 mg/L shows mild to moderate inflammation. It is common with viral infections, minor bacterial infections or a flare of an inflammatory condition. It is not usually an emergency on its own, but it should be read with your symptoms and discussed with your doctor.",
    },
    {
      q: "What is the difference between CRP and hs-CRP?",
      a: "Both measure C-reactive protein. Standard CRP is used to detect and track infection and inflammation. hs-CRP measures very low levels precisely and is used to estimate long-term heart risk: below 1 mg/L is lower risk, 1–3 average, and above 3 higher risk.",
    },
    {
      q: "Do I need to fast for a CRP test?",
      a: "No. Fasting is not needed for CRP or hs-CRP. For an hs-CRP heart-risk test, test when you have been well for at least two weeks, because a cold or minor infection will raise it.",
    },
    {
      q: "How fast does CRP come down?",
      a: "CRP has a short half-life of about 19 hours, so once the cause of inflammation is controlled, it usually falls noticeably within 2–3 days and may return to normal within 1–2 weeks. A steadily falling CRP is a good sign that treatment is working.",
    },
    {
      q: "Is CRP or ESR better?",
      a: "They do different jobs. CRP rises and falls within days, so it is better for spotting and tracking acute infections. ESR changes over weeks and is still useful in some chronic inflammatory conditions. Doctors often order both.",
    },
  ],
};
