/**
 * content/blog/mch.ts — Blog article: MCH blood test explained
 * Target keyword: MCH blood test
 */
import type { BlogArticle } from "./mcv";

export const MCH_ARTICLE: BlogArticle = {
  slug: "mch-blood-test",
  title: "MCH Blood Test: What Your Result Means",
  h1: "MCH Blood Test: What Does Your Result Mean?",
  metaDescription:
    "MCH blood test measures the average amount of haemoglobin in each red blood cell. Learn what high and low MCH results mean and what causes them.",
  primaryKeyword: "MCH blood test",
  secondaryKeywords: [
    "mean corpuscular haemoglobin",
    "MCH high",
    "MCH low",
    "MCH normal range",
    "MCH blood test results",
    "low MCH anaemia",
  ],
  publishDate: "2026-11-12",
  lastReviewed: "2026-11-12",
  lede:
    "An MCH blood test measures the average amount of haemoglobin packed into each red blood cell. A normal MCH is between 27 and 33 picograms (pg). A result outside this range is usually a prompt for further tests.",
  sections: [
    {
      h2: "What is MCH and why is it tested?",
      body:
        "MCH stands for mean corpuscular haemoglobin. It is part of the complete blood count (CBC), a standard panel ordered to check the health of your blood. The test tells the laboratory the average weight of haemoglobin inside each red blood cell. Haemoglobin is the protein that carries oxygen from your lungs to your tissues.\n\nMCH is usually interpreted alongside MCV (the size of red cells) and MCHC (the concentration of haemoglobin). Together, these three values help classify anaemia and guide further investigation.",
    },
    {
      h2: "What is the normal MCH range?",
      body:
        "For most adults, a normal MCH is between 27 and 33 picograms (pg) per cell. Some laboratories may use a slightly different reference range, so compare your result against the range printed on your own report.\n\nMCH does not vary significantly with gender but can be affected by altitude, hydration, and certain medicines.",
    },
    {
      h2: "What does a low MCH mean?",
      body:
        "A low MCH (below 27 pg) means each red blood cell carries less haemoglobin than usual. This is called hypochromia. The most common causes are:\n\n- **Iron-deficiency anaemia** — this is the most frequent cause. Without enough iron, the body cannot make adequate haemoglobin, so each cell ends up with less.\n- **Thalassaemia** — inherited disorders of haemoglobin production that lead to small, pale red cells.\n- **Anaemia of chronic disease** — long-term inflammatory conditions can interfere with iron use and reduce haemoglobin per cell.\n\nA low MCH almost always occurs alongside a low MCV (small cells). Your doctor will likely order iron studies and sometimes a haemoglobin electrophoresis to find the cause.",
    },
    {
      h2: "What does a high MCH mean?",
      body:
        "A high MCH (above 33 pg) means each red blood cell carries more haemoglobin than usual. This tends to occur when cells are larger than normal (macrocytosis). Common causes include:\n\n- **Vitamin B12 deficiency** — without B12, red cells enlarge and pack in more haemoglobin.\n- **Folate (vitamin B9) deficiency** — folate plays a similar role to B12 in red cell maturation.\n- **Hypothyroidism** — an underactive thyroid can lead to larger red cells.\n- **Alcohol** — regular heavy drinking affects red cell production and commonly raises MCH.\n\nA high MCH almost always occurs alongside a high MCV. If both are raised, your doctor will check B12, folate, thyroid function, and ask about alcohol intake.",
    },
    {
      h2: "How is MCH different from MCHC and MCV?",
      body:
        "These three values are often confused:\n\n- **MCV** (mean corpuscular volume) — the average size (volume) of red cells, measured in femtolitres (fL).\n- **MCH** (mean corpuscular haemoglobin) — the average amount of haemoglobin per cell, measured in picograms (pg).\n- **MCHC** (mean corpuscular haemoglobin concentration) — the average concentration of haemoglobin within each cell, measured in g/dL.\n\nMCH and MCV usually move together because larger cells tend to hold more haemoglobin. MCHC can flag cells that are pale (low MCHC, as in iron deficiency) or abnormally concentrated (high MCHC, as in hereditary spherocytosis).",
    },
    {
      h2: "What should you do if your MCH is abnormal?",
      body:
        "An abnormal MCH is a signal for further investigation — it is not a diagnosis. If your MCH is outside the reference range, your doctor will review your full blood count and may order iron studies, B12 and folate levels, and thyroid tests.\n\nDo not start iron supplements or other treatments without guidance from your doctor. Iron supplements can be harmful in people who do not have iron deficiency, and the right treatment depends on identifying the underlying cause.",
    },
  ],
  parameter: {
    href: "/parameters/mch",
    label: "See the full MCH reference page with normal ranges and doctor questions",
  },
  relatedLinks: [
    { label: "MCH reference page", href: "/parameters/mch", note: "range, what high and low can mean, and questions for your doctor." },
    { label: "MCV reference page", href: "/parameters/mcv", note: "the size of your red blood cells, read alongside MCH." },
    { label: "Haemoglobin", href: "/parameters/hemoglobin", note: "the oxygen-carrying protein MCH measures inside each cell." },
    { label: "Serum iron", href: "/parameters/serum-iron", note: "the iron in your blood, often checked when MCH is low." },
    { label: "Ferritin", href: "/parameters/ferritin", note: "your stored iron." },
    { label: "MCV blood test guide", href: "/blog/mcv-blood-test", note: "the companion guide to red cell size." },
  ],
  faqs: [
    {
      q: "Can MCH be low without anaemia?",
      a: "Yes. MCH can be below the reference range even when haemoglobin is still within the normal range. This can be an early sign of iron deficiency or thalassaemia trait, which your doctor can investigate further.",
    },
    {
      q: "Does a low MCH mean I need iron tablets?",
      a: "Not necessarily. A low MCH often goes with iron deficiency, but it can also occur in thalassaemia. Taking iron when thalassaemia is the cause does not help and can cause excess iron to accumulate. Always ask your doctor before starting supplements.",
    },
    {
      q: "Is MCH the same as haemoglobin?",
      a: "No. Haemoglobin measures the total concentration of haemoglobin in your blood (in g/dL). MCH measures the average amount of haemoglobin inside each individual red blood cell (in picograms). Both are on the standard blood count report.",
    },
    {
      q: "What happens if MCH is ignored?",
      a: "An abnormal MCH on its own is rarely urgent. However, if it reflects an ongoing deficiency — such as low B12 or iron — leaving it untreated can lead to worsening anaemia and symptoms. If your MCH is flagged, follow it up with your doctor.",
    },
  ],
};
