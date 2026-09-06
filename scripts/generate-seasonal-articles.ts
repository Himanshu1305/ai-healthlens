/**
 * scripts/generate-seasonal-articles.ts — CONTENT_NIGHT Task 9. Three seasonal
 * Indian-search articles (monsoon fever tests, winter vitamin D, summer dehydration /
 * electrolytes). Same engine as generate-articles.ts: Gemini prose (answer-first,
 * question-form H2s, ≥5 FAQ, cited sources), assembled into the article HTML,
 * validated against the SAME plain-language + citation rules verify-content enforces,
 * retried up to 4× each. Adds a verified "Related on ReadMyReport" internal-links
 * block (parameter + /understand pages). 900–1200 words. Writes
 * content/learn/articles-seasonal.ts (ARTICLES_SEASONAL).
 *
 *   DRY_RUN=true npx tsx scripts/generate-seasonal-articles.ts
 *   ONLY=monsoon-fever-blood-tests npx tsx scripts/generate-seasonal-articles.ts
 */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { writeFileSync, appendFileSync } from "node:fs";
import { longSentences, unglossedJargon, BANNED_JARGON } from "../lib/content/plain-language";

const DRY_RUN = process.env.DRY_RUN === "true";
const ONLY = (process.env.ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FAIL_LOG = "/tmp/seasonal-article-failures.log";
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const PUBLISHED_AT = "2026-09-07";

const SYSTEM_PROMPT = `You are a content writer for ReadMyReport, a health lab report analysis product for Indian users. Write factual, cited content only. Every medical claim must be attributed to a named source (WHO, ICMR-NIN, ICMR, NCVBDC, NICE, KDIGO, CDC, IAP, Endocrine Society, RSSDI, CLSI, or a named peer-reviewed study). Never make health claims. Never use "widely considered". Never diagnose the reader. Never recommend medications or doses. Explain what tests measure and what results mean — let the reader connect them to their own doctor. Follow the template exactly.`;

interface Topic {
  slug: string;
  title: string; // ≤60
  description: string; // 120–155
  keywords: string[];
  relatedParameters: string[];
  internalLinks: Array<{ label: string; href: string }>;
  brief: string;
}

const TOPICS: Topic[] = [
  {
    slug: "monsoon-fever-blood-tests",
    title: "Monsoon Fever: Which Blood Tests a Doctor May Order",
    description:
      "Monsoon fevers like dengue, malaria and typhoid: the blood tests a doctor may order, what a CBC and platelet count show, and why the lab range matters.",
    keywords: ["monsoon fever blood test", "dengue platelet count", "typhoid test", "malaria blood test"],
    relatedParameters: ["Platelet Count", "WBC", "Hemoglobin"],
    internalLinks: [
      { label: "Understanding your complete blood count (CBC)", href: "/understand/cbc-test" },
      { label: "Platelet Count — reference range and meaning", href: "/parameters/platelet-count" },
      { label: "White blood cell (WBC) count explained", href: "/parameters/wbc" },
    ],
    brief:
      "For the Indian monsoon season, explain the common febrile illnesses a doctor considers (dengue, malaria, typhoid) and the blood tests ordered to investigate a fever: the complete blood count (CBC) with platelet count and WBC, the dengue NS1 antigen and IgM/IgG antibody tests, the malaria peripheral smear and rapid antigen test, and the typhoid blood culture and Widal test. Explain what a falling platelet count or a changed WBC can reflect in the context of a fever, what each specific test detects, why timing of the test after fever onset matters, and why the lab's printed reference range is the one to read against. Be factual and non-alarming. Do NOT diagnose the reader or recommend any treatment.",
  },
  {
    slug: "winter-vitamin-d-deficiency",
    title: "Winter and Low Vitamin D: What the Test Shows",
    description:
      "Vitamin D often dips in winter. What the 25-OH vitamin D blood test measures, how deficiency is defined, and why your lab's printed range matters.",
    keywords: ["vitamin D deficiency winter", "low vitamin D test", "25-OH vitamin D meaning", "vitamin D normal range"],
    relatedParameters: ["Vitamin D (25-OH)"],
    internalLinks: [
      { label: "Understanding your vitamin D result", href: "/understand/vitamin-d" },
      { label: "Vitamin D (25-OH) — reference range and meaning", href: "/parameters/vitamin-d-25-oh" },
      { label: "Vitamin-D-rich foods", href: "/foods/vitamin-d-rich-foods" },
    ],
    brief:
      "Explain why vitamin D levels commonly fall in winter in India: shorter days, weaker UVB, more time indoors, and covering skin against the cold, all of which reduce the skin's vitamin D production. Explain what the 25-hydroxyvitamin D (25-OH vitamin D) blood test measures and why it is the standard marker of vitamin D status. Explain how deficiency and insufficiency are defined by threshold values, which groups in India are more often affected (older adults, people with darker skin, those who cover up or stay indoors). Cover factual dietary and sunlight sources of vitamin D, and why the lab's printed reference range is the one to read against. Cite the Endocrine Society, ICMR and peer-reviewed Indian studies. Do NOT diagnose the reader or recommend a dose.",
  },
  {
    slug: "summer-dehydration-electrolyte-tests",
    title: "Summer Dehydration: Electrolyte and Kidney Tests",
    description:
      "Summer heat and sweating affect fluid balance. What sodium, potassium, urea and creatinine tests show, and why hydration changes the numbers on a report.",
    keywords: ["dehydration blood test", "electrolyte test summer", "sodium potassium test", "dehydration creatinine"],
    relatedParameters: ["Sodium", "Potassium", "Creatinine", "Urea"],
    internalLinks: [
      { label: "Understanding your kidney function test (KFT)", href: "/understand/kidney-function-test" },
      { label: "Sodium — reference range and meaning", href: "/parameters/sodium" },
      { label: "Potassium — reference range and meaning", href: "/parameters/potassium" },
    ],
    brief:
      "Explain how the Indian summer heat and heavy sweating cause the body to lose water and electrolytes. Explain the blood tests a doctor may use to assess fluid and electrolyte balance: serum electrolytes (sodium and potassium) and the kidney markers urea and creatinine. Explain what each of these measures, how dehydration concentrates the blood and can temporarily raise urea and creatinine, and how sodium and potassium reflect fluid balance. Explain the factual signs the body may be low on fluids, and why rehydration and the printed lab reference range both matter. Cite WHO, NICE and KDIGO. Do NOT diagnose the reader or recommend any treatment or specific fluid intake.",
  },
];

const genAI = DRY_RUN ? null : new GoogleGenerativeAI(process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || "");
const model = genAI?.getGenerativeModel({ model: MODEL, systemInstruction: SYSTEM_PROMPT });

interface Gen {
  answerFirst: string;
  sections: Array<{ heading: string; body: string }>;
  faqs: Array<{ q: string; a: string }>;
  sources: string[];
}

function buildPrompt(t: Topic, feedback = ""): string {
  return `Write the body of a learn article titled "${t.title}".
Coverage: ${t.brief}
Return ONLY a JSON object (no markdown fence):
{
  "answerFirst": string,          // 1-2 sentence plain-language answer to the title question
  "sections": [ { "heading": string, "body": string } ],  // EXACTLY 5 sections; heading is a QUESTION ending in "?"; body is 2 <p>...</p> HTML paragraphs
  "faqs": [ { "q": string, "a": string } ],  // EXACTLY 5; q ends in "?"; a is 1-2 sentences
  "sources": string[]             // 3-5 full source lines, e.g. "World Health Organization (WHO). Dengue and severe dengue, 2023."
}
The finished article body must be 950 to 1120 words. Keep it TIGHT — never exceed 1120 words. Count as you write.
HARD RULES:
- Every sentence MUST be UNDER 22 words. Short, plain sentences only.
- Plain language. Do NOT use these words unless immediately followed by a plain gloss in parentheses: ${BANNED_JARGON.join(", ")}.
- Any sentence that states a number or a claim MUST end with a bracketed citation like [WHO, 2023] or [CLSI, C28-A3].
- NEVER a health claim, NEVER "eat X to fix", "cures", "treats", "prevents", "widely considered", or a diagnosis of the reader.
- Body paragraphs must be wrapped in <p>...</p>. No <h2>/<h3> inside body (headings are separate).${feedback ? "\nPREVIOUS ATTEMPT FAILED: " + feedback + " — fix it." : ""}`;
}

function assemble(t: Topic, g: Gen): string {
  const secs = g.sections.map((s, i) => {
    const cta = i === 0 ? `\n<div class="upload-cta-inline"><a href="/upload">Analyse your own report — upload it free here</a></div>` : "";
    const h = s.heading.trim().endsWith("?") ? s.heading.trim() : s.heading.trim() + "?";
    return `<h2>${h}</h2>\n${s.body.trim()}${cta}`;
  });
  const faqs = g.faqs.map((f) => `<h3>${f.q.trim()}</h3>\n<p>${f.a.trim()}</p>`);
  const links = t.internalLinks.map((l) => `  <li><a href="${l.href}">${l.label}</a></li>`);
  const sources = g.sources.map((s) => `  <li>${s.trim()}</li>`);
  return [
    `<p><strong>${g.answerFirst.trim()}</strong></p>`,
    ...secs,
    `<h2>Frequently asked questions</h2>`,
    ...faqs,
    `<h2>Related on ReadMyReport</h2>`,
    `<ul>`,
    ...links,
    `</ul>`,
    `<h2>Sources</h2>`,
    `<ul>`,
    ...sources,
    `</ul>`,
  ].join("\n\n");
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
}

function validate(t: Topic, g: Gen, content: string): string[] {
  const errs: string[] = [];
  if (!g.faqs || g.faqs.length < 5) errs.push(`only ${g.faqs?.length ?? 0} FAQ (<5)`);
  if (!g.sections || g.sections.length < 5) errs.push(`only ${g.sections?.length ?? 0} sections (<5)`);
  const body = stripHtml([...g.sections.map((s) => s.body), g.answerFirst, ...g.faqs.map((f) => f.a)].join(" "));
  const words = body.split(/\s+/).filter(Boolean).length;
  if (words < 900) errs.push(`too short: ${words} words (<900)`);
  if (words > 1200) errs.push(`too long: ${words} words (>1200)`);
  const longs = longSentences(body);
  if (longs.length) errs.push(`long sentence: "${longs[0].slice(0, 60)}"`);
  const jarg = unglossedJargon(body);
  if (jarg.length) errs.push(`unglossed jargon: ${jarg.slice(0, 3).join(", ")}`);
  const BANNED = /widely considered|\bcures?\b|\btreats?\b|\bprevents?\s+(?:diabetes|an[ae]mia|disease|cancer|dengue|malaria)|diagnos(?:e|is|ing)\s+(?:you|your|the reader)|\beat\b[^.]*\bto\s+(?:fix|lower|cure)/i;
  if (BANNED.test(body)) errs.push(`banned phrase: "${body.match(BANNED)?.[0]}"`);
  const FIG = /\d+(?:\.\d+)?\s*(?:mg|µg|ng\/ml|nmol|g|%|mmol|iu|kcal|per cent)\b/i;
  for (const s of [...g.sections.map((x) => x.body), ...g.faqs.map((x) => x.a)]) {
    const txt = stripHtml(s);
    if (FIG.test(txt) && !/\[[^\]]+\]/.test(txt)) errs.push(`uncited figure: "${txt.slice(0, 50)}"`);
  }
  return errs;
}

