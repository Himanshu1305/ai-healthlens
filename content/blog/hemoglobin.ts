/**
 * content/blog/hemoglobin.ts — Blog article: Hemoglobin blood test explained
 * Target keyword: hemoglobin blood test
 *
 * India focus: NFHS-5 anaemia prevalence, WHO cut-offs used in India's
 * Anaemia Mukt Bharat programme, thalassaemia trait, B12 in vegetarians.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const HEMOGLOBIN_ARTICLE: BlogArticle = {
  slug: "hemoglobin-blood-test",
  title: "Hemoglobin Blood Test: Normal Range, Low and High Levels",
  h1: "Hemoglobin Blood Test: What Your Hb Level Means",
  metaDescription:
    "Hemoglobin (Hb) normal range is about 13–17 g/dL for men and 12–15.5 g/dL for women. Learn what low or high hemoglobin means, why anaemia is so common in India, and when to see a doctor.",
  primaryKeyword: "hemoglobin blood test",
  secondaryKeywords: [
    "hemoglobin normal range",
    "low hemoglobin",
    "high hemoglobin",
    "Hb test",
    "haemoglobin level",
    "hemoglobin normal range for female",
    "hemoglobin normal range for male",
    "anaemia blood test",
    "Hb blood test results",
  ],
  publishDate: "2026-11-30",
  lastReviewed: "2026-11-30",
  lede:
    "A hemoglobin (Hb) blood test measures the oxygen-carrying protein in your red blood cells. For most adults, a normal level is about 13–17 g/dL in men and 12–15.5 g/dL in women. A level below 13 g/dL in men or 12 g/dL in women is called anaemia — and in India, more than half of women have it.",
  parameter: {
    href: "/parameters/hemoglobin",
    label: "See the full haemoglobin reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Haemoglobin (Hb) test",
    alternateName: ["Hemoglobin blood test", "Hb test", "Haemoglobin level"],
    specialty: "Haematology",
  },
  sections: [
    {
      h2: "What is haemoglobin and why is it tested?",
      body: `Haemoglobin (spelled **hemoglobin** in American English, and shortened to **Hb** or **Hgb** on most reports) is an iron-rich protein packed inside your red blood cells. It picks up oxygen in your lungs and releases it to every tissue in your body. It is also what makes blood red.

Your haemoglobin level is reported in **grams per decilitre (g/dL)** and is the first number on a complete blood count (CBC). Because it tells your doctor how well your blood can carry oxygen, it is one of the most frequently ordered tests in India — in routine health check-ups, before surgery, during pregnancy, and whenever someone feels unusually tired.

**Common reasons a doctor orders an Hb test:**
- A routine CBC or annual health package
- Tiredness, breathlessness on climbing stairs, pale skin or dizziness
- Pregnancy — Hb is checked at every trimester
- Heavy periods, piles, or other ongoing blood loss
- Monitoring a known anaemia, thalassaemia trait, or kidney disease`,
    },
    {
      h2: "What is the normal haemoglobin range?",
      body: `Most Indian laboratories print a range close to the one below. Always compare your result with the range on your own report, because labs differ slightly.

| Group | Typical normal range | Anaemia if below |
|---|---|---|
| Adult men | 13.0–17.0 g/dL | 13.0 g/dL |
| Adult women (not pregnant) | 12.0–15.5 g/dL | 12.0 g/dL |
| Pregnant women | 11.0–14.0 g/dL | 11.0 g/dL |
| Children 6–59 months | 11.0–14.0 g/dL | 11.0 g/dL |

The anaemia cut-offs (13 g/dL for men, 12 g/dL for non-pregnant women, 11 g/dL in pregnancy) come from the World Health Organization and are the same thresholds India's national **Anaemia Mukt Bharat** programme uses.

**How severe is it?** The WHO grades anaemia in non-pregnant adult women as:
- **Mild:** 11.0–11.9 g/dL
- **Moderate:** 8.0–10.9 g/dL
- **Severe:** below 8.0 g/dL

Men follow the same moderate and severe bands, with mild anaemia at 11.0–12.9 g/dL.`,
    },
    {
      h2: "What does low haemoglobin mean?",
      body: `Low haemoglobin means anaemia — your blood is carrying less oxygen than it should. Anaemia is a finding, not a final answer: the next step is always to find out **why** it is low.

**The most common causes in India:**
- **Iron deficiency** — by far the most common, from low dietary iron, poor absorption, heavy periods, pregnancy, or slow blood loss from the gut (including worm infections in children)
- **Vitamin B12 or folate deficiency** — very common in people who eat little or no dairy, meat or eggs
- **Thalassaemia trait** — an inherited condition that makes red cells small; often mistaken for iron deficiency
- **Chronic illness** — long-standing kidney disease, infections like tuberculosis, or inflammatory conditions
- **Blood loss** — heavy periods, piles, or ulcers

**How your doctor narrows it down:** the other red-cell numbers on the same report are the biggest clue. A low **MCV** (small red cells) points towards iron deficiency or thalassaemia trait. A high MCV (large red cells) points towards B12 or folate deficiency. Your doctor may then order ferritin, serum iron, B12, folate, or haemoglobin electrophoresis.

People with low Hb often tell their doctor about tiredness, breathlessness on exertion, headaches, a racing heart, cold hands and feet, or brittle nails. Mention any of these, even if they seem minor.`,
    },
    {
      h2: "What does high haemoglobin mean?",
      body: `A haemoglobin level above the upper limit (roughly above 17 g/dL in men or 15.5 g/dL in women) is less common than a low one. The usual explanations are:

- **Dehydration** — less fluid in the blood makes Hb look higher. A repeat test after drinking enough water is often normal.
- **Smoking** — carbon monoxide pushes the body to make more red cells.
- **Living at high altitude** — common in people from Ladakh, Sikkim or other hill regions.
- **Long-standing lung or heart disease** — low oxygen levels drive extra red-cell production.
- **Sleep apnoea** — repeated drops in oxygen at night.
- **Polycythaemia vera** — a rare bone marrow condition that needs a specialist's assessment.

A mildly high Hb in a smoker or someone who was dehydrated is rarely a concern on its own. A persistently high Hb with no obvious reason should be discussed with your doctor.`,
    },
    {
      h2: "Why is anaemia so common in India?",
      body: `India has one of the highest rates of anaemia in the world. The **National Family Health Survey 5 (NFHS-5, 2019–21)** found:

- **57%** of women aged 15–49 were anaemic
- **67%** of children aged 6–59 months were anaemic
- **25%** of men aged 15–49 were anaemic

Several India-specific factors drive these numbers:

**1. Iron-poor and iron-blocking diets.** Many Indian diets rely on cereals and pulses, which contain non-haem iron that the body absorbs poorly. Tea or coffee with meals further blocks iron absorption.

**2. Vitamin B12 deficiency in vegetarians.** B12 is found almost only in animal foods. Large Indian studies have found B12 deficiency in a substantial share of adults, especially lifelong vegetarians who take little dairy.

**3. Thalassaemia trait.** About 3–4 in every 100 Indians carry beta-thalassaemia trait, with higher rates in some communities (for example Sindhi, Punjabi, Gujarati, Bengali and some tribal groups). Carriers often have mildly low Hb and small red cells that look like iron deficiency on a CBC. This matters: iron supplements do not help thalassaemia trait and can cause harm if taken without a need. A haemoglobin electrophoresis or HPLC test confirms it.

**4. Pregnancy and heavy periods.** Women lose iron every month and need much more during pregnancy.

If your Hb is low, ask your doctor whether a ferritin test, B12 test or thalassaemia check makes sense for you — rather than starting iron tablets on your own.`,
    },
    {
      h2: "How to prepare for a haemoglobin test",
      body: `No special preparation is needed. The Hb test is part of a CBC, which uses a small sample of blood from a vein in your arm. You do **not** need to fast unless other tests (like blood sugar or lipids) are being done on the same sample.

A few things can shift your result slightly:
- **Dehydration** can raise Hb; drinking a lot of IV fluid can lower it
- **Recent blood loss or blood donation** lowers it
- **Recent blood transfusion** raises it
- **Pregnancy** naturally lowers it as blood volume expands

Results are usually ready the same day.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book a routine appointment if:**
- Your Hb is below the normal range for your age and sex
- You are pregnant and your Hb is below 11 g/dL
- Your Hb is high on more than one test with no clear reason
- Someone in your family has thalassaemia and you are planning a pregnancy

**Seek urgent medical care if:**
- Your Hb is below 7 g/dL
- You feel breathless at rest, have chest pain, or feel faint
- You notice black, tarry stools or are vomiting blood
- You are pregnant and feel breathless or dizzy

For most people, a mildly low Hb is the start of a simple, treatable investigation. The key is to find the cause instead of guessing it.`,
    },
  ],
  relatedLinks: [
    {
      label: "Haemoglobin reference page",
      href: "/parameters/hemoglobin",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "MCV blood test guide",
      href: "/blog/mcv-blood-test",
      note: "red cell size — the first clue to why haemoglobin is low.",
    },
    {
      label: "MCH blood test guide",
      href: "/blog/mch-blood-test",
      note: "how much haemoglobin each red cell carries.",
    },
    {
      label: "Ferritin",
      href: "/parameters/ferritin",
      note: "your iron stores — the test that confirms iron deficiency.",
    },
    {
      label: "Vitamin B12",
      href: "/parameters/vitamin-b12",
      note: "commonly low in Indian vegetarians and a frequent cause of anaemia.",
    },
    {
      label: "WBC blood test guide",
      href: "/blog/wbc-blood-test",
      note: "the white cell count printed on the same CBC report.",
    },
    {
      label: "Platelet count blood test guide",
      href: "/blog/platelet-count-blood-test",
      note: "the third major cell line on your CBC.",
    },
  ],
  sources: [
    "WHO. Guideline on haemoglobin cutoffs to define anaemia in individuals and populations. Geneva: World Health Organization; 2024.",
    "WHO. Haemoglobin concentrations for the diagnosis of anaemia and assessment of severity. WHO/NMH/NHD/MNM/11.1. Geneva: World Health Organization; 2011.",
    "International Institute for Population Sciences (IIPS) and ICF. National Family Health Survey (NFHS-5), 2019–21: India. Mumbai: IIPS; 2021.",
    "Ministry of Health and Family Welfare, Government of India. Anemia Mukt Bharat — Intensified National Iron Plus Initiative: Operational Guidelines. 2018.",
    "Colah R, Italia K, Gorakshakar A. Burden of thalassemia in India: the road map for control. Pediatric Hematology Oncology Journal. 2017;2(4):79–84.",
    "Camaschella C. Iron-deficiency anemia. N Engl J Med. 2015;372(19):1832–1843.",
  ],
  faqs: [
    {
      q: "What is the normal hemoglobin level for a woman?",
      a: "For non-pregnant adult women, a normal haemoglobin level is about 12.0–15.5 g/dL. Below 12 g/dL is classed as anaemia. During pregnancy, the threshold is lower: below 11 g/dL is considered anaemia.",
    },
    {
      q: "What is the normal hemoglobin level for a man?",
      a: "For adult men, a normal haemoglobin level is about 13.0–17.0 g/dL. Below 13 g/dL is classed as anaemia. Your lab's printed range may differ slightly, so always compare against your own report.",
    },
    {
      q: "Is 10 g/dL hemoglobin dangerous?",
      a: "A haemoglobin of 10 g/dL is moderate anaemia in an adult. It is not usually an emergency on its own, but it needs a doctor's review to find the cause — most often iron deficiency, B12 deficiency, thalassaemia trait or blood loss. If you also feel breathless at rest, have chest pain or feel faint, seek care urgently.",
    },
    {
      q: "Which haemoglobin level needs a blood transfusion?",
      a: "There is no single number. Doctors decide based on your Hb, how quickly it fell, your symptoms and any heart or lung problems. Many guidelines consider transfusion when Hb falls below about 7 g/dL, or higher in people with heart disease or active bleeding. This is always your doctor's decision.",
    },
    {
      q: "Can vegetarians have low haemoglobin because of B12?",
      a: "Yes. Vitamin B12 is found almost only in animal foods such as milk, curd, paneer, eggs, fish and meat. Lifelong vegetarians who take little dairy are at higher risk of B12 deficiency, which can lower haemoglobin and make red cells larger (high MCV). A B12 test confirms it.",
    },
    {
      q: "Can thalassaemia trait cause low hemoglobin?",
      a: "Yes. Thalassaemia trait often causes mildly low haemoglobin with small red cells (low MCV), which can look exactly like iron deficiency. About 3–4 in 100 Indians carry beta-thalassaemia trait. It is confirmed with haemoglobin electrophoresis or HPLC, and it is important to know before taking iron supplements or planning a pregnancy.",
    },
    {
      q: "How fast can haemoglobin increase?",
      a: "Once the cause is treated — for example, iron deficiency — haemoglobin typically rises by about 1–2 g/dL over two to four weeks, and often returns to normal within two to three months. Rebuilding iron stores takes longer. Your doctor will repeat the CBC to check progress.",
    },
  ],
};
