/**
 * content/blog/nitrites-in-urine.ts — Blog article: nitrites in urine
 * Target keyword: nitrites in urine (US ~6,600/mo, KD 25 — Semrush, Jan 2027)
 *
 * Copy rules (verify-content): no medicine names or doses, no self-diagnosis
 * framing, no banned terms. Facts from MedlinePlus, StatPearls and the
 * clinical-chemistry references listed in `sources`.
 */
import type { BlogArticle } from "./mcv";

export const NITRITES_ARTICLE: BlogArticle = {
  slug: "nitrites-in-urine",
  title: "Nitrites in Urine: What a Positive (or Negative) Result Means",
  h1: "Nitrites in Urine: What Your Dipstick Result Is Telling You",
  metaDescription:
    "Positive nitrites in urine usually mean bacteria are in the sample. Why a negative result doesn't rule out a UTI, what causes false results, and what usually happens next.",
  primaryKeyword: "nitrites in urine",
  secondaryKeywords: [
    "positive nitrite urine test",
    "nitrite positive meaning",
    "negative nitrites UTI",
    "nitrite in urine test",
    "nitrites and leukocytes in urine",
    "urine dipstick nitrite",
  ],
  publishDate: "2027-01-02",
  lastReviewed: "2027-01-02",
  lede:
    "A positive nitrite result means bacteria in your urine have turned nitrate (from food) into nitrite. It is a strong clue to a bacterial urinary tract infection, but a negative result does not rule one out: several common bacteria can't make nitrite, and the test needs urine that has sat in the bladder for about four hours.",
  parameter: {
    href: "/parameters/nitrite",
    label: "See the full Nitrite reference page",
  },
  medicalTest: {
    name: "Urine nitrite (dipstick)",
    alternateName: ["Nitrite in urine", "Urine nitrite test"],
    specialty: "Urology",
  },
  sections: [
    {
      h2: "What the nitrite test actually checks",
      body: `Healthy urine has nitrate in it — it comes from the food you eat — but no nitrite. Certain bacteria, including **E. coli, Klebsiella and Proteus**, carry an enzyme that converts nitrate into nitrite. The nitrite pad on a urine dipstick changes colour when nitrite is present.

So the test is really an indirect check for these bacteria. It is one small square on the same strip that also checks protein, glucose, blood and leukocyte esterase.`,
    },
    {
      h2: "Positive nitrites: what it usually means",
      body: `A positive result is **quite specific**: when it shows up, bacteria are usually present in the sample. Together with burning, urgency or frequent urination, it is one of the clues doctors use when thinking about a urinary tract infection (UTI).

What usually happens next:
- Your doctor looks at the rest of the strip, especially **leukocyte esterase** (a sign of white blood cells).
- A **urine culture** may be sent. Culture is the test that confirms which bacteria are there and what will work against them.
- If you had no symptoms, your doctor may simply repeat the test with a fresh, clean-catch sample.`,
    },
    {
      h2: "Why a negative nitrite result doesn't rule out a UTI",
      body: `The test misses a lot of infections. In studies, it picks up fewer than half of UTIs, which is why a negative result on its own is not reassurance. The common reasons:

- **The wrong kind of bacteria.** Enterococcus, Pseudomonas and some others don't make nitrite at all.
- **Urine didn't stay in the bladder long enough.** Bacteria need roughly four hours to make enough nitrite to show. Frequent urination (common during a UTI) gives them less time. First-morning urine works best.
- **Very dilute urine** from drinking a lot of water.
- **Low nitrate in the diet** or a high vitamin C intake.`,
    },
    {
      h2: "What can cause a false positive",
      body: `- **The sample sat at room temperature** for hours before testing, letting stray bacteria grow.
- **Contamination** from skin or the genital area when the sample was collected.
- **Old test strips** that were left exposed to air.

This is why labs prefer a clean-catch, midstream sample tested soon after it is collected.`,
    },
    {
      h2: "Nitrites together with leukocytes: reading the pair",
      body: `Doctors rarely read the nitrite pad alone. The common combinations:

| Nitrite | Leukocyte esterase | What it usually suggests |
|---|---|---|
| Positive | Positive | Bacteria plus white cells: the pattern most linked to a UTI |
| Positive | Negative | Bacteria present; could be early infection or contamination |
| Negative | Positive | White cells without nitrite: non-nitrite bacteria, or inflammation from another cause |
| Negative | Negative | A UTI is less likely, but symptoms still matter |

Only a doctor who knows your symptoms can put these together. If you have fever, back or side pain, or vomiting with urinary symptoms, get seen promptly.`,
    },
  ],
  faqs: [
    {
      q: "Can you have nitrites in urine without an infection?",
      a: "Yes. A sample left at room temperature for hours, contamination during collection, or old test strips can all give a positive result without a real infection. A urine culture settles it.",
    },
    {
      q: "Does drinking water get rid of nitrites in urine?",
      a: "Drinking a lot of water dilutes urine and can make the nitrite pad read negative, but that doesn't mean bacteria are gone. It only changes the test result.",
    },
    {
      q: "What is the normal result for nitrites in urine?",
      a: "Negative. Healthy urine should not contain nitrite.",
    },
    {
      q: "Is nitrite in urine the same as nitrate?",
      a: "No. Nitrate comes from food and is normally in urine. Nitrite appears only when certain bacteria convert nitrate into nitrite.",
    },
  ],
  relatedLinks: [
    { label: "Leukocyte esterase", href: "/parameters/leukocyte-esterase", note: "the white-cell pad on the same dipstick." },
    { label: "Urine WBC (pus cells)", href: "/parameters/urine-wbc", note: "white cells counted under the microscope." },
    { label: "Pus cells in urine", href: "/blog/pus-cells-in-urine", note: "what a high count means and what usually happens next." },
    { label: "Urine blood", href: "/parameters/urine-blood", note: "another dipstick pad often read alongside nitrite." },
  ],
  sources: [
    "MedlinePlus (U.S. National Library of Medicine). Nitrites in urine.",
    "StatPearls. Urinary tract infection / urine culture. NCBI Bookshelf, 2026.",
    "Kaplan & Pesce, Clinical Chemistry: Theory, Analysis, Correlation — Nitrite in urine.",
  ],
};
