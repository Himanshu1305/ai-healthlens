/**
 * content/understand/conditions.ts — condition overview pages (GROWTH Tasks 13-16).
 * AUTO-ASSEMBLED by scripts/assemble-understand.ts. Prose carries NO numbers.
 */
import type { UnderstandCondition } from "@/content/understand/types";

export const UNDERSTAND_CONDITIONS: UnderstandCondition[] = [
  {
    kind: "condition",
    slug: "diabetes-tests",
    h1: "Understanding your diabetes blood tests",
    title: "Understanding your diabetes blood tests",
    metaDescription: "Understanding your diabetes blood tests: what each test measures, what a high or low result can mean, and what your doctor will consider — in plain words.",
    primaryKeyword: "diabetes blood tests",
    intro: "These tests work together to show how your body manages sugar and how your pancreas produces insulin. While glucose and HbA1c track your current and recent blood sugar patterns, insulin and C-peptide show how hard your body is working to keep those levels stable. Reviewing them as a group helps your doctor understand the root cause of any blood sugar changes.",
    memberLandingSlugs: ["hba1c", "fasting-glucose", "insulin", "c-peptide"],
    foodHubSlugs: ["fibre-rich-foods"],
    faqs: [
      { q: "Why are insulin and C-peptide tested alongside blood sugar?", a: "Blood sugar tests show the amount of glucose circulating in your body, while insulin and C-peptide show your body's natural response to that sugar. Looking at both helps your doctor see whether your pancreas makes enough insulin or if your cells are having trouble using it." },
      { q: "What is the difference between fasting glucose and HbA1c?", a: "Fasting glucose gives a snapshot of your blood sugar at the exact moment of the test after not eating. In contrast, HbA1c reflects your average blood sugar trends over recent months." },
      { q: "Why is C-peptide useful if insulin is already measured?", a: "C-peptide is created at the same time as natural insulin and stays in the bloodstream longer, making it easier to measure accurately. It gives your doctor a dependable measure of how much insulin your pancreas is producing on its own." },
      { q: "Do I need to prepare before taking this group of tests?", a: "Yes, fasting tests require you to avoid food and drink except plain water for several hours beforehand. Your doctor or diagnostic lab will give you clear instructions on how to prepare for your blood draw." },
    ],
    lastReviewed: "2026-09-06",
  },
  {
    kind: "condition",
    slug: "thyroid-tests",
    h1: "Understanding your thyroid blood tests",
    title: "Understanding your thyroid blood tests",
    metaDescription: "Understanding your thyroid blood tests: what each test measures, what a high or low result can mean, and what your doctor will consider — in plain words.",
    primaryKeyword: "thyroid blood tests",
    intro: "Your thyroid gland works closely with your brain to balance your body's energy and daily rhythm. Tests for TSH, T3, T4, and Anti-TPO antibodies look at both the signals sent to your thyroid and the hormones it releases. Checking them as a group helps your doctor see the full picture of your thyroid function and immune activity.",
    memberLandingSlugs: ["tsh", "t3", "t4", "anti-tpo"],
    foodHubSlugs: ["selenium-rich-foods"],
    faqs: [
      { q: "Why are TSH, T3, and T4 tested together?", a: "TSH is the messenger hormone from your brain, while T3 and T4 are the active hormones produced by your thyroid. Checking them together shows how well your brain and thyroid communicate with each other." },
      { q: "What is the purpose of an Anti-TPO test?", a: "The Anti-TPO test checks for proteins produced by your own immune system. It helps your doctor see if your immune system is interacting with your thyroid tissue." },
      { q: "Do I need to fast before a thyroid blood test?", a: "Fasting rules can vary depending on your lab and whether other tests are ordered at the same time. Check with your testing center or doctor for their specific morning instructions." },
      { q: "Why is a thyroid profile preferred over a single test?", a: "A single marker only shows one part of your body's hormonal response. A full panel gives your doctor the context needed to understand where any imbalance might be coming from." },
    ],
    lastReviewed: "2026-09-06",
  },
];
