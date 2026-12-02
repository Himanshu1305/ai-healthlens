/**
 * content/blog/wbc.ts — Blog article: WBC blood test explained
 * Target keyword: WBC blood test
 *
 * India focus: TLC/DLC report terminology, dengue and typhoid WBC patterns.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const WBC_ARTICLE: BlogArticle = {
  slug: "wbc-blood-test",
  title: "WBC Blood Test: Normal Range, High and Low WBC Count",
  h1: "WBC Blood Test: What Your White Blood Cell Count Means",
  metaDescription:
    "WBC (TLC) normal range is about 4,000–11,000 cells/µL. Learn what a high or low white blood cell count means, how to read your DLC, and the WBC patterns seen in dengue and typhoid.",
  primaryKeyword: "WBC blood test",
  secondaryKeywords: [
    "WBC count normal range",
    "TLC blood test",
    "total leucocyte count",
    "DLC blood test",
    "high WBC count",
    "low WBC count",
    "white blood cell count",
    "WBC in dengue",
    "leukopenia",
    "leukocytosis",
  ],
  publishDate: "2026-11-30",
  lastReviewed: "2026-11-30",
  lede:
    "A WBC blood test counts the white blood cells that fight infection. In India it is usually printed as TLC (total leucocyte count), and a normal adult range is about 4,000–11,000 cells/µL. A high count most often means your body is fighting an infection; a low count is common in viral fevers such as dengue.",
  parameter: {
    href: "/parameters/wbc",
    label: "See the full WBC reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "White blood cell (WBC) count",
    alternateName: ["Total leucocyte count", "TLC", "WBC count", "Leukocyte count"],
    specialty: "Haematology",
  },
  sections: [
    {
      h2: "What is a WBC count?",
      body: `White blood cells (WBCs, also called **leucocytes** or leukocytes) are your immune system's front-line cells. They find and destroy bacteria, viruses and parasites, and they help clear up damaged tissue.

The WBC count is part of the complete blood count (CBC). It tells your doctor how many white cells are circulating in a small volume of your blood. Because the number rises and falls quickly with infection and inflammation, it is one of the most useful first tests when someone has a fever.

**Why your doctor orders it:**
- Fever, especially one lasting more than two or three days
- Suspected infection — chest, urine, throat, stomach
- During dengue, malaria or typhoid season
- Routine health check-ups and pre-surgery tests
- Monitoring treatments that can lower white cells`,
    },
    {
      h2: "TLC and DLC: how to read the WBC section of an Indian report",
      body: `Most Indian lab reports split the white-cell results into two parts:

**TLC — Total Leucocyte Count.** This is the same thing as the WBC count: the total number of white cells. It may be written in any of these units, which all mean the same:
- cells/µL or /cumm (e.g. 7,500)
- ×10³/µL or ×10⁹/L (e.g. 7.5)

**DLC — Differential Leucocyte Count.** This breaks the total into the five types of white cell, usually as percentages:

| Cell type | Typical share | Main job |
|---|---|---|
| Neutrophils | 40–75% | Fight bacterial infections |
| Lymphocytes | 20–45% | Fight viruses; make antibodies |
| Monocytes | 2–10% | Clean up debris; chronic infection |
| Eosinophils | 1–6% | Allergies and worm infections |
| Basophils | 0–1% | Allergic reactions |

The DLC is often more informative than the total. A high count driven by neutrophils points towards a bacterial infection; a high share of lymphocytes is more typical of a viral illness; high eosinophils are common with allergies, asthma and worm infestations — all frequent in India.`,
    },
    {
      h2: "What is the normal WBC range?",
      body: `For most adults, the normal WBC (TLC) range is **4,000–11,000 cells/µL** (4.0–11.0 ×10⁹/L). Some labs use 4,000–10,000. Children and newborns normally have higher counts.

| WBC result | Term | What it suggests |
|---|---|---|
| Below 4,000 | Leukopenia (low) | Viral infection, dengue, typhoid, marrow or nutrition problems |
| 4,000–11,000 | Normal | Within expected range |
| Above 11,000 | Leukocytosis (high) | Infection, inflammation, stress, steroids, smoking |
| Above 30,000–50,000 | Very high | Severe infection or a blood disorder — needs prompt review |

A single result just outside the range, with no symptoms, is often not significant. Your doctor will look at the trend and the DLC together.`,
    },
    {
      h2: "What does a high WBC count mean?",
      body: `A high WBC count (leukocytosis) usually means your immune system is active. The most common causes are:

- **Bacterial infections** — pneumonia, urinary tract infection, throat infection, abscess, or appendicitis (usually with high neutrophils)
- **Inflammation** — after surgery, injury, burns, or in conditions like rheumatoid arthritis
- **Physical or emotional stress** — intense exercise, pain, or anxiety can raise the count briefly
- **Some medicines** — especially steroid medicines
- **Smoking** — smokers run slightly higher counts
- **Pregnancy** — WBC rises normally, especially near delivery
- **Allergies and worm infections** — raise eosinophils specifically
- **Blood cancers (leukaemia)** — uncommon, usually with very high counts or abnormal cells on the blood smear

Your doctor reads the high count alongside your temperature, symptoms, CRP and the DLC to decide whether an infection needs treatment.`,
    },
    {
      h2: "What does a low WBC count mean?",
      body: `A low WBC count (leukopenia) means fewer infection-fighting cells than usual. Common causes in India include:

- **Viral infections** — dengue, viral fever, flu, COVID-19 and others temporarily suppress white cells
- **Typhoid (enteric fever)** — unlike most bacterial infections, typhoid often causes a low or low-normal count
- **Malaria** — can lower WBC along with platelets
- **Vitamin B12 or folate deficiency** — can lower all blood cells
- **Medicines** — some cancer treatments, thyroid medicines and antibiotics can suppress the marrow
- **Autoimmune conditions** — such as lupus
- **Bone marrow problems** — rare, usually with low haemoglobin and platelets too

Some healthy people, including many people of African or Middle Eastern descent, naturally run slightly lower neutrophil counts without any illness.

The most important number in a low count is the **absolute neutrophil count (ANC)**. An ANC below 1,500 cells/µL raises infection risk; below 500 cells/µL is serious and needs medical attention.`,
    },
    {
      h2: "WBC count in dengue and typhoid",
      body: `Fever season in India brings two infections whose WBC patterns doctors recognise quickly.

**Dengue**
- WBC often **drops to around 2,000–4,000 cells/µL** in the first few days of fever, frequently before the platelet count starts falling
- Lymphocytes may rise in share while neutrophils drop
- A falling WBC with a falling platelet count and fever is a common reason doctors order an NS1 antigen or dengue IgM test
- The WBC usually starts recovering as the fever settles and is one of the early signs of recovery

**Typhoid (enteric fever)**
- WBC is often **low or low-normal, around 3,000–5,000 cells/µL**, which is unusual for a bacterial infection
- Eosinophils may disappear almost entirely from the DLC
- Blood culture in the first week is the most reliable confirmation; the Widal test alone is often misleading

**Malaria** can also lower WBC and platelets. Because these patterns overlap, your doctor relies on specific tests — not the CBC alone — to tell them apart.

If you have fever with a falling WBC, follow your doctor's advice on repeat CBCs, and read our **platelet count guide** for the dengue warning signs to watch.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your WBC is outside the normal range on more than one test
- You have a fever lasting more than two or three days
- Your eosinophils are repeatedly high
- You keep getting infections

**Seek urgent care if:**
- Your WBC or absolute neutrophil count is very low and you develop a fever
- Your WBC is very high (above 30,000) or the report mentions blasts or abnormal cells
- You have fever with severe abdominal pain, persistent vomiting, bleeding gums, or feel very drowsy (possible severe dengue)

A slightly high or low WBC is common and often temporary. What matters is the full picture — your symptoms, the DLC, and how the numbers change over time.`,
    },
  ],
  relatedLinks: [
    {
      label: "WBC reference page",
      href: "/parameters/wbc",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "Platelet count blood test guide",
      href: "/blog/platelet-count-blood-test",
      note: "the other count doctors watch daily in dengue.",
    },
    {
      label: "Neutrophils",
      href: "/parameters/neutrophils",
      note: "the bacteria-fighting cells that drive most high WBC counts.",
    },
    {
      label: "Lymphocytes",
      href: "/parameters/lymphocytes",
      note: "the virus-fighting cells; often higher in viral illnesses.",
    },
    {
      label: "Eosinophils",
      href: "/parameters/eosinophils",
      note: "raised with allergies, asthma and worm infections.",
    },
    {
      label: "Absolute neutrophil count",
      href: "/parameters/absolute-neutrophil-count",
      note: "the number that best reflects infection risk when WBC is low.",
    },
    {
      label: "CRP",
      href: "/parameters/crp",
      note: "an inflammation marker often read alongside a high WBC.",
    },
    {
      label: "Hemoglobin blood test guide",
      href: "/blog/hemoglobin-blood-test",
      note: "the red-cell number at the top of the same CBC report.",
    },
  ],
  sources: [
    "Blumenreich MS. The White Blood Cell and Differential Count. In: Walker HK, Hall WD, Hurst JW, eds. Clinical Methods. 3rd ed. Boston: Butterworths; 1990. Chapter 153.",
    "WHO. Dengue: guidelines for diagnosis, treatment, prevention and control. Geneva: World Health Organization; 2009.",
    "National Center for Vector Borne Diseases Control (NCVBDC), Government of India. National Guidelines for Clinical Management of Dengue Fever. 2023.",
    "Crump JA, Sjölund-Karlsson M, Gordon MA, Parry CM. Epidemiology, clinical presentation, laboratory diagnosis, antimicrobial resistance, and antimicrobial management of invasive Salmonella infections. Clin Microbiol Rev. 2015;28(4):901–937.",
    "Riley LK, Rupert J. Evaluation of patients with leukocytosis. Am Fam Physician. 2015;92(11):1004–1011.",
    "Gibson C, Berliner N. How we evaluate and treat neutropenia in adults. Blood. 2014;124(8):1251–1258.",
  ],
  faqs: [
    {
      q: "What is the normal WBC count?",
      a: "For adults, a normal WBC (TLC) count is about 4,000–11,000 cells/µL, also written as 4.0–11.0 ×10⁹/L or ×10³/µL. Some labs use an upper limit of 10,000. Children normally have higher counts.",
    },
    {
      q: "Are WBC and TLC the same thing?",
      a: "Yes. TLC (total leucocyte count) is the term most Indian labs use for the total white blood cell count. WBC count, TLC and total leukocyte count all refer to the same number.",
    },
    {
      q: "What does DLC mean in a blood test?",
      a: "DLC stands for differential leucocyte count. It splits your total white cells into five types — neutrophils, lymphocytes, monocytes, eosinophils and basophils — usually shown as percentages. The pattern helps your doctor tell bacterial, viral, allergic and parasitic causes apart.",
    },
    {
      q: "What is the WBC count in dengue?",
      a: "In dengue, the WBC count often falls to around 2,000–4,000 cells/µL in the first few days of fever, usually before the platelet count drops. It typically recovers as the fever settles. A falling WBC with fever is a common reason doctors order a dengue NS1 or IgM test.",
    },
    {
      q: "Is a WBC count of 12,000 dangerous?",
      a: "A WBC of 12,000 is mildly high. It most often reflects a minor infection, recent stress, exercise, smoking or pregnancy. On its own it is not usually dangerous. Your doctor will look at the DLC, your symptoms and possibly repeat the test.",
    },
    {
      q: "Does typhoid increase or decrease WBC?",
      a: "Typhoid usually causes a low or low-normal WBC count, often around 3,000–5,000 cells/µL, which is unusual for a bacterial infection. Eosinophils may disappear from the DLC. A blood culture in the first week of fever is the most reliable confirmation.",
    },
    {
      q: "How can I increase a low WBC count?",
      a: "It depends on the cause. A low count from a viral fever such as dengue usually recovers on its own within one to two weeks. If the cause is B12 or folate deficiency, correcting the deficiency helps. If a medicine is responsible, your doctor may adjust it. Do not start supplements without knowing the cause — ask your doctor to find it first.",
    },
  ],
};