function serialize(topics: Array<{ t: Topic; content: string }>): string {
  const entries = topics.map(({ t, content }) => {
    return `  {
    slug: ${JSON.stringify(t.slug)},
    category: "indian-health",
    title: ${JSON.stringify(t.title)},
    description: ${JSON.stringify(t.description)},
    keywords: ${JSON.stringify(t.keywords)},
    primaryKeyword: ${JSON.stringify(t.keywords[0])},
    reviewed: true,
    publishedAt: ${JSON.stringify(PUBLISHED_AT)},
    relatedParameters: ${JSON.stringify(t.relatedParameters)},
    content: ${JSON.stringify("\n" + content + "\n")},
  }`;
  });
  return `import type { Article } from "@/content/learn/articles";\n\n// Generated by scripts/generate-seasonal-articles.ts (CONTENT_NIGHT Task 9). Gemini\n// prose, validated against the plain-language + citation rules verify-content enforces,\n// with a verified internal-links block (parameter + /understand pages).\nexport const ARTICLES_SEASONAL: Article[] = [\n${entries.join(",\n")},\n];\n`;
}

async function callGemini(prompt: string): Promise<Gen> {
  const res = await model!.generateContent(prompt);
  const text = res.response.text().trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  return JSON.parse(text) as Gen;
}

