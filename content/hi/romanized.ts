/**
 * content/hi/romanized.ts — Session 2 Task 5. Indian users constantly search in
 * Roman Hindi ("hemoglobin kam kyu hota hai", "TSH test kya hota hai"). Each
 * Hindi parameter page surfaces one FAQ whose QUESTION is the common Romanised
 * (Latin-script) search query, with a natural Devanagari ANSWER — exactly how
 * Indian users search (Roman) but read (Devanagari).
 *
 * Injected at the render + JSON-LD layer (NOT into HINDI_PARAMETERS), so the
 * source data keeps its Devanagari-only-question invariant (tests/growth-hindi),
 * while the rendered page and its FAQ schema carry the Romanised query.
 *
 * The question is a real search query, under 15 words, and never a health claim.
 * The answer carries no banned phrase, no diagnosis and no medicine.
 */
import type { HindiParameterPage, HindiFaq } from "@/content/hi/types";
import { getParameterPage } from "@/content/parameters/data";

/** The clean test name for the query (drop a trailing "(…)" qualifier). */
function queryName(page: HindiParameterPage): string {
  return page.testName.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

/** The Romanised-question FAQ for a Hindi page (Latin question, Devanagari answer). */
export function romanizedSearchFaq(page: HindiParameterPage): HindiFaq {
  const name = queryName(page);
  const kind = getParameterPage(page.enSlug)?.sampleType === "blood" ? "ब्लड" : "लैब";
  // No range on the English page, or a study's cut-off: never call it the "normal range".
  const hasRange = page.rangeFact !== "" && !/\bstudy\b|\bstudies\b/i.test(page.rangeFact);
  const range = hasRange
    ? `वयस्कों के लिए इसकी सामान्य रेंज ${page.rangeFact} मानी जाती है।`
    : "इसकी कोई एक तय रेंज नहीं है, इसलिए अपनी रिपोर्ट पर लिखी बात देखें।";
  return {
    q: `${name} test kya hota hai aur normal range kya hai?`,
    a: `${page.testName} एक सामान्य ${kind} टेस्ट है। ${range} रिपोर्ट की पूरी व्याख्या आपके डॉक्टर आपके लक्षणों और इतिहास के साथ करते हैं।`,
  };
}

/** The page's FAQs with the Romanised search FAQ appended (for render + schema). */
export function hindiFaqsWithRomanized(page: HindiParameterPage): HindiFaq[] {
  return [...page.faqs, romanizedSearchFaq(page)];
}
