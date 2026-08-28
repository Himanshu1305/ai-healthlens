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
 * Populated in Phase 3. The type + empty export exist first so verify-content can
 * gate the entries as they are written (Phase 0.4).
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

export const GLOSSARY: GlossaryEntry[] = [];

/** Lookup by anchor (used by inline links + the anchor-resolution test). */
export function glossaryByAnchor(): Map<string, GlossaryEntry> {
  return new Map(GLOSSARY.map((e) => [e.anchor, e]));
}
