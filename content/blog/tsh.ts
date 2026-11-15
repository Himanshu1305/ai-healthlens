/**
 * content/blog/tsh.ts — Blog article: TSH blood test explained
 * Target keyword: TSH blood test / what does TSH mean in blood test
 *
 * Follows the structure of content/blog/mcv.ts. Copy rules (verify-content): no
 * "symptoms of <condition>" self-diagnosis framing, no medicine names or doses,
 * no banned terms. What people often mention to their doctor is framed as
 * conversation prep, never as a way to work out what you have.
 */
import type { BlogArticle } from "@/content/blog/mcv";

export const TSH_ARTICLE: BlogArticle = {
  slug: "tsh-blood-test",
  title: "TSH Blood Test: What Your Result Means",
  h1: "TSH Blood Test: What Does Your Result Mean?",
  metaDescription:
    "What does TSH mean in a blood test? Learn the usual range, what a high or low TSH can point to, and when to talk to your doctor. Plain-language guide.",
  primaryKeyword: "TSH blood test",
  secondaryKeywords: [
    "what does tsh mean in blood test",
    "TSH normal range",
    "high TSH",
    "low TSH",
    "thyroid stimulating hormone",
    "TSH test results",
  ],
  publishDate: "2026-11-15",
  lastReviewed: "2026-11-15",
  lede:
    "A TSH blood test measures thyroid-stimulating hormone, the signal your brain sends to tell your thyroid how much hormone to make. Most labs use a range of about 0.4 to 4.0 mIU/L. A high TSH usually points to an underactive thyroid, and a low TSH usually points to an overactive one.",
  parameter: {
    href: "/parameters/tsh",
    label: "See the full TSH reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Thyroid-stimulating hormone (TSH) test",
    alternateName: ["TSH", "Thyroid stimulating hormone", "Thyrotropin"],
    specialty: "Endocrinology",
  },
  sections: [
    {
      h2: "What is TSH and why is it tested?",
      body:
        "TSH stands for thyroid-stimulating hormone. It is made by the pituitary gland, a small gland at the base of your brain. Its job is to tell your thyroid, the butterfly-shaped gland in your neck, how much hormone to release.\n\nTSH works like a thermostat. When thyroid hormone in your blood runs low, the pituitary sends out more TSH. When thyroid hormone runs high, it sends out less.\n\nYour doctor may order a TSH test as part of a routine check, to look into tiredness or weight changes, while you are planning a pregnancy, or to keep track of a thyroid condition you already have.",
    },
    {
      h2: "What is the normal TSH range?",
      body:
        "For most adults, a normal TSH is between about 0.4 and 4.0 mIU/L. Some laboratories print a slightly different range, and some go up to 4.5 or 5.0. The range printed on your own report is the right one to compare your result against.\n\nThe usual range can be different in pregnancy and in older adults. Your doctor takes your age and circumstances into account.",
    },
    {
      h2: "What does a high TSH mean?",
      body:
        "A high TSH usually means your thyroid is not making enough hormone, so your pituitary gland is calling louder to ask for more. This is called an underactive thyroid, or hypothyroidism.\n\nA TSH that is only a little above range, with a normal T4, is common. Doctors often repeat the test after some weeks before deciding anything, because the number can move on its own.\n\nOther things can also raise TSH for a while, such as recovering from an illness or taking certain medicines. Biotin, a vitamin found in some hair and nail products, can interfere with some thyroid tests, so tell your lab if you take it.",
    },
    {
      h2: "What does a low TSH mean?",
      body:
        "A low TSH usually means your thyroid is making more hormone than your body needs, so your pituitary gland turns its signal down. This is called an overactive thyroid, or hyperthyroidism.\n\nA low TSH can also come from other causes:\n\n- **Taking too much thyroid hormone** — if you already take thyroid treatment, your doctor may adjust it.\n- **Early pregnancy** — pregnancy hormones can lower TSH for a while.\n- **Serious illness** — being very unwell can temporarily lower TSH.\n- **A pituitary problem** — if the pituitary gland is not sending enough signal, TSH can be low even when thyroid hormone is low.\n\nThis is why your doctor reads TSH together with T4 and sometimes T3.",
    },
    {
      h2: "What do people often notice with a high or low TSH?",
      body:
        "Many people bring a few common observations to their doctor. These are only a guide for the conversation, because they have many other causes and only a blood test and your doctor can tell what is behind them.\n\nWith a high TSH, people often mention:\n\n- Feeling tired or sluggish\n- Feeling cold more than usual\n- Weight gain\n- Dry skin or thinning hair\n- Constipation or low mood\n\nWith a low TSH, people often mention:\n\n- Weight loss without trying\n- A fast or pounding heartbeat\n- Feeling hot or sweating\n- Shaky hands, feeling anxious or trouble sleeping",
    },
    {
      h2: "How do TSH, T3 and T4 fit together?",
      body:
        "T4 (thyroxine) is the main hormone your thyroid makes. T3 (triiodothyronine) is the more active form that your body's tissues use. Free T4 and free T3 measure the part of each hormone that is not attached to proteins, which is the part available to your body.\n\nDoctors often start with TSH. If it is outside the range, they usually add free T4, and sometimes T3, to see how the thyroid itself is doing. Reading the set together gives a clearer picture than TSH alone.",
    },
    {
      h2: "When should you see a doctor?",
      body:
        "If your TSH is outside the range printed on your report, it is worth discussing with your doctor, even when you feel well. Also tell your doctor if you are pregnant or planning a pregnancy, because thyroid levels matter more at that time.\n\nSee your doctor promptly if you have ongoing symptoms that worry you, whatever your result says. Seek urgent medical care for chest pain, a very fast or irregular heartbeat, or sudden confusion.\n\nPlease do not change any thyroid treatment you already take without speaking to your doctor first.",
    },
  ],
  relatedLinks: [
    { label: "TSH reference page", href: "/parameters/tsh", note: "ranges, what high and low can mean, and questions for your doctor." },
    { label: "Free T4", href: "/parameters/free-t4-ft4", note: "the unattached thyroid hormone, often checked after an abnormal TSH." },
    { label: "Total T4", href: "/parameters/total-t4", note: "the main hormone your thyroid makes." },
    { label: "Total T3", href: "/parameters/total-t3", note: "the active thyroid hormone your tissues use." },
    { label: "Free T3", href: "/parameters/free-t3-ft3", note: "the unattached form of T3." },
    { label: "TSH vs T4", href: "/understand/tsh-vs-t4", note: "how the two tests differ and why both are ordered." },
    { label: "Understanding your thyroid test (TSH)", href: "/learn/understanding-results/understanding-your-thyroid-test-tsh", note: "a longer guide to reading a thyroid report." },
  ],
  faqs: [
    {
      q: "Do I need to fast before a TSH test?",
      a: "Usually not. TSH is normally tested without fasting. TSH changes a little through the day, so if your doctor is tracking it over time, they may ask you to test at a similar time of day.",
    },
    {
      q: "Can my TSH be normal and I still feel unwell?",
      a: "Yes. Tiredness, weight change and low mood have many causes beyond the thyroid. A normal TSH means your thyroid signal is in range, so your doctor may look for other reasons.",
    },
    {
      q: "Is a slightly high TSH a problem?",
      a: "A TSH just above the range is common and is often temporary. Doctors usually repeat the test after some weeks and look at your T4 before deciding on any next step.",
    },
    {
      q: "Can stress or illness change my TSH?",
      a: "Yes. Being unwell, or recovering from an illness, can move TSH up or down for a while. This is one reason doctors sometimes repeat a result that looks unexpected.",
    },
    {
      q: "What is the difference between TSH and T4?",
      a: "TSH is the signal from your pituitary gland, and T4 is the hormone your thyroid makes in response. TSH tells your doctor how hard the signal is working. T4 shows how much hormone the thyroid is actually making.",
    },
    {
      q: "How often should I have my TSH checked?",
      a: "It depends on your situation. People with a thyroid condition, or who are pregnant, are usually checked more often than people having a routine health check. Your doctor will set the timing.",
    },
  ],
  sources: [
    "Jonklaas J et al. Guidelines for the treatment of hypothyroidism: prepared by the American Thyroid Association. Thyroid, 2014.",
    "Ross DS et al. 2016 American Thyroid Association guidelines for diagnosis and management of hyperthyroidism and other causes of thyrotoxicosis. Thyroid, 2016.",
    "Alexander EK et al. 2017 Guidelines of the American Thyroid Association for the diagnosis and management of thyroid disease during pregnancy and the postpartum. Thyroid, 2017.",
  ],
};
