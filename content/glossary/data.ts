/**
 * content/glossary/data.ts — plain-language glossary of the terms our parameter
 * pages use that a reader will not know (inflammation, adrenal glands, pituitary,
 * enzyme, antibody, plasma, serum, metabolism, …).
 *
 * Each entry is held to the same standards as every other page:
 *   - the definition follows the Plain-Language Standard (S1–S8)
 *   - a citation is attached WHERE the entry makes a factual claim
 *   - a stable `anchor` so /glossary#inflammation links directly and each term
 *     becomes its own long-tail search target ("what is inflammation in the body")
 *
 * The type + empty export existed first (Phase 0.4) so verify-content could gate
 * the entries as they were written.
 */
import type { Source } from "@/content/parameters/types";

export interface GlossaryEntry {
  /** URL anchor — kebab-case, unique. /glossary#<anchor> resolves here. */
  anchor: string;
  /** The term as a reader would type it, e.g. "Adrenal glands". */
  term: string;
  /** Other spellings/forms this term is known by (for inline-link matching). */
  aka?: string[];
  /** Plain-language definition — S1–S8. One idea per sentence, ≤25 words each. */
  definition: string;
  /** A real search phrase used as the H2 for this term, e.g. "What is inflammation?". */
  question: string;
  /** Attached WHERE the definition makes a factual claim. Optional otherwise. */
  source?: Source;
}

// A citation used by several anatomy/physiology definitions.
const MEDLINE: Source = {
  body: "MedlinePlus",
  detail: "MedlinePlus Medical Encyclopedia, U.S. National Library of Medicine",
  document: "MedlinePlus Medical Encyclopedia",
  url: "https://medlineplus.gov/encyclopedia.html",
};

