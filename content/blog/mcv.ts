/**
 * content/blog/mcv.ts — Blog article: MCV blood test explained
 * Target keyword: MCV blood test
 */

export interface BlogArticle {
  slug: string;
  title: string;
  h1: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  publishDate: string;
  lastReviewed: string;
  /** Answer-first lede — the direct answer in 2–3 sentences. */
  lede: string;
  sections: { h2: string; body: string }[];
  faqs: { q: string; a: string }[];
  /** Link to the article's own parameter reference page, shown under the lede. */
  parameter?: { href: string; label: string };
  /** Internal links rendered as a "Related tests and guides" block. */
  relatedLinks?: { label: string; href: string; note: string }[];
  /** When set, the page emits MedicalWebPage + MedicalTest schema (not Article). */
  medicalTest?: { name: string; alternateName?: string[]; specialty: string };
  /** Named sources behind the article, listed at the foot of the page. */
  sources?: string[];
}

export const MCV_ARTICLE: BlogArticle = {
  slug: "mcv-blood-test",
  title: "MCV Blood Test: What Your Result Means",
  h1: "MCV Blood Test: What Does Your Result Mean?",
  metaDescription:
    "MCV blood test measures the average size of your red blood cells. High MCV is linked to low B12 or folate. Learn what your MCV result means in plain language.",
  primaryKeyword: "MCV blood test",
  secondaryKeywords: [
    "mean corpuscular volume",
    "MCV high",
    "MCV low",
    "MCV normal range",
    "high MCV causes",
    "MCV blood test results",
  ],
  publishDate: "2026-11-12",
  lastReviewed: "2026-11-12",
  lede:
    "An MCV blood test measures the average size of your red blood cells. A normal MCV sits between 80 and 100 femtolitres (fL). When MCV is high, red cells are larger than usual; when it is low, they are smaller.",
  sections: [
    {
      h2: "What is MCV and why is it tested?",
      body:
        "MCV stands for mean corpuscular volume. It is part of the complete blood count (CBC), a routine panel your doctor orders to check your blood. The test tells the laboratory the average volume of your red blood cells. Red blood cells carry oxygen around your body, and their size matters: unusually large or small cells often point to a cause that your doctor can investigate.\n\nYour doctor may check your MCV as part of a routine health check, to investigate tiredness, weakness, or pale skin, or to monitor a condition already under treatment.",
    },
    {
      h2: "What is the normal MCV range?",
      body:
        "For most adults, a normal MCV is between 80 and 100 fL. Some laboratories use a slightly different range, so the reference interval printed on your report is the right one to compare your result against.\n\nMCV changes little with gender, but it can rise slightly with age. In children, the normal range is lower.",
    },
    {
      h2: "What does a high MCV mean?",
      body:
        "A high MCV (above 100 fL) means your red blood cells are larger than usual. This is called macrocytosis. The most common causes are:\n\n- **Vitamin B12 deficiency** — B12 is needed to make healthy red blood cells. Without enough of it, the cells grow large but cannot divide properly.\n- **Folate (vitamin B9) deficiency** — folate plays a similar role to B12 in red cell production.\n- **Alcohol** — regular heavy drinking interferes with red cell maturation and is a common cause of a raised MCV.\n- **Hypothyroidism** — an underactive thyroid can cause a mild rise in MCV.\n- **Liver disease** — the liver affects how red cells are made and cleared.\n- **Certain medicines** — some drugs used for HIV, cancer, or epilepsy can raise MCV.\n\nA high MCV alone does not confirm any of these conditions. Your doctor will look at the full picture, including other blood tests and your symptoms.",
    },
    {
      h2: "What does a low MCV mean?",
      body:
        "A low MCV (below 80 fL) means your red blood cells are smaller than usual. This is called microcytosis. The most common causes are:\n\n- **Iron-deficiency anaemia** — this is the most frequent cause worldwide. When iron stores are low, the body cannot make haemoglobin properly, and red cells end up small and pale.\n- **Thalassaemia** — a group of inherited blood disorders that affect haemoglobin production.\n- **Anaemia of chronic disease** — long-term inflammatory conditions can cause the body to hold onto iron in a way that limits red cell production.\n\nA low MCV is often picked up on a routine CBC. Your doctor may order iron studies or other tests to find out why.",
    },
    {
      h2: "MCV and anaemia: what is the connection?",
      body:
        "MCV is one of the key tests used to classify anaemia. When your haemoglobin or red cell count is low, the MCV helps point to the cause:\n\n- **Low MCV + low haemoglobin** → likely iron deficiency or thalassaemia\n- **High MCV + low haemoglobin** → likely B12 or folate deficiency, or alcohol\n- **Normal MCV + low haemoglobin** → anaemia of chronic disease, kidney disease, or blood loss\n\nThis classification guides which further tests your doctor orders.",
    },
    {
      h2: "What should you do if your MCV is abnormal?",
      body:
        "An abnormal MCV is a prompt to investigate further — it is not a diagnosis on its own. If your MCV result is outside the reference range, talk to your doctor. They will look at your full blood count, your symptoms, and may order additional blood tests such as B12, folate, iron studies, or thyroid function.\n\nDo not adjust your diet or start supplements without speaking to your doctor first, as the right treatment depends on the cause.",
    },
  ],
  parameter: {
    href: "/parameters/mcv",
    label: "See the full MCV reference page with normal ranges and doctor questions",
  },
  relatedLinks: [
    { label: "MCV reference page", href: "/parameters/mcv", note: "range, what high and low can mean, and questions for your doctor." },
    { label: "Vitamin B12", href: "/parameters/vitamin-b12", note: "a common reason for a high MCV." },
    { label: "Folate", href: "/parameters/folate", note: "the other common reason for a high MCV." },
    { label: "Serum iron", href: "/parameters/serum-iron", note: "the iron circulating in your blood, often checked when MCV is low." },
    { label: "Ferritin", href: "/parameters/ferritin", note: "your stored iron, often the earliest sign of low iron." },
    { label: "Haemoglobin", href: "/parameters/hemoglobin", note: "the oxygen-carrying protein MCV is read alongside." },
    { label: "Iron-rich foods", href: "/foods/iron-rich-foods", note: "everyday foods that help you keep up your iron intake." },
  ],
  faqs: [
    {
      q: "Is MCV the same as haemoglobin?",
      a: "No. Haemoglobin measures the total amount of oxygen-carrying protein in your blood. MCV measures the average size of individual red blood cells. Both are part of the complete blood count.",
    },
    {
      q: "Can MCV be high without anaemia?",
      a: "Yes. MCV can be elevated even when haemoglobin and red cell count are normal. This is sometimes seen with heavy alcohol use, B12 deficiency in its early stages, or certain medicines.",
    },
    {
      q: "Does high MCV mean I have cancer?",
      a: "No. A high MCV is most commonly caused by B12 or folate deficiency, alcohol, or certain medicines. Cancer is not a typical cause of a raised MCV. Your doctor will investigate the most likely causes first.",
    },
    {
      q: "How is MCV different from MCH?",
      a: "MCV measures the volume (size) of red blood cells. MCH (mean corpuscular haemoglobin) measures the average amount of haemoglobin inside each red cell. Both are on the standard blood count report and are often looked at together.",
    },
    {
      q: "Does a normal MCV rule out anaemia?",
      a: "No. MCV can be normal even when haemoglobin is low, for example with long-term illness, kidney disease or recent blood loss. Your doctor reads MCV together with your haemoglobin and the rest of your blood count.",
    },
    {
      q: "Can food change a high or low MCV?",
      a: "Only if the cause is a shortage of vitamin B12, folate or iron, and only once your doctor has confirmed it. Everyday foods rich in these nutrients can support your intake, but a change in diet or any supplement should follow your doctor's advice.",
    },
  ],
};
