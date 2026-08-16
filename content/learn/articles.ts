/**
 * content/learn/articles.ts — learn articles as TypeScript (Workers rule: no
 * MDX filesystem reads). Content is authored as trusted in-repo HTML strings so
 * it bundles into the deployment. Same pattern as the legal content module.
 *
 * Content quality rules: answer-first, question-form H2 headings, an FAQ block,
 * inline citations `[Source, Year]`, and `reviewed: false` until founder review.
 * No product/brand name in the body (brand comes from lib/brand.ts in chrome).
 */
import { CATEGORIES, type CategorySlug } from "@/content/learn/categories";

export interface Article {
  slug: string;
  category: CategorySlug;
  title: string;
  description: string; // 120-155 chars for meta
  keywords: string[]; // primary keyword first
  /** Day 8 (Phase 0.6): SEO keyword targeting (optional; defaults from keywords). */
  primaryKeyword?: string;
  secondaryKeywords?: string[];
  /** Day 8: publish gating; default 'production'. */
  publishEnv?: "staging" | "production";
  reviewed: boolean; // false until founder reviews
  publishedAt: string; // ISO date
  relatedParameters: string[]; // canonical parameter names from the catalog
  content: string; // full article as an HTML string
}

export const ARTICLES: Article[] = [
  {
    slug: "what-does-ldl-cholesterol-mean",
    category: "understanding-results",
    title: "What does LDL cholesterol mean in your blood test?",
    description:
      "LDL is the “bad” cholesterol on your lipid profile. Learn what it means, normal ranges in India, and what a high LDL result may suggest.",
    keywords: [
      "LDL cholesterol blood test",
      "what is LDL",
      "LDL normal range India",
    ],
    reviewed: false,
    publishedAt: "2026-08-14",
    relatedParameters: ["LDL Cholesterol"],
    content: `
<p><strong>LDL cholesterol is the “bad” cholesterol your blood test measures. Higher levels are linked to a greater chance of heart and blood-vessel problems over time.</strong> The number on your report shows how much LDL is in your blood. That helps you and your doctor see whether it sits in a healthy range for you.</p>

<h2>What is LDL cholesterol?</h2>
<p>LDL stands for low-density lipoprotein. Lipoproteins are tiny particles that carry cholesterol around your body. Cholesterol is a waxy, fat-like substance. LDL particles deliver cholesterol to your cells. But when there is more than the body needs, the extra can build up inside artery walls [WHO, 2021].</p>

<h2>Why is LDL measured?</h2>
<p>LDL is measured as part of a lipid profile (a fat panel). It is one of the clearest signs of long-term heart risk. In large studies, lowering high LDL is linked to fewer heart problems [AHA/ACC, 2018].</p>

<h2>What is a normal LDL range in India?</h2>
<p>Many Indian labs report an optimal LDL of <strong>less than 100 mg/dL</strong>. They regard 100–129 mg/dL as near-optimal [Lipid Association of India, 2020]. The Lipid Association of India advises stricter targets for people at higher risk. This reflects the earlier onset of heart disease seen in South Asians [Lipid Association of India, 2016]. Global guidance is broadly similar. Under 100 mg/dL is generally seen as desirable [AHA/ACC, 2018]. Read your lab's printed range first, because methods and cut-offs vary between labs.</p>

<h2>What does a high LDL result mean?</h2>
<p>A high LDL value on its own does not mean you have a disease. It is one piece of a bigger picture. That picture also includes blood pressure, blood sugar, family history, and lifestyle. It is a signal worth understanding and discussing with your doctor. It is not a reason to panic. Your doctor weighs LDL alongside your overall risk to decide what, if anything, to do next.</p>

<h2>What can influence your LDL?</h2>
<ul>
<li>A diet high in saturated and trans fats.</li>
<li>Low physical activity.</li>
<li>Body weight and waist size.</li>
<li>Genetics and family history.</li>
<li>Some conditions, such as an underactive thyroid [WHO, 2021].</li>
</ul>

<h2>Frequently asked questions</h2>
<h3>Is a higher LDL always bad?</h3>
<p>Not automatically. LDL is read in the context of your total heart risk. So two people with the same number can get very different advice [AHA/ACC, 2018].</p>
<h3>Can LDL be lowered without medication?</h3>
<p>For some people, changes to diet, activity, and weight lower LDL a lot. Others may need more support. This is a conversation to have with your doctor.</p>
<h3>Do I need to fast before an LDL test?</h3>
<p>LDL was traditionally measured after fasting. But many labs now accept non-fasting samples for routine checks [Lipid Association of India, 2020]. Follow your lab's instructions.</p>
`,
  },
  {
    slug: "why-is-vitamin-d-low-in-indians",
    category: "indian-health",
    title: "Why is Vitamin D low in so many Indians?",
    description:
      "Vitamin D deficiency is very common in India despite plenty of sunshine. Learn why, what the ranges mean, and what a low result may suggest.",
    keywords: [
      "vitamin d deficiency India",
      "low vitamin D blood test",
      "vitamin d normal range",
    ],
    reviewed: false,
    publishedAt: "2026-08-14",
    relatedParameters: ["Vitamin D (25-OH)"],
    content: `
<p><strong>Low Vitamin D is very common in India. Studies have reported a Vitamin D deficiency in a large share of the population, even though the country gets plenty of sunshine.</strong> There are a few main reasons. You may get little sun on your skin. Naturally darker skin needs more sun to make Vitamin D. Many diets are low in it. And air pollution blocks the UVB rays that make it.</p>

<h2>How common is low Vitamin D in India?</h2>
<p>Low Vitamin D has been reported across all age groups and regions of India. It shows up in both rural and urban groups [Indian J Endocrinol Metab, 2018]. It is one of the most often flagged results on routine blood tests here.</p>

<h2>Why is it so common despite the sun?</h2>
<ul>
<li><strong>Less sun on skin:</strong> indoor work, clothing that covers most of the body, and staying out of midday heat all cut sun exposure [ICMR, 2010].</li>
<li><strong>Skin tone:</strong> more melanin means the skin needs longer in the sun to make the same amount of Vitamin D [WHO, 2021].</li>
<li><strong>Diet:</strong> very few foods naturally contain Vitamin D. Fortified foods are less common in Indian diets [Indian J Endocrinol Metab, 2018].</li>
<li><strong>Air pollution:</strong> haze in many Indian cities filters out the UVB rays [ICMR, 2010].</li>
</ul>

<h2>What do Vitamin D ranges mean?</h2>
<p>A common lab framework reads Vitamin D (25-OH) in three bands. It is deficient below 20 ng/mL. It is insufficient at 20–29 ng/mL. It is sufficient at 30 ng/mL or above [Endocrine Society, 2011]. Exact cut-offs vary between labs and guidelines. So read the range printed on your own report.</p>

<h2>What might a low result suggest?</h2>
<p>A low Vitamin D result is informational. It points to a common, correctable pattern rather than a diagnosis. Vitamin D supports bone health and other functions. So a low value is usually worth discussing with your doctor. Your doctor can weigh your symptoms, diet, and sun exposure [Endocrine Society, 2011].</p>

<h2>Frequently asked questions</h2>
<h3>Does living in a sunny city mean my Vitamin D is fine?</h3>
<p>Not necessarily. Low Vitamin D is common even in sunny regions. That is because so little sunlight actually reaches the skin [Indian J Endocrinol Metab, 2018].</p>
<h3>Can I raise Vitamin D through food alone?</h3>
<p>Diet helps. But for many people, sensible sun exposure and, where advised, supplements play a larger role. Your doctor can suggest what fits you.</p>
<h3>How often should Vitamin D be rechecked?</h3>
<p>That depends on your result and what you and your doctor decide to change. Ask them for a re-check timeline that suits your situation.</p>
`,
  },
  {
    slug: "understanding-your-thyroid-test-tsh",
    category: "understanding-results",
    title: "Understanding your thyroid test (TSH)",
    description:
      "TSH is the most common first check of thyroid function. Learn what it measures, normal ranges, and what high or low TSH may mean.",
    keywords: [
      "TSH blood test what does it mean",
      "thyroid test normal range",
      "high TSH low TSH",
    ],
    reviewed: false,
    publishedAt: "2026-08-14",
    relatedParameters: ["TSH"],
    content: `
<p><strong>TSH (thyroid-stimulating hormone) is a message from your pituitary gland. It tells your thyroid how hard to work. It is the most common first blood test of thyroid function.</strong> As a rule of thumb, a high TSH often points to an underactive thyroid. A low TSH points to an overactive one. But the number is always read alongside your symptoms and other tests.</p>

<h2>What does TSH measure?</h2>
<p>TSH is made by the pituitary gland to control the thyroid. When thyroid hormone levels fall, the pituitary releases more TSH to push the thyroid. When they rise, it releases less. That feedback loop is why TSH is such a sensitive first check [American Thyroid Association, 2014].</p>

<h2>What is a normal TSH range?</h2>
<p>Many labs use a reference range of roughly <strong>0.4 to 4.0 mIU/L</strong>. The exact range varies by lab, test method, age, and pregnancy status [American Thyroid Association, 2014]. Always read the range printed on your own report.</p>

<h2>What does a high TSH mean?</h2>
<p>A high TSH suggests the pituitary is working harder to push a thyroid that may be underactive. Doctors call this hypothyroidism. On its own it is a signal to discuss, not a diagnosis. Your doctor may look at free T4 and your symptoms before deciding anything [American Thyroid Association, 2014].</p>

<h2>What does a low TSH mean?</h2>
<p>A low TSH can suggest an overactive thyroid, called hyperthyroidism. Here thyroid hormone is high, so the pituitary dials back. Again, it is read with other tests and how you feel [American Thyroid Association, 2014].</p>

<h2>When should TSH be rechecked?</h2>
<p>TSH can shift with illness, medication, and time of day. So a single borderline value is often repeated before any conclusions. Ask your doctor when a re-check makes sense for you.</p>

<h2>Frequently asked questions</h2>
<h3>Does a slightly high TSH mean I need medication?</h3>
<p>Not necessarily. A mildly raised TSH is often rechecked. It is weighed alongside symptoms and other thyroid tests before any decision [American Thyroid Association, 2014].</p>
<h3>Can anything temporarily change my TSH?</h3>
<p>Yes. Recent illness, some medicines, and even the time of the blood draw can nudge TSH. This is one reason results are read in context.</p>
<h3>Do I need to fast for a TSH test?</h3>
<p>Fasting is not usually required for TSH. But follow your lab's specific instructions, especially if other tests are done at the same time.</p>
`,
  },
  {
    slug: "how-to-read-your-blood-test-report",
    category: "understanding-results",
    title: "How to read your blood test report",
    description:
      "A blood test report lists each value next to a reference range. Learn what ranges, H/L flags, and units mean — and what to do next.",
    keywords: [
      "how to read blood test report",
      "understand lab report India",
      "blood test results explained",
    ],
    reviewed: false,
    publishedAt: "2026-08-14",
    relatedParameters: [],
    content: `
<p><strong>The quickest way to read a blood test report is to look at each result next to its reference range. Anything marked H (high) or L (low) sits outside that lab's range.</strong> The reference range is the key to your report, not a single universal number. And it can differ from one lab to another.</p>

<h2>What is a reference range?</h2>
<p>A reference range is the band of values seen in most healthy people for that test. It is set on that lab's own equipment. It is usually printed right next to your result. A value just outside the range is common. It is not automatically a problem [WHO, 2021].</p>

<h2>Why do ranges differ between labs?</h2>
<p>Different labs use different machines, methods, and groups of people to set the range. So the "normal" band can vary [WHO, 2021]. This is why you should compare a value to the range on the same report. That matters more than a number you found online.</p>

<h2>What do the H and L flags mean?</h2>
<p>Most reports flag results that fall outside the reference range. <strong>H</strong> means above the range. <strong>L</strong> means below it. A flag simply means "worth a closer look." It does not mean something is wrong. Many flags are mild and expected.</p>

<h2>What do the units mean?</h2>
<p>Units (like mg/dL, g/dL, or mIU/L) tell you the scale of the measurement. Different labs can report the same substance in different units. That changes the numbers, even though the meaning is the same. Always pair a value with its unit and range.</p>

<h2>What should I do with an out-of-range value?</h2>
<p>Note which values are flagged and by how much. Then bring the full report to your doctor. Context is what turns a single number into useful information. That means your history, symptoms, and other results.</p>

<h2>Frequently asked questions</h2>
<h3>Is one out-of-range value something to worry about?</h3>
<p>Usually not on its own. Small shifts are common. They are read alongside the rest of your report and your health history [WHO, 2021].</p>
<h3>Why is my result different from a friend's "normal"?</h3>
<p>Ranges depend on the lab, method, age, and sex. So two "normal" values can look different. Compare against the range on your own report.</p>
<h3>Should I retest if a value is slightly off?</h3>
<p>Sometimes a repeat test is helpful, especially for borderline values. Your doctor can advise whether and when to recheck.</p>
`,
  },
  {
    slug: "5-questions-to-ask-your-doctor",
    category: "prepare-for-doctor",
    title: "5 questions to ask your doctor about your blood test",
    description:
      "Turn your blood test into a plan. Five specific, practical questions to ask your doctor so you leave the appointment with clear next steps.",
    keywords: [
      "questions to ask doctor blood test",
      "prepare for doctor appointment",
      "blood test results doctor",
    ],
    reviewed: false,
    publishedAt: "2026-08-14",
    relatedParameters: [],
    content: `
<p><strong>The most useful questions turn a result into a plan. Ask what a result means for you specifically. Ask whether it needs rechecking, and what could have affected it. Ask what you can change, and what the next step is.</strong> Write these down before your appointment. That helps you leave with clarity rather than more worry.</p>

<h2>1. What does this result mean for me specifically?</h2>
<p>The same value can mean different things for different people. Asking your doctor to interpret it in the context of your age, history, and symptoms is more useful than any general range [WHO, 2021].</p>

<h2>2. Does this need to be rechecked, and when?</h2>
<p>Some values shift with time, illness, or how the sample was taken, so a single result is not always the full story. A clear re-check timeline prevents both over-worry and missed follow-up.</p>

<h2>3. Could anything have affected this result?</h2>
<p>Fasting status, recent illness, medicines, supplements, and even the time of day can influence some tests. Mentioning these helps your doctor read the number correctly.</p>

<h2>4. What can I change that would actually make a difference?</h2>
<p>Ask which specific, realistic changes — in diet, activity, sleep, or habits — are most likely to help your particular results, rather than generic advice.</p>

<h2>5. What is the next step, and what should prompt me to come back sooner?</h2>
<p>Clarify the plan and the warning signs. Knowing what would make you return early turns a report into a clear, calm course of action.</p>

<h2>Frequently asked questions</h2>
<h3>Should I bring the printed report to the appointment?</h3>
<p>Yes — bringing the full report, with its reference ranges and units, gives your doctor the complete context to interpret each value.</p>
<h3>What if I don't understand the answer?</h3>
<p>Ask your doctor to explain it in plain language, or to write down the key point. It is completely reasonable to ask for clarity.</p>
<h3>Is it okay to ask about every flagged value?</h3>
<p>Absolutely. Understanding each flag — even the mild ones — helps you and your doctor decide together what matters.</p>
`,
  },
];

/** Day 8: every article carries populated keyword fields (default from keywords[]). */
function withKeywordFields(a: Article): Article {
  return {
    ...a,
    primaryKeyword: a.primaryKeyword ?? a.keywords[0],
    secondaryKeywords: a.secondaryKeywords ?? a.keywords.slice(1),
  };
}

export function getAllArticles(): Article[] {
  return ARTICLES.map(withKeywordFields);
}

export function getArticleBySlug(
  category: string,
  slug: string,
): Article | null {
  return (
    ARTICLES.find((a) => a.category === category && a.slug === slug) ?? null
  );
}

export function getArticlesByCategory(category: string): Article[] {
  return ARTICLES.filter((a) => a.category === category);
}

/** Find an article by slug alone (used when only the slug is known). */
export function findArticleBySlug(slug: string): Article | null {
  return ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function categoryTitle(category: string): string {
  return category in CATEGORIES
    ? CATEGORIES[category as CategorySlug].title
    : category;
}
