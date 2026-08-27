/**
 * content/parameters/range-context.ts — cited "the range means different things
 * for different people" notes, keyed by canonical name.
 *
 * WHY. The results page and parameter page print the lab's reference range (e.g.
 * HbA1c "0 – 5.7 %"). For some parameters that interval is the NON-diabetic /
 * general-population reference, and a person already living with the condition
 * has a DIFFERENT, individual target that their doctor sets. Showing only the
 * general interval, with no context, is misleading for that reader.
 *
 * WHAT WE DO / DO NOT SAY. We state the factual context calmly. We never label
 * anyone, never decide whether the reader has the condition, and never tell
 * anyone what their target is — that is the treating doctor's decision. Every
 * note ends by pointing back to the doctor. Applied ONLY where a real, citable
 * divergence exists; left undefined everywhere else (no note is invented to fill
 * the field).
 *
 * Held to the plain-language standard S1–S8 by scripts/verify-content.ts.
 */
import type { RangeContext } from "@/content/parameters/types";

export const RANGE_CONTEXT: Record<string, RangeContext> = {
  HbA1c: {
    note:
      "The range printed on a report is usually the reference for people without diabetes [ADA, 2024]. For someone already living with diabetes, the doctor sets an individual target, which is often different [ADA, 2024; RSSDI, 2022]. The ADA notes that targets are individualised by age, other health conditions, and how long someone has had diabetes [ADA, 2024]. Your doctor sets the target that is right for you.",
    sources: [
      { body: "ADA", detail: "Standards of Care in Diabetes — Glycemic Targets", year: "2024" },
      { body: "RSSDI", detail: "RSSDI clinical practice recommendations for type 2 diabetes in India", year: "2022" },
    ],
  },
  "Fasting Glucose": {
    note:
      "The printed range is usually the reference for people without diabetes [ADA, 2024]. For someone already living with diabetes, the day-to-day target the doctor sets can be different [ADA, 2024]. Targets are individualised by age and other health conditions [ADA, 2024]. Your doctor sets the target that is right for you.",
    sources: [
      { body: "ADA", detail: "Standards of Care in Diabetes — Glycemic Targets", year: "2024" },
    ],
  },
  "LDL Cholesterol": {
    note:
      "The printed range is a general reference, not a personal goal [Lipid Association of India, 2020]. The level a doctor aims for depends on your overall heart risk. A higher-risk person is usually given a lower goal. Your doctor sets the goal that is right for you.",
    sources: [
      { body: "Lipid Association of India", detail: "Expert Consensus on management of dyslipidaemia in Indians", year: "2020" },
    ],
  },
  TSH: {
    note:
      "The printed range is a general adult reference [ATA, 2012]. The upper limit can shift with age, and in pregnancy it differs by trimester [ATA, 2012]. Which range applies depends on your age and situation. Your doctor sets the range that is right for you.",
    sources: [
      { body: "ATA", detail: "American Thyroid Association guidelines on thyroid function and pregnancy", year: "2012" },
    ],
  },
};