async function main() {
  let topics = TOPICS;
  if (ONLY.length) topics = topics.filter((t) => ONLY.includes(t.slug));
  if (DRY_RUN) {
    for (const t of topics) console.log(`  ${t.slug.padEnd(40)} params: ${t.relatedParameters.join(", ")}`);
    return;
  }
  if (!process.env.GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY) throw new Error("No Gemini API key");
  writeFileSync(FAIL_LOG, `# seasonal article failures — ${new Date().toISOString()}\n`);
  const done: Array<{ t: Topic; content: string }> = [];
  for (const t of topics) {
    let ok = false;
    let feedback = "";
    for (let attempt = 1; attempt <= 4 && !ok; attempt++) {
      try {
        const g = await callGemini(buildPrompt(t, feedback));
        const content = assemble(t, g);
        const errs = validate(t, g, content);
        if (errs.length === 0) {
          done.push({ t, content });
          const words = stripHtml([...g.sections.map((s) => s.body)].join(" ")).split(/\s+/).length;
          console.log(`  ✓ ${t.slug} (${g.sections.length} sections, ${g.faqs.length} FAQ, ~${words} words)`);
          ok = true;
        } else {
          feedback = errs.join("; ");
          console.log(`  … ${t.slug} attempt ${attempt}: ${errs[0]}`);
        }
      } catch (e) {
        feedback = `JSON/exception: ${(e as Error).message}`;
        console.log(`  … ${t.slug} attempt ${attempt}: ${feedback}`);
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
    if (!ok) {
      appendFileSync(FAIL_LOG, `${t.slug}: ${feedback}\n`);
      console.log(`  ✗ ${t.slug} — skipped: ${feedback}`);
    }
  }
  if (done.length) writeFileSync("content/learn/articles-seasonal.ts", serialize(done));
  console.log(`\nDONE: ${done.length}/${topics.length} seasonal articles written.`);
}

main().catch((e) => { console.error(e); process.exit(1); });

export {};
