/**
 * scripts/gen-hindi-pages.ts — GROWTH Tasks 6-7. Generate simple, conversational
 * Hindi (Devanagari) prose for the high-volume Hindi health queries via Gemini.
 * Numeric ranges are FIXED (passed in, already cited to the same sources as the
 * English pages) so the model never invents a figure. Output → /tmp/hindi-pages.json
 * for review + assembly into content/hi/parameters.ts. 2s delay between calls.
 */
import { loadDevVars } from "./_env";
loadDevVars();
import { writeFileSync } from "node:fs";
import { callGemini } from "@/lib/ai/providers/gemini";

interface Seed {
  slug: string;
  testName: string; // kept in English inside Hindi text
  h1: string;
  queries: string[];
  rangeFact: string; // the cited range, verbatim, to weave in (already cited)
  citation: string;
  extra?: string; // e.g. iron foods guidance for haemoglobin
}

const SEEDS: Seed[] = [
  {
    slug: "hemoglobin",
    testName: "Haemoglobin",
    h1: "हीमोग्लोबिन क्या होता है?",
    queries: ["hemoglobin kya hota hai", "hemoglobin kam hone ke karan", "hemoglobin badhane ke upay"],
    rangeFact: "Men: 13.0–17.0 g/dL; Women: 12.0–15.0 g/dL [ICMR-NIN, 2020]",
    citation: "[ICMR-NIN, 2020]",
    extra: "Mention that iron-rich foods (green leafy vegetables, lentils, jaggery) provide iron, which the body needs to make haemoglobin. Do NOT tell the reader to eat anything or promise it will raise haemoglobin — only state the nutritional fact.",
  },
  {
    slug: "vitamin-d",
    testName: "Vitamin D (25-OH)",
    h1: "विटामिन D टेस्ट क्या होता है?",
    queries: ["vitamin d ki kami ke lakshan", "vitamin d kya hota hai", "vitamin d test kya hai"],
    rangeFact: "Deficiency <12 ng/mL, Insufficiency 12–20 ng/mL, Sufficiency >20 ng/mL [ICMR, 2020]",
    citation: "[ICMR, 2020]",
  },
  {
    slug: "hba1c",
    testName: "HbA1c",
    h1: "HbA1c टेस्ट क्या होता है?",
    queries: ["HbA1c kya hai", "diabetes test kya hota hai", "sugar test HbA1c"],
    rangeFact: "<5.7% (normal); 5.7–6.4% (prediabetes); ≥6.5% (consistent with a diabetes diagnosis) [ADA, 2024]",
    citation: "[ADA, 2024]",
  },
  {
    slug: "tsh",
    testName: "TSH",
    h1: "TSH (थायरॉइड) टेस्ट क्या होता है?",
    queries: ["thyroid test kya hota hai", "TSH kya hai", "thyroid TSH normal range"],
    rangeFact: "0.4–4.0 mIU/L (adults) [ATA, 2014]",
    citation: "[ATA, 2014]",
  },
  {
    slug: "lipid-profile",
    testName: "Total Cholesterol",
    h1: "कोलेस्ट्रॉल (लिपिड प्रोफाइल) टेस्ट क्या होता है?",
    queries: ["cholesterol kya hai", "lipid profile test kya hota hai", "cholesterol normal range"],
    rangeFact: "Desirable: <200 mg/dL; Borderline High: 200–239 mg/dL; High: ≥240 mg/dL [NCEP ATP III, 2002]",
    citation: "[NCEP ATP III, 2002]",
  },
];

function prompt(s: Seed): string {
  return `You write patient-education content for an Indian lab-report explainer.
Write in SIMPLE, CONVERSATIONAL HINDI using DEVANAGARI script (not clinical Hindi).
Keep the medical test name in English: "${s.testName}". Keep units (g/dL, ng/mL, %, mIU/L, mg/dL) as-is.

STRICT RULES (a violation means the whole answer is discarded):
- NO health claims. NO diagnosis language. Do NOT say the equivalent of "this cures / treats / fixes" (कोई "इलाज", "दवाई", "ठीक करता है" जैसी बात नहीं).
- Never tell the reader to take medicine or a dose.
- Frame "low"/"high" as what a DOCTOR will consider — never diagnose the reader.
- Cite the SAME source the English page uses. When you state the normal range, use EXACTLY this and keep the bracket citation: "${s.rangeFact}".
${s.extra ? "- " + s.extra : ""}

Return STRICT JSON (no markdown fence), with these keys, all values in Hindi Devanagari:
{
  "metaDescription": "120-150 char Hindi meta description for search",
  "intro": "2-3 sentence Hindi intro: what this test measures",
  "whatItMeasures": "1 short Hindi paragraph (<=3 sentences)",
  "lowMeans": "1 short Hindi paragraph on what a LOW result may mean — doctor-will-consider framing, no diagnosis",
  "highMeans": "1 short Hindi paragraph on what a HIGH result may mean — doctor-will-consider framing, no diagnosis",
  ${s.extra ? '"foodsNote": "1 short Hindi paragraph on iron-rich foods as a nutrition fact (cited), no instruction to eat",' : ""}
  "faqs": [ {"q":"Hindi question targeting a real search query","a":"Hindi answer, 1-3 sentences"} ]  // exactly 5 FAQs
}
The FAQs must target these search intents: ${s.queries.join("; ")}.`;
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/^```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function main() {
  const out: Record<string, unknown> = {};
  for (const s of SEEDS) {
    process.stderr.write(`generating ${s.slug}...\n`);
    let parsed: unknown = null;
    for (let attempt = 0; attempt < 3 && !parsed; attempt++) {
      try {
        const text = await callGemini(prompt(s), "flash");
        parsed = extractJson(text);
      } catch (e) {
        process.stderr.write(`  attempt ${attempt + 1} failed: ${(e as Error).message}\n`);
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    out[s.slug] = { seed: s, content: parsed };
    await new Promise((r) => setTimeout(r, 2000)); // rate-limit
  }
  writeFileSync("/tmp/hindi-pages.json", JSON.stringify(out, null, 2));
  process.stderr.write("wrote /tmp/hindi-pages.json\n");
}

main();
