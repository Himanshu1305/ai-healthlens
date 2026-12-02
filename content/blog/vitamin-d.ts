/**
 * content/blog/vitamin-d.ts — Blog article: Vitamin D test explained
 * Target keyword: vitamin D test
 *
 * India focus: very high deficiency prevalence despite sunshine, skin tone,
 * indoor lifestyles, pollution, vegetarian diets.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const VITAMIN_D_ARTICLE: BlogArticle = {
  slug: "vitamin-d-test",
  title: "Vitamin D Test: Normal Range, Deficiency and Toxicity Levels",
  h1: "Vitamin D Test (25-OH): What Your Level Means",
  metaDescription:
    "A vitamin D (25-OH) test shows your body's vitamin D stores. Below 20 ng/mL is deficient, 20–29 is insufficient, and 30–100 ng/mL is sufficient on most Indian reports. Why deficiency is so common in India and when to see a doctor.",
  primaryKeyword: "vitamin D test",
  secondaryKeywords: [
    "vitamin D normal range",
    "25-OH vitamin D test",
    "vitamin D deficiency level",
    "vitamin D 3 test",
    "low vitamin D",
    "vitamin D ng/mL",
    "vitamin D toxicity level",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "A vitamin D test measures 25-hydroxyvitamin D, the form that shows how much vitamin D your body has stored. Most Indian labs class below 20 ng/mL as deficient, 20–29 ng/mL as insufficient, and 30–100 ng/mL as sufficient. Despite all the sunshine, low vitamin D is one of the most common findings on Indian blood reports.",
  parameter: {
    href: "/parameters/vitamin-d-25-oh",
    label: "See the full vitamin D (25-OH) reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "25-hydroxyvitamin D test",
    alternateName: ["Vitamin D test", "25-OH vitamin D", "Vitamin D3 test", "Calcidiol"],
    specialty: "Endocrinology",
  },
  sections: [
    {
      h2: "What does a vitamin D test measure?",
      body: `Vitamin D is made in your skin when sunlight (UVB rays) falls on it, and a smaller amount comes from food. Your liver converts it into **25-hydroxyvitamin D**, written as **25(OH)D** or **25-OH vitamin D** on reports. This is the form that circulates for weeks and best reflects your stores, so it is what labs measure.

Vitamin D helps your gut absorb calcium and phosphate, which keeps bones and teeth strong. It also plays a role in muscle function.

Your report may say **Vitamin D Total**, **25-OH Vitamin D**, or **Vitamin D3**. They usually all refer to the same 25(OH)D measurement. A different test, **1,25-dihydroxyvitamin D**, is the active hormone; it is only ordered in special situations and is **not** a good measure of deficiency.

**Why your doctor orders it:**
- Long-standing body aches, bone pain or muscle weakness
- Low bone density, fractures, or before starting bone treatment
- Low calcium or high parathyroid hormone (PTH) on another test
- Conditions that affect absorption, such as coeliac disease or bariatric surgery
- Monitoring after vitamin D treatment`,
    },
    {
      h2: "What is the normal vitamin D range?",
      body: `Most Indian labs use the categories below. Results can be reported in **ng/mL** or **nmol/L** (multiply ng/mL by 2.5 to get nmol/L).

| Level (ng/mL) | Level (nmol/L) | Category on most reports |
|---|---|---|
| Below 12 | Below 30 | Severe deficiency |
| 12–19 | 30–49 | Deficiency |
| 20–29 | 50–74 | Insufficiency |
| 30–100 | 75–250 | Sufficient |
| Above 100 | Above 250 | Higher than needed |
| Above 150 | Above 375 | Risk of toxicity |

**Experts do not fully agree on the cut-offs.** The US Institute of Medicine considers 20 ng/mL enough for bone health in most people, while many labs and the older Endocrine Society guidance use 30 ng/mL as the target. Newer Endocrine Society guidance (2024) advises against routine testing in healthy adults under 75 without a specific reason. Your doctor will interpret your number in the context of your health.`,
    },
    {
      h2: "What does low vitamin D mean?",
      body: `A low vitamin D level means your stores are below what bones need. Over months to years, a significant deficiency can lead to:
- **Weaker bones** (osteomalacia in adults, rickets in children)
- **Higher risk of osteoporosis and fractures**, especially in older adults and women after menopause
- **Low calcium** and a compensating rise in parathyroid hormone

Many people with low vitamin D feel nothing at all. Others mention long-standing body aches, bone pain, muscle weakness or cramps, or tiredness to their doctor. These are common and have many causes, which is why a test helps.

**Common reasons for low vitamin D:**
- Little time outdoors in the middle of the day, or covering most of the skin
- Darker skin, which needs more sun to make the same amount of vitamin D
- Older age — the skin makes less vitamin D
- Obesity — vitamin D is stored in fat and less is available in the blood
- Poor absorption — coeliac disease, inflammatory bowel disease, bariatric surgery
- Chronic liver or kidney disease
- Some medicines that speed up vitamin D breakdown`,
    },
    {
      h2: "Why is vitamin D deficiency so common in India?",
      body: `It surprises many people: India is a sunny country, yet studies across the country consistently find low vitamin D in a large majority of the people tested — in many studies, 70% or more of adults, across cities, villages, ages and income groups.

Several factors explain this:

**1. Indoor lifestyles.** Office work, long commutes and screen time mean many people get almost no midday sun on bare skin.

**2. Skin tone.** Melanin protects against sunburn but also reduces vitamin D production, so brown skin needs longer sun exposure.

**3. Clothing and sun avoidance.** Full-coverage clothing, umbrellas, and a strong cultural preference for avoiding a tan all limit UVB exposure.

**4. Air pollution.** Smog and haze, especially in North Indian winters, filter out UVB rays.

**5. Diet.** The main food sources — oily fish, egg yolks, liver, and fortified foods — are limited in many Indian diets, particularly vegetarian ones. Fortification of milk and oil is still not universal.

**6. Winter in the north.** In northern states, the sun is lower and UVB is weaker from November to February.

Short, regular periods of midday sun on the arms and legs, a diet that includes vitamin D-containing or fortified foods, and treatment advised by your doctor when levels are low are the usual approaches.`,
    },
    {
      h2: "Can vitamin D be too high?",
      body: `Yes. Vitamin D toxicity does not happen from sunlight or food — it happens when supplements are taken in very high amounts or for too long without monitoring. This has become more common in India as high-strength vitamin D products are widely available without a prescription.

A level **above 100 ng/mL** is higher than needed, and **above 150 ng/mL** carries a real risk of toxicity. Toxicity raises blood calcium, which can lead to nausea, vomiting, constipation, excessive thirst, confusion and kidney damage.

If your level is high, stop any vitamin D products and see your doctor, who may check your calcium and kidney function.`,
    },
    {
      h2: "How to prepare for a vitamin D test",
      body: `**No fasting is needed** for a vitamin D test alone. You can test at any time of day.

Tell your doctor if you take any vitamin D or calcium products, including multivitamins and fortified drinks, and when you last took them.

**When to recheck:** vitamin D levels change slowly. After starting treatment, doctors usually recheck after about **3 months**. Testing sooner rarely gives a useful answer.

Results from different labs and test methods can differ by a few ng/mL, so try to use the same lab when tracking your level over time.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your vitamin D is below 20 ng/mL
- You have a low result along with low calcium, high PTH, low bone density, or a fracture
- You have had low vitamin D before and are unsure how long to continue treatment
- Your level is above 100 ng/mL

**Seek prompt care if:**
- Your level is above 150 ng/mL, or you take high-strength vitamin D and develop vomiting, severe constipation, confusion or extreme thirst
- You have bone pain with difficulty walking, or a fracture after a minor fall

Low vitamin D is extremely common and, in most people, easy to correct. The key is treating it under medical guidance rather than guessing the amount.`,
    },
  ],
  relatedLinks: [
    {
      label: "Vitamin D (25-OH) reference page",
      href: "/parameters/vitamin-d-25-oh",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "Understanding your vitamin D results",
      href: "/understand/vitamin-d",
      note: "a short plain-language walk-through of your vitamin D number.",
    },
    {
      label: "Why is vitamin D low in so many Indians?",
      href: "/learn/indian-health/why-is-vitamin-d-low-in-indians",
      note: "the India-specific reasons in more depth.",
    },
    {
      label: "Calcium",
      href: "/parameters/calcium",
      note: "vitamin D controls how much calcium you absorb.",
    },
    {
      label: "Corrected calcium calculator",
      href: "/calculators/corrected-calcium",
      note: "adjust your calcium result for a low albumin.",
    },
    {
      label: "Vitamin B12",
      href: "/parameters/vitamin-b12",
      note: "another deficiency that is very common in India.",
    },
  ],
  sources: [
    "Institute of Medicine. Dietary Reference Intakes for Calcium and Vitamin D. Washington, DC: The National Academies Press; 2011.",
    "Holick MF, et al. Evaluation, treatment, and prevention of vitamin D deficiency: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab. 2011;96(7):1911–1930.",
    "Demay MB, et al. Vitamin D for the prevention of disease: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab. 2024;109(8):1907–1947.",
    "Aparna P, Muthathal S, Nongkynrih B, Gupta SK. Vitamin D deficiency in India. J Family Med Prim Care. 2018;7(2):324–330.",
    "Ritu G, Gupta A. Vitamin D deficiency in India: prevalence, causalities and interventions. Nutrients. 2014;6(2):729–775.",
    "Marcinowska-Suchowierska E, et al. Vitamin D toxicity — a clinical perspective. Front Endocrinol. 2018;9:550.",
  ],
  faqs: [
    {
      q: "What is the normal vitamin D level?",
      a: "Most Indian labs class 30–100 ng/mL (75–250 nmol/L) as sufficient, 20–29 ng/mL as insufficient, and below 20 ng/mL as deficient. Some experts consider 20 ng/mL enough for bone health in most people, so your doctor will interpret the number in context.",
    },
    {
      q: "Is a vitamin D level of 15 ng/mL low?",
      a: "Yes. 15 ng/mL is in the deficient range (below 20 ng/mL). It is a very common result in India. Your doctor may check your calcium and suggest treatment and more sun exposure, then recheck after about 3 months.",
    },
    {
      q: "Do I need to fast for a vitamin D test?",
      a: "No. Fasting is not needed for a vitamin D test. You only need to fast if other tests, such as fasting sugar or a lipid profile, are being done on the same sample.",
    },
    {
      q: "Why is vitamin D low even though I live in a sunny place?",
      a: "Sunshine alone is not enough. Indoor work, covering most of the skin, avoiding midday sun, darker skin tone, air pollution and a diet low in vitamin D all reduce how much your body makes or gets. This is why deficiency is so common in India.",
    },
    {
      q: "What is the difference between vitamin D and vitamin D3 tests?",
      a: "On most Indian reports, 'vitamin D', 'vitamin D3' and '25-OH vitamin D' all refer to the same measurement of 25-hydroxyvitamin D, which reflects your stores. The 1,25-dihydroxyvitamin D test is different — it measures the active hormone and is not used to check for deficiency.",
    },
    {
      q: "Can vitamin D levels be too high?",
      a: "Yes. Levels above 100 ng/mL are higher than needed, and above 150 ng/mL carry a risk of toxicity, which can raise calcium and harm the kidneys. Toxicity comes from taking too much in supplement form, not from sunlight or food.",
    },
    {
      q: "How long does it take for vitamin D to go up?",
      a: "With treatment advised by your doctor, vitamin D levels usually rise over several weeks. Doctors typically recheck after about 3 months to see whether the level has reached the target range.",
    },
  ],
};