export const GLOSSARY: GlossaryEntry[] = [
  {
    anchor: "inflammation",
    term: "Inflammation",
    aka: ["inflamed", "inflammatory"],
    definition:
      "Inflammation is how your body responds to injury or infection. Blood flow rises to the area, which can bring swelling, warmth or redness while your body repairs it.",
    question: "What is inflammation in the body?",
    source: MEDLINE,
  },
  {
    anchor: "adrenal-glands",
    term: "Adrenal glands",
    aka: ["adrenal gland", "adrenals"],
    definition:
      "Your adrenal glands are two small glands that sit on top of your kidneys. They make hormones that help your body handle stress, salt and blood pressure.",
    question: "What are the adrenal glands?",
    source: MEDLINE,
  },
  {
    anchor: "pituitary",
    term: "Pituitary gland",
    aka: ["pituitary"],
    definition:
      "The pituitary is a tiny gland at the base of your brain. It acts like a control centre, sending signals that tell other glands how much hormone to make.",
    question: "What does the pituitary gland do?",
    source: MEDLINE,
  },
  {
    anchor: "thyroid",
    term: "Thyroid gland",
    aka: ["thyroid"],
    definition:
      "The thyroid is a butterfly-shaped gland in your neck. It makes hormones that set the pace of your body, from your heartbeat to how fast you use energy.",
    question: "What is the thyroid gland?",
    source: MEDLINE,
  },
  {
    anchor: "hormone",
    term: "Hormone",
    aka: ["hormones", "hormonal"],
    definition:
      "A hormone is a chemical messenger your body makes in one place and sends through the blood to tell another part what to do.",
    question: "What is a hormone?",
    source: MEDLINE,
  },
  {
    anchor: "enzyme",
    term: "Enzyme",
    aka: ["enzymes"],
    definition:
      "An enzyme is a protein that speeds up a chemical reaction in your body. Liver enzymes, for example, help break things down so your body can use or clear them.",
    question: "What is an enzyme?",
    source: MEDLINE,
  },
  {
    anchor: "antibody",
    term: "Antibody",
    aka: ["antibodies"],
    definition:
      "An antibody is a protein your immune system makes to recognise and tag a specific germ or substance so your body can deal with it.",
    question: "What is an antibody?",
    source: MEDLINE,
  },
  {
    anchor: "plasma",
    term: "Plasma",
    definition:
      "Plasma is the pale liquid part of your blood. It carries your blood cells, nutrients and waste around your body.",
    question: "What is blood plasma?",
    source: MEDLINE,
  },
  {
    anchor: "serum",
    term: "Serum",
    definition:
      "Serum is the clear liquid left from blood after it has clotted. Many lab tests measure the substances found in this liquid.",
    question: "What is serum in a blood test?",
    source: MEDLINE,
  },
  {
    anchor: "metabolism",
    term: "Metabolism",
    aka: ["metabolic", "metabolise"],
    definition:
      "Metabolism is the set of processes your body uses to turn food into energy and building blocks. It keeps your cells running day and night.",
    question: "What is metabolism?",
    source: MEDLINE,
  },
  {
    anchor: "protein",
    term: "Protein",
    aka: ["proteins"],
    definition:
      "A protein is a building block your body uses for structure and to carry out tasks. Muscles, enzymes and antibodies are all made of proteins.",
    question: "What is a protein in the body?",
    source: MEDLINE,
  },
  {
    anchor: "cholesterol",
    term: "Cholesterol",
    definition:
      "Cholesterol is a waxy, fatty substance your body needs to build cells. Your body carries it in the blood in different packages that a lipid test measures.",
    question: "What is cholesterol?",
    source: {
      body: "NHLBI",
      detail: "National Heart, Lung, and Blood Institute — Blood Cholesterol",
      document: "Blood Cholesterol (NHLBI Health Topics)",
      url: "https://www.nhlbi.nih.gov/health/blood-cholesterol",
    },
  },
  {
    anchor: "glucose",
    term: "Glucose",
    aka: ["blood sugar", "blood glucose"],
    definition:
      "Glucose is the main sugar in your blood. Your body gets it from food and uses it as its main source of energy.",
    question: "What is glucose (blood sugar)?",
    source: MEDLINE,
  },
  {
    anchor: "red-blood-cells",
    term: "Red blood cells",
    aka: ["red blood cell", "red cells", "RBC"],
    definition:
      "Red blood cells are the cells that carry oxygen from your lungs to the rest of your body. They give blood its red colour.",
    question: "What are red blood cells?",
    source: MEDLINE,
  },
  {
    anchor: "white-blood-cells",
    term: "White blood cells",
    aka: ["white blood cell", "white cells", "WBC"],
    definition:
      "White blood cells are part of your immune system. They help your body find and fight germs like bacteria and viruses.",
    question: "What are white blood cells?",
    source: MEDLINE,
  },
  {
    anchor: "platelets",
    term: "Platelets",
    aka: ["platelet"],
    definition:
      "Platelets are tiny cell fragments in your blood. They gather and stick together to help stop bleeding when you get a cut.",
    question: "What are platelets?",
    source: MEDLINE,
  },
  {
    anchor: "kidneys",
    term: "Kidneys",
    aka: ["kidney", "renal"],
    definition:
      "Your kidneys are two bean-shaped organs that filter your blood. They remove waste and extra water, which leave your body as urine.",
    question: "What do the kidneys do?",
    source: MEDLINE,
  },
  {
    anchor: "liver",
    term: "Liver",
    aka: ["hepatic"],
    definition:
      "Your liver is a large organ that processes what you eat and drink. It helps clear waste, stores energy and makes proteins your body needs.",
    question: "What does the liver do?",
    source: MEDLINE,
  },
  {
    anchor: "reference-range",
    term: "Reference range",
    aka: ["reference interval", "normal range"],
    definition:
      "A reference range is the band of values a lab expects for most healthy people. Your result is compared against your own lab's range.",
    question: "What is a reference range on a lab report?",
    source: {
      body: "MedlinePlus",
      detail: "MedlinePlus — Reference ranges and what they mean",
      document: "Reference Ranges and What They Mean (MedlinePlus)",
      url: "https://medlineplus.gov/lab-tests/reference-range/",
    },
  },
];

export const GLOSSARY_PAGE = {
  primaryKeyword: "lab report glossary",
  h1: "Lab Report Glossary: Plain-Language Medical Terms",
  title: "Lab Report Glossary — Plain-Language Medical Terms",
  metaDescription:
    "A plain-language lab report glossary. Understand the medical terms on your blood test — inflammation, serum, enzymes, antibodies and more, in plain words.",
  lastReviewed: "2026-08-28",
  intro:
    "Lab reports and health pages use words most people never learn. This lab report glossary explains those terms in plain words, so you can read your own results with more confidence.",
} as const;

/** The glossary rendered as FAQ pairs (term question → definition). */
export function glossaryFaqs(): { q: string; a: string }[] {
  return GLOSSARY.map((e) => ({ q: e.question, a: e.definition }));
}

/** Lookup by anchor (used by inline links + the anchor-resolution test). */
export function glossaryByAnchor(): Map<string, GlossaryEntry> {
  return new Map(GLOSSARY.map((e) => [e.anchor, e]));
}
