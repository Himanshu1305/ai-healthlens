/**
 * content/blog/lipid-profile.ts — Blog article: Lipid profile test explained
 * Target keyword: lipid profile test
 *
 * India focus: atherogenic dyslipidaemia (low HDL, high triglycerides),
 * ICMR-INDIAB burden, earlier heart disease in South Asians, Lp(a).
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const LIPID_PROFILE_ARTICLE: BlogArticle = {
  slug: "lipid-profile-test",
  title: "Lipid Profile Test: Normal Cholesterol, LDL, HDL and Triglycerides",
  h1: "Lipid Profile Test: How to Read Your Cholesterol Report",
  metaDescription:
    "A lipid profile measures total cholesterol, LDL, HDL and triglycerides. Normal: total below 200 mg/dL, LDL below 100, HDL above 40 (men) or 50 (women), triglycerides below 150. Full chart and India-specific heart risk.",
  primaryKeyword: "lipid profile test",
  secondaryKeywords: [
    "lipid profile normal range",
    "cholesterol test",
    "LDL normal range",
    "HDL normal range",
    "triglycerides normal range",
    "lipid profile fasting",
    "non-HDL cholesterol",
    "VLDL",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "A lipid profile is a blood test that measures the fats in your blood: total cholesterol, LDL ('bad') cholesterol, HDL ('good') cholesterol and triglycerides. In general, total cholesterol below 200 mg/dL, LDL below 100 mg/dL, HDL above 40 mg/dL in men or 50 mg/dL in women, and triglycerides below 150 mg/dL are considered desirable — but your ideal LDL depends on your overall heart risk.",
  parameter: {
    href: "/parameters/ldl-cholesterol",
    label: "See the full LDL cholesterol reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Lipid profile",
    alternateName: ["Lipid panel", "Cholesterol test", "Fasting lipid profile", "Lipid profile test"],
    specialty: "Cardiology",
  },
  sections: [
    {
      h2: "What does a lipid profile measure?",
      body: `Cholesterol and triglycerides are fats (lipids) your body needs to build cells and store energy. Because fat does not mix with blood, it travels inside particles called **lipoproteins**. Too much of the wrong kind can build up in the walls of arteries over years, narrowing them and raising the risk of heart attack and stroke.

A standard Indian lipid profile report usually includes:

| Line on report | What it is |
|---|---|
| Total cholesterol | All the cholesterol in your blood |
| LDL cholesterol | "Bad" cholesterol — the main driver of artery plaque |
| HDL cholesterol | "Good" cholesterol — helps remove cholesterol from arteries |
| Triglycerides | Fat from food and excess calories, stored for energy |
| VLDL cholesterol | Carries triglycerides; usually calculated as triglycerides ÷ 5 |
| Non-HDL cholesterol | Total minus HDL — all the artery-clogging cholesterol |
| TC/HDL and LDL/HDL ratios | Simple risk ratios |

Many labs **calculate** LDL from the other numbers (the Friedewald formula) rather than measuring it directly. This becomes unreliable when triglycerides are above about 400 mg/dL, so a direct LDL test may be needed then.`,
    },
    {
      h2: "What are the normal lipid profile values?",
      body: `These ranges come from the US National Cholesterol Education Program (NCEP ATP III), which most Indian labs print on reports. All values are in mg/dL.

| Test | Desirable | Borderline | High |
|---|---|---|---|
| Total cholesterol | Below 200 | 200–239 | 240 or above |
| LDL cholesterol | Below 100 | 130–159 | 160 or above (190+ very high) |
| HDL cholesterol | 60 or above (protective) | 40–59 | Low: below 40 (men), below 50 (women) |
| Triglycerides | Below 150 | 150–199 | 200–499 (500+ very high) |
| Non-HDL cholesterol | Below 130 | 130–159 | 160 or above |

An LDL of 100–129 mg/dL is called **near-optimal**.

**Your target is personal.** These are population ranges. If you have diabetes, kidney disease, previous heart disease, or several risk factors, your doctor will usually aim for a **lower LDL** — for example below 70 mg/dL, or even below 55 mg/dL in people at very high risk. Indian expert groups such as the Lipid Association of India recommend stricter targets for many Indians because of their higher baseline risk.`,
    },
    {
      h2: "What does high cholesterol or high triglycerides mean?",
      body: `**High LDL or non-HDL cholesterol** means more cholesterol is available to build up in artery walls. The higher it is, and the longer it stays high, the greater the risk of heart attack and stroke. High LDL causes no feeling at all — the only way to know is a blood test.

**Common reasons for high LDL:**
- Diet high in saturated fat (ghee, butter, vanaspati, fried snacks, processed meat) and trans fats
- Excess weight and low physical activity
- Family history — **familial hypercholesterolaemia** causes very high LDL (often above 190 mg/dL) from a young age
- Underactive thyroid, kidney disease, some medicines

**High triglycerides** are strongly linked to:
- Excess refined carbohydrates and sugar — white rice, maida, sweets, sugary drinks
- Alcohol
- Excess weight, especially around the waist
- Poorly controlled diabetes

Triglycerides above **500 mg/dL** increase the risk of pancreatitis and need prompt attention, and above **1,000 mg/dL** is urgent.

**Low HDL** is often linked to excess weight, inactivity, smoking, high-carbohydrate diets and diabetes.`,
    },
    {
      h2: "The Indian cholesterol pattern",
      body: `Heart disease tends to strike Indians about 5–10 years earlier than people in Western countries, and the typical Indian lipid report looks different too.

The **ICMR-INDIAB-17** national study found some form of abnormal cholesterol or triglycerides in roughly **four out of five Indian adults**, with **low HDL** the most common problem.

The pattern doctors see most often is called **atherogenic dyslipidaemia**:
- **Low HDL**
- **High triglycerides**
- LDL that may look "normal" but is made up of **small, dense particles** that damage arteries more easily

This is why a "normal" total cholesterol can be falsely reassuring. Two numbers on your report help capture the risk better:
- **Non-HDL cholesterol** — total minus HDL; it counts all the harmful particles
- **TC/HDL ratio** — a ratio above about 4.5–5 suggests higher risk

**Lipoprotein(a)** — a genetically determined particle — is also more often raised in South Asians. It is not part of a routine lipid profile, but checking it once in a lifetime is increasingly recommended, especially if heart disease runs in your family.`,
    },
    {
      h2: "Do you need to fast for a lipid profile?",
      body: `**Not always.** Many international guidelines now accept a **non-fasting** lipid profile for routine checks, because total cholesterol, HDL and LDL change very little after a normal meal.

A **fasting** sample (usually 9–12 hours, water allowed) is still preferred when:
- A previous non-fasting triglyceride result was above 400 mg/dL
- You are being checked for very high triglycerides or pancreatitis risk
- Your lab or doctor specifically asks for it — many Indian labs still request fasting by default

Avoid alcohol and a very heavy or fatty meal the evening before, as both can raise triglycerides.

**How often to test:** adults are generally advised to have a lipid profile at least every 4–6 years from their 20s, and more often (often yearly) if you have diabetes, high blood pressure, excess weight, a family history of early heart disease, or are on treatment.`,
    },
    {
      h2: "How to improve your lipid profile",
      body: `Lifestyle changes can make a real difference, especially to triglycerides and HDL:

- **Cut refined carbohydrates and sugar** — the biggest lever for high triglycerides in Indian diets
- **Replace saturated and trans fats** — less ghee, butter, vanaspati and deep-fried food; more nuts, seeds, mustard or groundnut oil in moderation
- **Eat more fibre** — oats, dals, beans, vegetables and fruit help lower LDL
- **Move regularly** — at least 150 minutes a week of brisk walking or similar activity raises HDL and lowers triglycerides
- **Lose excess weight**, especially around the waist
- **Limit alcohol and stop smoking**

If your LDL stays high or your overall risk is high, your doctor may also recommend cholesterol-lowering medicine. That decision depends on your full risk profile, not just one number.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your LDL is 160 mg/dL or higher, or 130 mg/dL or higher with diabetes or other risk factors
- Your triglycerides are above 200 mg/dL
- Your HDL is below 40 mg/dL (men) or 50 mg/dL (women)
- Anyone in your family had a heart attack or stroke before age 55 (men) or 65 (women)

**Seek prompt care if:**
- Your LDL is 190 mg/dL or higher — this may be an inherited condition that affects your family members too
- Your triglycerides are above 500 mg/dL, especially with abdominal pain

**Seek emergency care immediately** for chest pain or pressure, pain spreading to the arm, jaw or back, sudden breathlessness, or sudden weakness or difficulty speaking.`,
    },
  ],
  relatedLinks: [
    {
      label: "LDL cholesterol reference page",
      href: "/parameters/ldl-cholesterol",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "HDL cholesterol",
      href: "/parameters/hdl-cholesterol",
      note: "the protective cholesterol — often low in Indians.",
    },
    {
      label: "Triglycerides",
      href: "/parameters/triglycerides",
      note: "the fat most affected by sugar, refined carbs and alcohol.",
    },
    {
      label: "Non-HDL cholesterol",
      href: "/parameters/non-hdl-cholesterol",
      note: "all the artery-clogging cholesterol in one number.",
    },
    {
      label: "Cholesterol ratio calculator",
      href: "/calculators/cholesterol-ratio",
      note: "work out your TC/HDL, LDL/HDL and non-HDL values.",
    },
    {
      label: "Understanding your lipid profile test",
      href: "/understand/lipid-profile-test",
      note: "a short plain-language walk-through of the panel.",
    },
    {
      label: "Lipoprotein(a)",
      href: "/parameters/lipoprotein-a",
      note: "an inherited risk factor more common in South Asians.",
    },
    {
      label: "CRP blood test guide",
      href: "/blog/crp-blood-test",
      note: "hs-CRP adds inflammation to the heart-risk picture.",
    },
  ],
  sources: [
    "National Cholesterol Education Program (NCEP) Expert Panel. Third Report on Detection, Evaluation, and Treatment of High Blood Cholesterol in Adults (Adult Treatment Panel III). Circulation. 2002;106(25):3143–3421.",
    "Grundy SM, et al. 2018 AHA/ACC guideline on the management of blood cholesterol. Circulation. 2019;139(25):e1082–e1143.",
    "Puri R, et al. Lipid Association of India 2023 update on cardiovascular risk assessment and lipid management in Indian patients: Consensus statement IV. J Clin Lipidol. 2024;18(3):e351–e373.",
    "Anjana RM, et al. Metabolic non-communicable disease health report of India: the ICMR-INDIAB national cross-sectional study (ICMR-INDIAB-17). Lancet Diabetes Endocrinol. 2023;11(7):474–489.",
    "Nordestgaard BG, et al. Fasting is not routinely required for determination of a lipid profile. Eur Heart J. 2016;37(25):1944–1958.",
    "Kronenberg F, et al. Lipoprotein(a) in atherosclerotic cardiovascular disease and aortic stenosis: a European Atherosclerosis Society consensus statement. Eur Heart J. 2022;43(39):3925–3946.",
  ],
  faqs: [
    {
      q: "What is the normal range for a lipid profile?",
      a: "Generally desirable values are: total cholesterol below 200 mg/dL, LDL below 100 mg/dL, HDL 40 mg/dL or more in men and 50 mg/dL or more in women (60+ is protective), and triglycerides below 150 mg/dL. Your doctor may set a lower LDL target if your heart risk is higher.",
    },
    {
      q: "Is fasting required for a lipid profile test?",
      a: "Not always. A non-fasting lipid profile is acceptable for many routine checks. Fasting for 9–12 hours is still preferred if your triglycerides were previously very high or if your lab asks for it. Avoid alcohol and heavy, fatty meals the evening before.",
    },
    {
      q: "What is a dangerous LDL level?",
      a: "An LDL of 190 mg/dL or higher is considered very high and may point to an inherited condition called familial hypercholesterolaemia, which needs medical review and family testing. For people with diabetes or heart disease, doctors often treat at much lower LDL levels.",
    },
    {
      q: "Can I have high cholesterol and feel fine?",
      a: "Yes. High cholesterol causes no feeling at all. The first sign can be a heart attack or stroke years later, which is why regular lipid profile tests matter, especially if you have diabetes, high blood pressure or a family history of heart disease.",
    },
    {
      q: "Why do Indians have low HDL?",
      a: "Low HDL is very common in India. It is linked to diets high in refined carbohydrates, low physical activity, excess weight around the waist, insulin resistance and genetic factors. Regular exercise, weight loss and cutting refined carbs and sugar can help raise it.",
    },
    {
      q: "What is VLDL in a lipid profile?",
      a: "VLDL (very-low-density lipoprotein) carries triglycerides in the blood. Most labs calculate it as triglycerides divided by 5, so it rises and falls with your triglycerides. A normal VLDL is usually below about 30 mg/dL.",
    },
    {
      q: "How quickly can cholesterol levels change?",
      a: "Triglycerides can fall within days to weeks of cutting sugar, refined carbs and alcohol. LDL usually takes several weeks to months of diet and activity changes to show a clear fall. Doctors typically repeat the lipid profile after about 6–12 weeks of a change in lifestyle or treatment.",
    },
  ],
};
