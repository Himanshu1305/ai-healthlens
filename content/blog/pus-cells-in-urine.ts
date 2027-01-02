/**
 * content/blog/pus-cells-in-urine.ts — Blog article: pus cells (WBC) in urine
 * Target keywords: pus cells in urine (India), WBC in urine (US). Our
 * /parameters/urine-wbc page is the site's top page by impressions (2,633 in
 * 90 days) but ranks ~72; this explainer targets the same intent.
 *
 * Copy rules: no medicine names or doses, no self-diagnosis framing, no banned
 * terms. Facts from StatPearls (sterile pyuria) and the pyuria literature in
 * `sources`.
 */
import type { BlogArticle } from "./mcv";

export const PUS_CELLS_ARTICLE: BlogArticle = {
  slug: "pus-cells-in-urine",
  title: "Pus Cells in Urine: What 0–5, 5–10 and 'Plenty' Mean",
  h1: "Pus Cells (WBC) in Urine: What Your Count Means",
  metaDescription:
    "Pus cells in urine are white blood cells. 0–5 per HPF is usually normal. What a higher count can mean, why infection isn't the only cause, and what usually happens next.",
  primaryKeyword: "pus cells in urine",
  secondaryKeywords: [
    "WBC in urine",
    "pus cells in urine normal range",
    "pus cells 10-15 in urine",
    "white blood cells in urine",
    "leukocytes in urine",
    "pyuria",
    "sterile pyuria",
  ],
  publishDate: "2027-01-02",
  lastReviewed: "2027-01-02",
  lede:
    "Pus cells are white blood cells (WBCs) seen when your urine is looked at under a microscope. Most labs treat 0–5 per high-power field (HPF) as normal. A higher count means there is inflammation somewhere in the urinary tract — infection is the most common reason, but not the only one.",
  parameter: {
    href: "/parameters/urine-wbc",
    label: "See the full Urine WBC reference page",
  },
  medicalTest: {
    name: "Urine white blood cells (pus cells)",
    alternateName: ["Pus cells", "Urine WBC", "Leukocytes in urine", "Urine microscopy"],
    specialty: "Urology",
  },
  sections: [
    {
      h2: "Pus cells and WBC are the same thing",
      body: `Indian reports usually say **"Pus cells"**; US and UK reports say **"WBC"** or **"leukocytes"** under urine microscopy. They all mean white blood cells counted per **high-power field (HPF)** — one view under the microscope.

Many reports print the count as a range, like **2–4/HPF** or **10–15/HPF**, because the technician looks at several fields. "Plenty", "numerous" or "TNTC" (too numerous to count) means more than the lab can count.`,
    },
    {
      h2: "What the numbers usually mean",
      body: `| Pus cells / HPF | How labs usually read it |
|---|---|
| 0–5 | Normal |
| 5–10 | Mildly raised; often repeated, especially if the sample may be contaminated |
| 10–25 | Raised; more likely to go with infection, read with symptoms and culture |
| Over 25 or "plenty" | Clearly raised |

Cut-offs vary between labs, so always check the range printed on your own report. A large study found that the chance of bacteria growing on culture rose from about 1 in 4 at 0–5/HPF to about 1 in 2 above 25/HPF — so even a high count is a clue, not a verdict.`,
    },
    {
      h2: "Why pus cells can be high without an infection",
      body: `When white cells are present but the urine culture grows nothing, doctors call it **sterile pyuria**. Common reasons:

- **Contamination** — white cells from the vagina or foreskin getting into the sample (the most common reason, especially in women)
- A recent or **partly treated** infection
- **Kidney stones** or a recent procedure or catheter
- **Fever** or an illness elsewhere in the body
- Less often, infections that don't grow on standard culture

That's why a clean-catch, midstream sample matters. If contamination is likely, your report may also show many **epithelial cells** — a useful hint.`,
    },
    {
      h2: "Reading pus cells with the rest of the report",
      body: `Pus cells make most sense next to:
- **Nitrite** — positive suggests bacteria that convert nitrate
- **Leukocyte esterase** — the dipstick version of the same white-cell signal
- **Epithelial cells** — many suggest the sample picked up skin cells
- **RBCs and protein** — also raised in some infections and in stones

Burning, urgency, fever or side pain along with raised pus cells needs a doctor's review. No symptoms and a mild rise usually means a repeat test with a careful sample.`,
    },
    {
      h2: "How to give a better urine sample",
      body: `- Use the **first urine of the morning** if your lab allows it
- Wash the area with water, then collect **midstream** (pass the first bit into the toilet)
- Use the sterile container from the lab and close it immediately
- Hand it in within an hour, or keep it in the fridge if there is a delay
- Tell the lab if you are on your period`,
    },
  ],
  faqs: [
    {
      q: "What is the normal range of pus cells in urine?",
      a: "Most labs treat 0–5 pus cells per high-power field as normal. Check the range printed on your own report, as labs differ.",
    },
    {
      q: "Is 10–15 pus cells in urine serious?",
      a: "It is raised and often goes with a urinary infection, but contamination and other causes are possible. Your doctor will read it with your symptoms, the nitrite and leukocyte results, and often a urine culture.",
    },
    {
      q: "Can drinking water reduce pus cells?",
      a: "Drinking more dilutes urine, which can lower the count in the sample, but it doesn't remove the cause. If the count is raised, the cause is what matters.",
    },
    {
      q: "Are pus cells in urine normal in pregnancy?",
      a: "A few can be. But urinary infections are more important to pick up in pregnancy, so doctors check raised counts more carefully and often send a culture.",
    },
  ],
  relatedLinks: [
    { label: "Urine WBC", href: "/parameters/urine-wbc", note: "reference page with ranges." },
    { label: "Nitrites in urine", href: "/blog/nitrites-in-urine", note: "what a positive or negative result means." },
    { label: "Leukocyte esterase", href: "/parameters/leukocyte-esterase", note: "the dipstick white-cell test." },
    { label: "Epithelial cells", href: "/parameters/epithelial-cells", note: "a clue that the sample may be contaminated." },
    { label: "Urine RBC", href: "/parameters/urine-rbc", note: "red cells in urine." },
  ],
  sources: [
    "StatPearls. Sterile Pyuria. NCBI Bookshelf (NBK606125).",
    "Correlation of Pyuria and Bacteriuria in Acute Care. PubMed 35580716.",
    "Wise GJ, Schlegel PN. Sterile pyuria. N Engl J Med. 2015;372:1048–1054.",
  ],
};
