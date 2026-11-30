/**
 * content/blog/creatinine.ts — Blog article: Creatinine blood test explained
 * Target keyword: creatinine blood test
 *
 * India focus: CKD burden, diabetes and high blood pressure as leading causes,
 * lower baseline creatinine in vegetarians, nephrotoxic herbal products
 * (aristolochic acid, heavy metals), CKD of unknown cause (Uddanam).
 * Copy rules (verify-content): no medicine names or doses, no "symptoms of
 * <condition>" self-diagnosis framing, no banned terms.
 */
import type { BlogArticle } from "./mcv";

export const CREATININE_ARTICLE: BlogArticle = {
  slug: "creatinine-blood-test",
  title: "Creatinine Blood Test: Normal Range, High Creatinine and eGFR",
  h1: "Creatinine Blood Test: What Your Kidney Result Means",
  metaDescription:
    "Normal serum creatinine is about 0.7–1.2 mg/dL for men and 0.5–1.0 mg/dL for women. Learn what high or low creatinine means, how eGFR and CKD stages work, and the kidney risks most common in India.",
  primaryKeyword: "creatinine blood test",
  secondaryKeywords: [
    "serum creatinine",
    "creatinine normal range",
    "high creatinine",
    "low creatinine",
    "creatinine normal range for male",
    "creatinine normal range for female",
    "eGFR",
    "CKD stages",
    "kidney function test",
    "KFT",
  ],
  publishDate: "2026-11-30",
  lastReviewed: "2026-11-30",
  lede:
    "A creatinine blood test checks how well your kidneys are filtering waste. Normal serum creatinine is about 0.7–1.2 mg/dL in men and 0.5–1.0 mg/dL in women. A high level can mean the kidneys are filtering less well — which is why labs also report an eGFR, the clearest single measure of kidney function.",
  parameter: {
    href: "/parameters/creatinine",
    label: "See the full creatinine reference page with ranges and doctor questions",
  },
  medicalTest: {
    name: "Serum creatinine test",
    alternateName: ["Creatinine blood test", "Serum creatinine", "S. creatinine"],
    specialty: "Nephrology",
  },
  sections: [
    {
      h2: "What is creatinine?",
      body: `Creatinine is a waste product made when your muscles use energy. Your body produces it at a fairly steady rate, it enters the blood, and healthy kidneys filter it out into the urine.

Because creatinine is produced steadily and removed almost entirely by the kidneys, its level in the blood is a good indicator of kidney filtering. When the kidneys slow down, creatinine builds up and the blood level rises.

On Indian reports, creatinine usually appears as **S. Creatinine** or **Serum Creatinine** inside a **Kidney Function Test (KFT)** or **Renal Function Test (RFT)**, alongside urea, BUN, uric acid and electrolytes.

**Why your doctor orders it:**
- Routine health check-ups
- Diabetes or high blood pressure — creatinine is checked at least once a year
- Swelling of the feet or face, or changes in how much you urinate
- Before and during treatment with medicines that can affect the kidneys
- Before a CT scan with contrast dye
- Monitoring known kidney disease`,
    },
    {
      h2: "What is the normal creatinine range?",
      body: `Normal values depend on sex and muscle mass. Most Indian labs print a range close to this:

| Group | Normal range (mg/dL) | Normal range (µmol/L) |
|---|---|---|
| Adult men | 0.7–1.2 | 62–106 |
| Adult women | 0.5–1.0 | 44–88 |
| Children | 0.3–0.7 (varies with age) | 27–62 |

Men usually have higher creatinine than women because they have more muscle. Always compare your result with the range on your own report.

**A normal creatinine does not always mean normal kidneys.** Creatinine can stay within the "normal" range until a large share of kidney function has already been lost, especially in older people, women and people with low muscle mass. That is why doctors rely on eGFR, which adjusts for age and sex.`,
    },
    {
      h2: "eGFR: the number that matters most",
      body: `**eGFR (estimated glomerular filtration rate)** estimates how many millilitres of blood your kidneys filter each minute, adjusted to a standard body size. It is calculated from your creatinine, age and sex. Many Indian labs now print it automatically; if yours does not, you can work it out with our **eGFR calculator** (CKD-EPI 2021 equation).

A normal eGFR is **90 mL/min/1.73m² or higher**. It naturally declines slowly with age.

**Chronic kidney disease (CKD) stages (KDIGO):**

| Stage | eGFR (mL/min/1.73m²) | Kidney function |
|---|---|---|
| G1 | 90 or above | Normal or high (see note) |
| G2 | 60–89 | Mildly decreased (see note) |
| G3a | 45–59 | Mildly to moderately decreased |
| G3b | 30–44 | Moderately to severely decreased |
| G4 | 15–29 | Severely decreased |
| G5 | Below 15 | Kidney failure |

Note: stages G1 and G2 count as CKD only if there is other evidence of kidney damage — most commonly protein in the urine (a urine albumin-creatinine ratio, ACR, of 30 mg/g or more).

**CKD is defined by persistence.** An eGFR below 60 needs to last **more than 3 months** before it is called CKD. A single low reading during dehydration or illness may recover fully.

**Ask for a urine ACR too.** In diabetes and high blood pressure, protein leaking into the urine often appears years before creatinine rises. eGFR and urine ACR together give the full picture.`,
    },
    {
      h2: "What does high creatinine mean?",
      body: `A creatinine above the normal range usually means the kidneys are filtering less than they should. Doctors separate the causes into sudden and long-standing.

**Sudden rise (acute kidney injury):**
- **Dehydration** — from diarrhoea, vomiting, heat exposure or not drinking enough; very common in Indian summers
- **Severe infections** — including sepsis, leptospirosis, malaria and dengue
- **Medicines** — regular use of some common over-the-counter painkillers, certain antibiotics, and contrast dye used in scans
- **Blockage of urine flow** — kidney stones or an enlarged prostate
- **Snake bite** — a recognised cause of kidney injury in rural India

**Long-standing rise (chronic kidney disease):**
- **Diabetes** — the leading cause of CKD in India
- **High blood pressure** — the second major cause
- **Chronic glomerulonephritis** — inflammation of the kidney filters
- **Polycystic kidney disease** — inherited
- **Repeated kidney stones or infections**
- **Long-term use of harmful herbal or unregulated products** (see below)

**Things that raise creatinine without kidney damage:**
- A large meat meal in the hours before the test
- Creatine supplements used for bodybuilding
- Very heavy exercise in the day or two before the test
- High muscle mass
- A few medicines that block creatinine release without harming the kidney

If your creatinine is slightly high after a meat-heavy meal or intense workout, your doctor may simply repeat the test.

People with reduced kidney function sometimes mention swelling of the feet or around the eyes, foamy urine, passing less urine, tiredness, poor appetite, itching or nausea to their doctor. Many people, however, notice nothing until kidney function is quite low — which is why regular testing matters if you have diabetes or high blood pressure.`,
    },
    {
      h2: "What does low creatinine mean?",
      body: `A creatinine below the normal range is rarely a concern. It usually reflects **lower muscle mass** rather than any kidney problem.

Common reasons:
- **Vegetarian diet** — vegetarians eat no dietary creatine (found in meat and fish), and studies show they tend to have slightly lower creatinine levels. This is normal.
- **Older age or low body weight**
- **Pregnancy** — kidney filtering increases, so creatinine falls
- **Muscle-wasting conditions** or long periods of bed rest
- **Severe liver disease** — the liver makes a precursor of creatinine
- **Malnutrition**

**Why this matters for you:** if you naturally run a low creatinine, a value that looks "normal" for the general population could actually be high for you. eGFR helps, but your doctor may also order **cystatin C**, a kidney marker that is not affected by muscle mass.`,
    },
    {
      h2: "Kidney disease in India: why your creatinine deserves attention",
      body: `Chronic kidney disease is common and often silent in India. Community studies such as the **SEEK-India** study have estimated that well over 1 in 10 adults has some degree of CKD, and many do not know it.

**1. Diabetes and high blood pressure drive the epidemic.** India has over 100 million adults with diabetes and a very large number with high blood pressure — together they account for the majority of CKD cases. If you have either condition, guidelines recommend checking **serum creatinine (with eGFR) and urine ACR at least once a year**.

**2. Herbal and traditional products can harm the kidneys.** Most herbal products are used safely, but some carry real kidney risk:
- **Aristolochic acid**, found in plants of the Aristolochia family, causes a severe, progressive kidney disease and is linked to urinary tract cancers. Products containing it have been banned in many countries, but mislabelled or unregulated preparations can still contain it.
- **Heavy metals** — a study published in JAMA found that about 1 in 5 Ayurvedic products sold online contained detectable lead, mercury or arsenic, all of which can damage the kidneys.

Always tell your doctor about every herbal, Ayurvedic, Unani, homeopathic or bodybuilding product you take, and prefer products from licensed, regulated manufacturers.

**3. CKD of unknown cause.** Some farming communities — most notably in the **Uddanam** region of coastal Andhra Pradesh — have high rates of kidney disease in people without diabetes or high blood pressure. Heat stress, dehydration, and environmental factors are being studied. If you live or work in such an area, regular creatinine and urine tests are worthwhile.

**4. Heat and dehydration.** Outdoor workers in Indian summers are at risk of repeated dehydration, which can injure the kidneys over time. Drinking enough water and taking breaks in the shade helps protect them.`,
    },
    {
      h2: "When should you see a doctor?",
      body: `**Book an appointment if:**
- Your creatinine is above the normal range on your report
- Your eGFR is below 60, or below 90 with protein in your urine
- You have diabetes or high blood pressure and have not had a kidney test in the past year
- Your creatinine has risen compared with your previous report, even if still "normal"
- You take herbal or traditional products regularly and have never had a kidney test

**Seek urgent medical care if:**
- You are passing very little or no urine
- You have sudden swelling of the face, legs or body with breathlessness
- Your creatinine has risen sharply over a few days, especially during an illness like dengue, leptospirosis or severe diarrhoea
- You feel very drowsy, confused or have severe vomiting with a known kidney problem

Kidney function lost to CKD usually cannot be regained, but its progression can often be slowed considerably when it is found early. A simple yearly creatinine, eGFR and urine ACR is one of the most valuable tests for anyone with diabetes or high blood pressure.`,
    },
  ],
  relatedLinks: [
    {
      label: "Creatinine reference page",
      href: "/parameters/creatinine",
      note: "normal ranges, what affects the result, and questions to ask your doctor.",
    },
    {
      label: "eGFR calculator (CKD-EPI 2021)",
      href: "/calculators/egfr",
      note: "turn your creatinine, age and sex into an eGFR and CKD stage.",
    },
    {
      label: "eGFR",
      href: "/parameters/egfr",
      note: "the estimated filtration rate — the clearest single measure of kidney function.",
    },
    {
      label: "Albumin-creatinine ratio (ACR)",
      href: "/parameters/albumin-creatinine-ratio-acr",
      note: "protein in the urine — often the earliest sign of kidney damage in diabetes.",
    },
    {
      label: "Urea",
      href: "/parameters/urea",
      note: "another waste product reported in the same kidney function test.",
    },
    {
      label: "Cystatin C",
      href: "/parameters/cystatin-c",
      note: "a kidney marker that is not affected by muscle mass or diet.",
    },
    {
      label: "BUN/creatinine ratio",
      href: "/parameters/bun-creatinine-ratio",
      note: "helps tell dehydration apart from kidney damage.",
    },
    {
      label: "HbA1c",
      href: "/parameters/hba1c",
      note: "diabetes control — the biggest driver of kidney disease in India.",
    },
  ],
  sources: [
    "Kidney Disease: Improving Global Outcomes (KDIGO) CKD Work Group. KDIGO 2024 Clinical Practice Guideline for the Evaluation and Management of Chronic Kidney Disease. Kidney Int. 2024;105(4S):S117–S314.",
    "Inker LA, et al. New creatinine- and cystatin C-based equations to estimate GFR without race. N Engl J Med. 2021;385(19):1737–1749.",
    "Singh AK, et al. Epidemiology and risk factors of chronic kidney disease in India — results from the SEEK (Screening and Early Evaluation of Kidney Disease) study. BMC Nephrol. 2013;14:114.",
    "Rajapurkar MM, et al. What do we know about chronic kidney disease in India: first report of the Indian CKD registry. BMC Nephrol. 2012;13:10.",
    "Anjana RM, et al. Metabolic non-communicable disease health report of India: the ICMR-INDIAB national cross-sectional study (ICMR-INDIAB-17). Lancet Diabetes Endocrinol. 2023;11(7):474–489.",
    "Saper RB, et al. Lead, mercury, and arsenic in US- and Indian-manufactured Ayurvedic medicines sold via the Internet. JAMA. 2008;300(8):915–923.",
    "Jadot I, et al. An integrated view of aristolochic acid nephropathy: update of the literature. Int J Mol Sci. 2017;18(2):297.",
    "Gummidi B, et al. A systematic study of the prevalence and risk factors of CKD in Uddanam, India. Kidney Int Rep. 2020;5(12):2246–2255.",
  ],
  faqs: [
    {
      q: "What is the normal creatinine level?",
      a: "For adults, normal serum creatinine is about 0.7–1.2 mg/dL for men and 0.5–1.0 mg/dL for women (roughly 62–106 µmol/L and 44–88 µmol/L). Labs differ slightly, so compare against the range on your own report. Your eGFR gives a more complete picture than creatinine alone.",
    },
    {
      q: "Is a creatinine of 1.5 mg/dL dangerous?",
      a: "A creatinine of 1.5 mg/dL is above the normal range for most adults and suggests reduced kidney filtering, but what it means depends on your age, sex and muscle mass. For an older woman it may correspond to an eGFR in the 30s; for a muscular young man it may be much closer to normal. Ask your doctor to check your eGFR and urine ACR, and to repeat the test.",
    },
    {
      q: "What is the difference between creatinine and eGFR?",
      a: "Creatinine is a waste product measured directly in your blood. eGFR is a calculation that uses your creatinine, age and sex to estimate how much blood your kidneys filter each minute. eGFR is the better measure of kidney function and is used to stage chronic kidney disease.",
    },
    {
      q: "Can dehydration increase creatinine?",
      a: "Yes. Dehydration reduces blood flow to the kidneys and can raise creatinine temporarily. This is common in Indian summers and during diarrhoea or vomiting. Creatinine usually returns to normal once you are well hydrated, which is why doctors often repeat a mildly high result.",
    },
    {
      q: "Why is creatinine lower in vegetarians?",
      a: "Meat and fish contain creatine, which the body converts into creatinine. Vegetarians take in no dietary creatine, so their creatinine tends to run slightly lower. This is normal, but it means a 'normal-looking' value may already be high for a vegetarian — eGFR and, if needed, cystatin C help clarify this.",
    },
    {
      q: "Can Ayurvedic or herbal medicines raise creatinine?",
      a: "Some can. Products containing aristolochic acid or contaminated with heavy metals such as lead, mercury or arsenic can damage the kidneys. Most herbal products are used safely, but always tell your doctor about every herbal, Ayurvedic or traditional product you take, and prefer licensed, regulated manufacturers.",
    },
    {
      q: "How often should people with diabetes check creatinine?",
      a: "Guidelines recommend checking serum creatinine (with eGFR) and a urine albumin-creatinine ratio at least once a year for everyone with diabetes or high blood pressure, and more often if kidney function is already reduced. Diabetes is the leading cause of chronic kidney disease in India.",
    },
  ],
};
