/**
 * content/blog/platelets.ts — Blog article: Platelet count blood test explained
 * Target keyword: platelet count blood test
 *
 * India focus: dengue thrombocytopenia (daily platelet monitoring, warning
 * signs, transfusion thresholds per NCVBDC national guidelines), ITP.
 * Slug is LOCKED — already linked from content/blog/wbc.ts.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const PLATELETS_ARTICLE: BlogArticle = {
  slug: "platelet-count-blood-test",
  title: "Platelet Count Blood Test: Normal Range, Low Platelets and Dengue",
  h1: "Platelet Count Blood Test: What Your Result Means",
  metaDescription:
    "Normal platelet count is 1.5–4.5 lakh (150,000–450,000) per µL. Learn what low or high platelets mean, how platelets fall in dengue, which levels are risky, and when a transfusion is considered.",
  primaryKeyword: "platelet count blood test",
  secondaryKeywords: [
    "platelet count normal range",
    "low platelet count",
    "platelet count in dengue",
    "dengue platelet count",
    "thrombocytopenia",
    "high platelet count",
    "thrombocytosis",
    "platelet transfusion dengue",
    "ITP",
  ],
  publishDate: "2026-11-30",
  lastReviewed: "2026-11-30",
  lede:
    "A platelet count blood test measures the cells that help your blood clot. A normal count is about 150,000–450,000 platelets per microlitre (µL). A low count (thrombocytopenia) is very common in dengue, where platelets often fall to 20,000–80,000; a count below 10,000–20,000 carries a real risk of bleeding and needs close medical care.",
  parameter: {
    href: "/parameters/platelet-count",
    label: "See the full platelet count reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Platelet count",
    alternateName: ["Platelet count blood test", "PLT", "Thrombocyte count"],
    specialty: "Haematology",
  },
  sections: [
    {
      h2: "What are platelets?",
      body: `Platelets (also called **thrombocytes**, shown as **PLT** on reports) are tiny cell fragments made in your bone marrow. When a blood vessel is damaged, platelets rush to the spot, stick together and form a plug that stops the bleeding. Each platelet lives for only about 7–10 days, so your marrow is constantly making new ones.

The platelet count is part of the complete blood count (CBC). It tells your doctor whether you have enough platelets to clot normally — or too many, which can raise the risk of unwanted clots.

**Why your doctor orders it:**
- Fever during dengue, malaria or monsoon season — platelets are often checked every day
- Easy bruising, nosebleeds, bleeding gums, or tiny red-purple spots on the skin
- Before surgery or a procedure
- Routine health check-ups
- Monitoring liver disease, pregnancy, or medicines that affect the marrow`,
    },
    {
      h2: "What is the normal platelet count?",
      body: `For adults, a normal platelet count is **150,000–450,000 per µL**. Indian labs often write this as **1.5–4.5 lakh/cumm**, or as 150–450 ×10³/µL (×10⁹/L). Some labs use an upper limit of 400,000.

| Platelet count (per µL) | Term | What it means |
|---|---|---|
| Below 150,000 | Thrombocytopenia (low) | Fewer platelets than usual |
| 150,000–450,000 | Normal | Within expected range |
| Above 450,000 | Thrombocytosis (high) | More platelets than usual |

**How low is risky?** Bleeding risk rises as the count falls:

| Count (per µL) | General bleeding risk |
|---|---|
| 100,000–150,000 | Mild — usually no bleeding |
| 50,000–100,000 | Moderate — usually no spontaneous bleeding; bleeding after surgery or injury can be heavier |
| 20,000–50,000 | Bruising and bleeding become more likely |
| Below 20,000 | Higher risk of bleeding — needs close medical supervision |
| Below 10,000 | Risk of spontaneous, serious bleeding |

These are general guides. Doctors also weigh whether you are actually bleeding, your other blood tests, and the cause.`,
    },
    {
      h2: "What does a low platelet count mean?",
      body: `A low platelet count (**thrombocytopenia**) happens when platelets are made too slowly, destroyed too quickly, or trapped in an enlarged spleen.

**Common causes in India:**
- **Dengue** — the single most common reason for a sudden platelet drop during the monsoon and post-monsoon months (see the full section below)
- **Other infections** — malaria, typhoid, chikungunya, scrub typhus, leptospirosis and viral fevers
- **Immune thrombocytopenia (ITP)** — the immune system destroys platelets; often follows a viral infection in children and can be long-lasting in adults
- **Liver disease** — a scarred liver enlarges the spleen, which traps platelets
- **Vitamin B12 or folate deficiency** — reduces production of all blood cells
- **Medicines** — some antibiotics, heparin, and cancer treatments
- **Pregnancy** — a mild fall (gestational thrombocytopenia) is common and usually harmless, but low platelets in pregnancy should always be reviewed
- **Bone marrow conditions** — rare, usually with low haemoglobin or WBC too

**A falsely low count (pseudothrombocytopenia).** Sometimes platelets clump together in the test tube and the machine undercounts them. If your low count does not fit how you feel, your doctor may ask for a repeat in a different tube or a peripheral smear.

People with low platelets often mention easy bruising, small red or purple dots on the skin (petechiae), nosebleeds, bleeding gums, or heavy periods to their doctor. Mention these even if they seem small.`,
    },
    {
      h2: "What does a high platelet count mean?",
      body: `A high platelet count (**thrombocytosis**, above 450,000 per µL) is less common. In most cases it is **reactive** — the body is responding to something else:

- **Iron deficiency** — one of the most common causes, especially in Indian women
- **Infection or inflammation** — the count often rises during recovery from an infection
- **After surgery, injury or blood loss**
- **After removal of the spleen**
- **Some cancers**

Less often, the marrow itself makes too many platelets — a condition called **essential thrombocythaemia** or another myeloproliferative disorder. These are more likely when the count is very high (often above 1,000,000) and stays high without an obvious cause.

A mildly high count after an infection usually settles within a few weeks. A persistently high count should be discussed with your doctor.`,
    },
    {
      h2: "Dengue and platelets: what every Indian family should know",
      body: `Dengue is a viral infection spread by the Aedes mosquito. India reports lakhs of cases every year, peaking from July to November. A falling platelet count is the result families worry about most — and also the one most often misunderstood.

**How platelets change in dengue**
Dengue usually runs in three phases:

1. **Febrile phase (days 1–3):** high fever, body ache, headache, pain behind the eyes. Platelets may still be normal or just starting to fall. WBC often drops first.
2. **Critical phase (around days 3–7, often as the fever comes down):** platelets fall most steeply — commonly to **20,000–80,000 per µL**, sometimes lower. This is also when blood vessels can leak fluid, which is the real danger in severe dengue.
3. **Recovery phase:** platelets usually start climbing within 2–3 days and often return to normal within a week.

**Why doctors check platelets every day**
During the critical phase, doctors usually repeat the CBC daily (sometimes more often in hospital). They watch two numbers together:
- The **platelet count** — a rapid fall is a warning sign
- The **haematocrit (PCV)** — a rising haematocrit with falling platelets suggests fluid is leaking out of blood vessels

**The danger is not just the platelet number.** Most deaths from dengue are caused by plasma leakage and shock, not by low platelets alone. Someone with 40,000 platelets and warning signs can be sicker than someone with 15,000 platelets who is drinking well and feels better.

**Warning signs — go to hospital immediately if there is:**
- Severe abdominal pain or tenderness
- Persistent vomiting, or being unable to keep fluids down
- Bleeding from the gums or nose, blood in vomit, urine or stools, or black stools
- Unusual drowsiness, restlessness or confusion
- Cold, clammy hands and feet, or passing very little urine
- Difficulty breathing
- A rapid fall in platelets along with a rising haematocrit

**When is a platelet transfusion given in dengue?**
This surprises many families. India's national dengue guidelines (NCVBDC) **do not recommend routine platelet transfusion** just because the count is low. Transfusing platelets to a patient who is not bleeding does not prevent shock and has its own risks.

In general:
- Transfusion may be considered when the count falls **below 10,000 per µL**, even without bleeding, because of the risk of spontaneous bleeding
- It is given at **higher counts if there is significant active bleeding**
- Before a surgery or invasive procedure, doctors usually aim for a count of **at least 50,000 per µL**

The decision is always the treating doctor's, based on the whole clinical picture.

**What families can do**
- Follow the doctor's plan for repeat platelet tests — do not skip them in the critical phase
- Keep the patient well hydrated with oral fluids such as water, ORS, coconut water, buttermilk and soups, as advised by the doctor
- **Ask your doctor before giving any painkiller or fever medicine.** Some common painkillers can increase bleeding risk in dengue
- Papaya leaf extract, kiwi and goat milk are widely shared remedies. Evidence for papaya leaf is limited and they do not replace medical monitoring — tell your doctor before using anything

For the white-cell side of the dengue picture, see our **WBC blood test guide**.`,
    },
    {
      h2: "How the platelet test is done and what can affect it",
      body: `The platelet count is measured on the same blood sample as your CBC, taken from a vein in your arm. No fasting is needed. Results are usually available within a few hours, which is why daily monitoring in dengue is practical.

Things that can shift the result:
- **Platelet clumping in the tube** — can falsely lower the count
- **Delayed processing** of the sample
- **Recent infection or recovery** — counts often rebound above normal
- **Pregnancy** — a mild fall in late pregnancy is common
- **Heavy alcohol use** — can suppress platelet production

Your report may also show **MPV (mean platelet volume)** and **PDW**. A higher MPV with low platelets often means the marrow is actively making new, larger platelets — a reassuring sign that the body is replacing them.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your platelet count is below 150,000 or above 450,000 on a routine test
- You bruise easily, have frequent nosebleeds, or bleeding gums
- You notice small red or purple spots on your skin
- You are pregnant and your platelets are low

**Seek urgent medical care if:**
- Your platelet count is below 20,000 per µL
- You have any of the dengue warning signs listed above
- You have bleeding that does not stop, blood in urine or stools, or black stools
- You have a severe headache, confusion or weakness with low platelets

A mildly low platelet count during a viral fever is common and usually recovers on its own. What matters is following your doctor's monitoring plan and knowing the warning signs.`,
    },
  ],
  relatedLinks: [
    {
      label: "Platelet count reference page",
      href: "/parameters/platelet-count",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "WBC blood test guide",
      href: "/blog/wbc-blood-test",
      note: "how white cells change in dengue and typhoid — read alongside platelets.",
    },
    {
      label: "Hematocrit (PCV)",
      href: "/parameters/hematocrit-pcv",
      note: "the number doctors watch with platelets to spot fluid leakage in dengue.",
    },
    {
      label: "MPV",
      href: "/parameters/mpv",
      note: "average platelet size — a clue to whether the marrow is replacing platelets.",
    },
    {
      label: "PDW",
      href: "/parameters/pdw",
      note: "how much platelet size varies.",
    },
    {
      label: "Hemoglobin blood test guide",
      href: "/blog/hemoglobin-blood-test",
      note: "the red-cell part of the same CBC report.",
    },
    {
      label: "Ferritin",
      href: "/parameters/ferritin",
      note: "iron deficiency is a common cause of a high platelet count.",
    },
  ],
  sources: [
    "National Center for Vector Borne Diseases Control (NCVBDC), Government of India. National Guidelines for Clinical Management of Dengue Fever. 2023.",
    "WHO. Dengue: guidelines for diagnosis, treatment, prevention and control. Geneva: World Health Organization; 2009.",
    "WHO. Handbook for clinical management of dengue. Geneva: World Health Organization; 2012.",
    "Kaufman RM, et al. Platelet transfusion: a clinical practice guideline from the AABB. Ann Intern Med. 2015;162(3):205–213.",
    "Lye DC, et al. Prophylactic platelet transfusion plus supportive care versus supportive care alone in adults with dengue and thrombocytopenia: a multicentre, open-label, randomised, superiority trial. Lancet. 2017;389(10079):1611–1618.",
    "Neunert C, et al. American Society of Hematology 2019 guidelines for immune thrombocytopenia. Blood Adv. 2019;3(23):3829–3866.",
    "Bleeker JS, Hogan WJ. Thrombocytosis: diagnostic evaluation, thrombotic risk stratification, and risk-based management strategies. Thrombosis. 2011;2011:536062.",
  ],
  faqs: [
    {
      q: "What is the normal platelet count?",
      a: "For adults, a normal platelet count is about 150,000–450,000 per µL, which Indian labs often write as 1.5–4.5 lakh/cumm. Some labs use an upper limit of 400,000. Below 150,000 is called thrombocytopenia; above 450,000 is called thrombocytosis.",
    },
    {
      q: "What platelet count is dangerous in dengue?",
      a: "A count below 20,000 per µL needs close medical supervision, and below 10,000 carries a risk of spontaneous bleeding. But in dengue, warning signs matter more than the number alone — severe abdominal pain, persistent vomiting, bleeding, drowsiness or cold hands and feet need hospital care at any platelet count.",
    },
    {
      q: "When is a platelet transfusion needed in dengue?",
      a: "India's national dengue guidelines do not recommend routine platelet transfusion just for a low count. A transfusion may be considered if the count falls below 10,000 per µL, or at higher counts if there is significant bleeding. Before surgery, doctors usually want at least 50,000. The decision is always made by the treating doctor.",
    },
    {
      q: "How many days does it take for platelets to rise after dengue?",
      a: "Platelets usually reach their lowest point around days 4–7 of illness, often as the fever settles. Once recovery begins, they typically start rising within 2–3 days and often return to normal within about a week.",
    },
    {
      q: "Why do doctors check platelets every day in dengue?",
      a: "Platelets can fall very quickly during the critical phase of dengue. Daily tests, together with haematocrit (PCV), help doctors spot a rapid drop or signs of fluid leakage early and decide whether hospital care is needed.",
    },
    {
      q: "Does papaya leaf juice increase platelets in dengue?",
      a: "Some small studies suggest papaya leaf extract may raise platelet counts slightly, but the evidence is limited and it does not prevent the complications of dengue. It is not a substitute for medical monitoring. Tell your doctor before giving it, and keep following the advised blood tests and fluid plan.",
    },
    {
      q: "What causes a high platelet count?",
      a: "Most high platelet counts are reactive — caused by iron deficiency, infection, inflammation, recent surgery or blood loss. These usually settle once the cause is treated. Less often, a bone marrow condition such as essential thrombocythaemia causes a persistently high count, which needs a specialist's review.",
    },
  ],
};
