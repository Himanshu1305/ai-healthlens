/**
 * content/blog/thyroid-profile.ts — Blog article: Thyroid profile test explained
 * Target keyword: thyroid profile test
 *
 * Covers T3, T4, TSH and free hormones as a panel and the result patterns.
 * Complements (does not duplicate) /blog/tsh-blood-test, which covers TSH alone.
 * India focus: hypothyroidism prevalence, pregnancy testing, iodine.
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const THYROID_PROFILE_ARTICLE: BlogArticle = {
  slug: "thyroid-profile-test",
  title: "Thyroid Profile Test: T3, T4, TSH Normal Range and Result Patterns",
  h1: "Thyroid Profile Test: How to Read T3, T4 and TSH Together",
  metaDescription:
    "A thyroid profile measures TSH, T3 and T4 (total or free). See the normal range for each, the result patterns that point to an underactive or overactive thyroid, and what to know about thyroid tests in pregnancy.",
  primaryKeyword: "thyroid profile test",
  secondaryKeywords: [
    "thyroid profile normal range",
    "T3 T4 TSH test",
    "T3 T4 TSH normal range",
    "free T4 normal range",
    "thyroid test",
    "subclinical hypothyroidism",
    "anti-TPO",
    "thyroid profile in pregnancy",
  ],
  publishDate: "2026-12-01",
  lastReviewed: "2026-12-01",
  lede:
    "A thyroid profile is a set of blood tests — TSH plus T3 and T4 (total or free) — that shows how well your thyroid gland is working. TSH is usually about 0.4–4.0 mIU/L, free T4 about 0.8–1.8 ng/dL, and total T3 about 80–200 ng/dL. The pattern across the three numbers, not any one value, tells your doctor whether the thyroid is underactive, overactive, or normal.",
  parameter: {
    href: "/parameters/tsh",
    label: "See the full TSH reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Thyroid function tests (thyroid profile)",
    alternateName: ["Thyroid profile", "T3 T4 TSH", "Thyroid function test", "TFT"],
    specialty: "Endocrinology",
  },
  sections: [
    {
      h2: "What is in a thyroid profile?",
      body: `Your thyroid is a small, butterfly-shaped gland in the neck. It makes two hormones — **T4 (thyroxine)** and **T3 (triiodothyronine)** — that set the pace of your metabolism: heart rate, energy, body temperature, weight and more. The **pituitary gland** in the brain controls the thyroid by releasing **TSH (thyroid-stimulating hormone)**.

| Test | What it measures |
|---|---|
| TSH | The brain's signal to the thyroid — the most sensitive single test |
| Total T4 | All thyroxine in the blood, bound and free |
| Free T4 (FT4) | The unbound, active part of T4 — more reliable than total T4 |
| Total T3 | All T3 in the blood |
| Free T3 (FT3) | The unbound, active part of T3 |

Indian labs commonly offer a **"Thyroid Profile – Total"** (TSH, total T3, total T4) and a **"Thyroid Profile – Free"** (TSH, FT3, FT4). Free hormone tests are preferred when proteins in the blood may be altered — for example in pregnancy or with oral contraceptives.

**Thyroid antibodies (anti-TPO, anti-thyroglobulin)** are not part of a basic profile, but are often added to check for autoimmune thyroid disease (Hashimoto's or Graves').`,
    },
    {
      h2: "What are the normal thyroid profile values?",
      body: `Ranges vary between labs and methods. Typical adult values are:

| Test | Typical normal range |
|---|---|
| TSH | 0.4–4.0 mIU/L (µIU/mL) |
| Free T4 | 0.8–1.8 ng/dL (about 10–23 pmol/L) |
| Total T4 | 5.0–12.0 µg/dL |
| Free T3 | 2.3–4.2 pg/mL |
| Total T3 | 80–200 ng/dL |

**TSH naturally varies** through the day (higher in the early morning) and rises slightly with age. A TSH just above 4.0 in an older adult may be normal for their age.

For more on TSH alone, read our **TSH blood test guide**.`,
    },
    {
      h2: "Reading the pattern: TSH, T4 and T3 together",
      body: `TSH and the thyroid hormones move in **opposite directions** when the thyroid itself is the problem. When the thyroid underperforms, the brain shouts louder (TSH goes up). When the thyroid overproduces, the brain goes quiet (TSH goes down).

| TSH | Free T4 / T3 | What it usually suggests |
|---|---|---|
| High | Low | Underactive thyroid (primary hypothyroidism) |
| High | Normal | Subclinical (mild) hypothyroidism |
| Low | High | Overactive thyroid (hyperthyroidism) |
| Low | Normal | Subclinical (mild) hyperthyroidism |
| Low or normal | Low | Pituitary or hypothalamus problem (central hypothyroidism) — uncommon |
| Normal | Normal | Normal thyroid function |

**Subclinical hypothyroidism** (high TSH with normal T4) is very common. Many people do not need treatment straight away; doctors usually repeat the test in 6–12 weeks and consider your TSH level, antibodies, age, pregnancy plans and how you feel.

**Illness affects thyroid tests.** During or just after a serious illness, thyroid numbers can look abnormal even when the thyroid is healthy ("sick euthyroid"). Doctors often recheck after recovery.

People with an underactive thyroid often mention tiredness, weight gain, feeling cold, constipation, dry skin or heavy periods to their doctor. People with an overactive thyroid often mention a racing heart, weight loss, heat intolerance, tremor or anxiety. These overlap with many other conditions, which is why the blood test matters.`,
    },
    {
      h2: "Thyroid disorders in India",
      body: `Thyroid problems are among the most common hormone disorders in India.

- A study across eight Indian cities found **hypothyroidism in about 1 in 10 adults** (about 11%), and roughly a third of them did not know they had it.
- It is several times more common in **women** than men, and more common with age.
- **Autoimmune thyroid disease** (Hashimoto's thyroiditis) is the leading cause. A positive **anti-TPO** test supports this and predicts a higher chance of needing treatment later.
- India's universal salt iodisation programme has greatly reduced iodine-deficiency goitre, though pockets remain, particularly in hilly regions.

**Thyroid testing in pregnancy** is especially important in India. Untreated hypothyroidism in pregnancy can affect the baby's brain development and raise the risk of complications. Pregnancy changes thyroid ranges — TSH is normally lower, especially in the first trimester — so labs and doctors use pregnancy-specific (trimester) ranges. If you are planning a pregnancy or are pregnant, ask your doctor whether a thyroid test is needed.`,
    },
    {
      h2: "How to prepare for a thyroid profile",
      body: `**No fasting is needed** for a thyroid profile alone. However:

- **Test at a similar time of day** each time — early morning is common — because TSH varies through the day
- **If you take thyroid medicine**, ask your doctor whether to take your dose before or after the blood test; many doctors prefer it after, so results reflect a steady level
- **Biotin** (vitamin B7, found in many hair, skin and nail products) can interfere with some thyroid test methods and give falsely abnormal results. Tell your doctor if you take it — they may ask you to pause it for a few days before the test
- **Recent illness, iodine-containing contrast dye, or steroid medicines** can temporarily change results

**When to recheck:** after any change in treatment, thyroid hormones take about **6–8 weeks** to settle, so doctors usually repeat the test then.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your TSH, T3 or T4 is outside the normal range
- You have a high TSH with normal T4 (subclinical hypothyroidism), especially with positive anti-TPO antibodies
- You are pregnant or planning a pregnancy and have any abnormal thyroid result
- You notice a swelling or lump in the front of your neck

**Seek urgent care if:**
- You have a very fast or irregular heartbeat, chest pain, high fever, severe agitation or confusion with a low TSH
- You have extreme drowsiness, very slow heart rate, or feel very cold and confused with a very high TSH

Most thyroid conditions are very manageable once identified. Regular monitoring keeps results — and how you feel — on track.`,
    },
  ],
  relatedLinks: [
    {
      label: "TSH reference page",
      href: "/parameters/tsh",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "TSH blood test guide",
      href: "/blog/tsh-blood-test",
      note: "a deeper look at TSH alone.",
    },
    {
      label: "Free T4 (FT4)",
      href: "/parameters/free-t4-ft4",
      note: "the active thyroxine level — the key partner to TSH.",
    },
    {
      label: "Free T3 (FT3)",
      href: "/parameters/free-t3-ft3",
      note: "the most active thyroid hormone.",
    },
    {
      label: "Total T4",
      href: "/parameters/total-t4",
      note: "all thyroxine in the blood, bound and free.",
    },
    {
      label: "Anti-TPO antibody",
      href: "/parameters/anti-tpo-antibody",
      note: "checks for autoimmune thyroid disease.",
    },
    {
      label: "TSH vs T4",
      href: "/understand/tsh-vs-t4",
      note: "how the two numbers relate.",
    },
    {
      label: "Understanding your thyroid profile test",
      href: "/understand/thyroid-profile-test",
      note: "a short plain-language walk-through of the panel.",
    },
  ],
  sources: [
    "Garber JR, et al. Clinical practice guidelines for hypothyroidism in adults: cosponsored by the AACE and the American Thyroid Association. Thyroid. 2012;22(12):1200–1235.",
    "Ross DS, et al. 2016 American Thyroid Association guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid. 2016;26(10):1343–1421.",
    "Alexander EK, et al. 2017 Guidelines of the American Thyroid Association for the diagnosis and management of thyroid disease during pregnancy and the postpartum. Thyroid. 2017;27(3):315–389.",
    "Unnikrishnan AG, et al. Prevalence of hypothyroidism in adults: an epidemiological study in eight cities of India. Indian J Endocrinol Metab. 2013;17(4):647–652.",
    "Pearce SHS, et al. 2013 ETA guideline: management of subclinical hypothyroidism. Eur Thyroid J. 2013;2(4):215–228.",
    "US Food and Drug Administration. Biotin (vitamin B7): safety communication — may interfere with lab tests. 2019 update.",
  ],
  faqs: [
    {
      q: "What is the normal range for T3, T4 and TSH?",
      a: "Typical adult ranges are: TSH 0.4–4.0 mIU/L, free T4 0.8–1.8 ng/dL, total T4 5–12 µg/dL, free T3 2.3–4.2 pg/mL, and total T3 80–200 ng/dL. Labs differ slightly, so always compare with the range on your own report.",
    },
    {
      q: "What does high TSH and normal T4 mean?",
      a: "A high TSH with a normal T4 is called subclinical (mild) hypothyroidism. It is common, especially in women. Doctors usually repeat the test after 6–12 weeks and consider your TSH level, anti-TPO antibodies, age, pregnancy plans and how you feel before deciding on treatment.",
    },
    {
      q: "Do I need to fast for a thyroid test?",
      a: "No. Fasting is not needed for a thyroid profile. Try to test at a similar time each morning, tell your doctor if you take biotin, and ask whether to take any thyroid medicine before or after the blood test.",
    },
    {
      q: "Which is better: total or free T3 and T4?",
      a: "Free T4 and free T3 measure the active, unbound hormone and are less affected by changes in blood proteins, such as in pregnancy or with oral contraceptives. For most people, TSH plus free T4 gives the clearest picture.",
    },
    {
      q: "What is a normal TSH in pregnancy?",
      a: "TSH is normally lower in pregnancy, especially in the first trimester. Labs and doctors use pregnancy-specific (trimester) ranges; when these are not available, an upper limit of about 4.0 mIU/L is often used. Discuss any result with your doctor, because thyroid levels in pregnancy matter for the baby's development.",
    },
    {
      q: "Can stress or illness affect thyroid test results?",
      a: "Yes. A serious illness, surgery, or some medicines can temporarily change thyroid results even when the thyroid is healthy. Doctors often repeat abnormal results after recovery before making decisions.",
    },
    {
      q: "Why is anti-TPO tested with a thyroid profile?",
      a: "Anti-TPO antibodies show whether the immune system is attacking the thyroid, the most common cause of hypothyroidism (Hashimoto's thyroiditis). A positive result with a high TSH raises the chance that thyroid function will decline over time and helps your doctor plan follow-up.",
    },
  ],
};
