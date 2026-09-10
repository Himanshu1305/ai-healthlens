/**
 * content/parameters/cannot-tell-you.ts — Session 1 Task 5.
 *
 * "What this test alone cannot tell you", keyed by canonical parameter name.
 * A single, plain sentence per parameter stating the HONEST limit of the test in
 * isolation — the trust differentiator the founder asked for. Merged into the
 * page/card in content/parameters/data.ts (a per-fact `cannotTellYou` on the JSON
 * still wins). Tumour markers keep their own cited `cannotTellYou` on the fact.
 *
 * The T2 line holds here too: these sentences describe the LIMITS of a value,
 * never a diagnosis, and never a prediction about the reader.
 */
export const CANNOT_TELL_YOU: Record<string, string> = {
  HbA1c:
    "A single HbA1c shows your average sugar over recent months, but on its own it cannot confirm or rule out diabetes — that needs repeat testing and your doctor's review.",
  TSH:
    "TSH is a first signal of how your thyroid is working, but by itself it cannot tell you the cause or whether any treatment is needed without the thyroid hormones and your symptoms.",
  "ALT (SGPT)":
    "A raised ALT shows liver cells are under some stress, but on its own it cannot tell you why, or how your liver is working overall, without the other liver markers.",
  Creatinine:
    "Creatinine helps estimate kidney filtering, but a single value cannot separate a short-term dip from long-term kidney health, which needs repeat testing over time.",
  eGFR:
    "eGFR is an estimate based on creatinine, age and sex, so on its own it cannot confirm your kidney health without repeat testing and the fuller picture.",
  "LDL Cholesterol":
    "LDL is one part of heart risk, but on its own it cannot tell you your overall risk, which a doctor weighs with blood pressure, family history and other factors.",
  Ferritin:
    "Ferritin reflects your iron stores, but it can also rise with infection or inflammation, so on its own it cannot confirm the cause of a low or high reading.",
  "Vitamin D (25-OH)":
    "Vitamin D shows your current level, but a single reading cannot tell you the cause of a low value or how much it is affecting your bones.",
  "Vitamin B12":
    "A B12 level can be misleading on its own — it cannot always show whether your body is using B12 well, which sometimes needs further tests.",
  "Uric Acid":
    "A uric acid reading is one factor a doctor reads alongside your symptoms and history; on its own it cannot tell you the cause or what it means for you.",
  CRP:
    "CRP rises with inflammation anywhere in the body, so on its own it cannot tell you where the inflammation is or what is causing it.",
  "Total Bilirubin":
    "Bilirubin can rise for several ordinary reasons, so a single value on its own cannot tell you the cause without the other liver markers.",
  Albumin:
    "Albumin reflects protein and fluid balance, but on its own it cannot tell you the cause of a low value, which depends on nutrition, the liver and other factors.",
  Sodium:
    "Sodium reflects your body's fluid and salt balance, but a single value on its own cannot tell you the cause, which is read alongside hydration and any medicines.",
  Potassium:
    "A potassium value can be affected by how the blood sample was taken, so on its own it cannot confirm a true high or low without a repeat test when needed.",
  Calcium:
    "Total calcium is influenced by your albumin level, so on its own a single value cannot tell you your true calcium status without that context.",
  Phosphorus:
    "Phosphorus is read alongside calcium and the kidney markers, so on its own a single value cannot tell you the cause of a high or low reading.",
  Bicarbonate:
    "Bicarbonate reflects your body's acid and base balance, but on its own it cannot tell you the cause, which is read with your other electrolytes.",
  GGT:
    "GGT is a sensitive liver marker that rises for many reasons, so on its own it cannot tell you the cause without the other liver tests and your history.",
  "Alkaline Phosphatase (ALP)":
    "ALP can come from the liver or from the bones, so on its own it cannot tell you the source of a raised value without further tests.",
};
