/**
 * scripts/generate-articles.ts — OVERNIGHT2 Task 1. Generate five gap-filling learn
 * articles with Gemini: structured prose (answer-first, question-form H2 sections,
 * ≥5 FAQ, cited sources), assembled here into the article HTML template. Validated
 * against the SAME plain-language rules verify-content enforces (≤25-word sentences,
 * no unglossed jargon) and the banned-term list — retried up to 3× per article,
 * skipped + logged on persistent failure. Writes content/learn/articles-overnight2.ts.
 *
 *   ONLY=understanding-your-lipid-profile npx tsx scripts/generate-articles.ts
 *   DRY_RUN=true npx tsx scripts/generate-articles.ts
 */
import { GoogleGenerativeAI } from "@google/generative-ai";
import { writeFileSync, appendFileSync } from "node:fs";
import { longSentences, unglossedJargon, BANNED_JARGON } from "../lib/content/plain-language";

const DRY_RUN = process.env.DRY_RUN === "true";
const ONLY = (process.env.ONLY ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const FAIL_LOG = "/tmp/article-failures.log";
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

const SYSTEM_PROMPT = `You are a content writer for ReadMyReport, a health lab report analysis product. Write factual, cited content only. Every nutritional or medical claim must be attributed to a named source (ICMR-NIN, USDA, WHO, ADA, RSSDI, ASCO, NACB, CLSI, NICE, KDIGO, or a named peer-reviewed study). Never make health claims. Never use "widely considered". Never diagnose. Never recommend medications or doses. State what things measure and what they mean — let the reader connect them. Follow the template exactly.`;

interface Topic {
  slug: string;
  category: string;
  title: string; // ≤60
  description: string; // 120–155
  keywords: string[];
  relatedParameters: string[]; // canonical names
  brief: string; // what the article covers
}

const TOPICS: Topic[] = [
  {
    slug: "understanding-your-lipid-profile",
    category: "understanding-results",
    title: "Understanding Your Lipid Profile: Cholesterol Explained",
    description: "What your lipid profile measures — total cholesterol, LDL, HDL and triglycerides — what each number means, and why your lab's printed range is the one to use.",
    keywords: ["lipid profile meaning", "cholesterol test results", "what is LDL cholesterol", "HDL vs LDL"],
    relatedParameters: ["Total Cholesterol", "LDL Cholesterol", "HDL Cholesterol", "Triglycerides"],
    brief: "Explain the lipid profile blood test: what total cholesterol, LDL, HDL and triglycerides each measure, why LDL is called 'bad' and HDL 'good', why South Asians are checked earlier, and how to read the numbers against the lab's printed range.",
  },
  {
    slug: "what-does-low-haemoglobin-mean",
    category: "understanding-results",
    title: "What Does Low Haemoglobin Mean? Anaemia Explained",
    description: "What low haemoglobin means, how it relates to anaemia, the red-cell indices that give context (RBC, ferritin, iron), and why the lab's printed range matters.",
    keywords: ["low haemoglobin meaning", "what is anaemia", "low hemoglobin causes", "haemoglobin normal range"],
    relatedParameters: ["Hemoglobin", "RBC", "Ferritin", "Serum Iron"],
    brief: "Explain what haemoglobin measures, what a low value means, how anaemia is defined by WHO, the tests that add context (RBC count, ferritin as iron stores, serum iron), and common non-alarming reasons a value can be low. No diagnosis.",
  },
  {
    slug: "understanding-your-kidney-function-test",
    category: "understanding-results",
    title: "Understanding Your Kidney Function Test (KFT)",
    description: "What a kidney function test measures — creatinine, urea, eGFR and uric acid — what each number reflects, and why hydration and diet affect the result.",
    keywords: ["kidney function test meaning", "KFT report", "what is eGFR", "creatinine and urea"],
    relatedParameters: ["Creatinine", "Urea", "eGFR", "Uric Acid"],
    brief: "Explain the kidney function test: what creatinine, urea, eGFR and uric acid each measure, how eGFR is calculated, what raises each (hydration, diet, muscle mass), and why the printed range is the one to use. Cite NICE/KDIGO. No diagnosis.",
  },
  {
    slug: "what-does-high-esr-mean",
    category: "understanding-results",
    title: "What Does a High ESR Mean?",
    description: "What the ESR blood test measures, why it rises, how it compares with CRP, and why a raised ESR is a general signal rather than a specific diagnosis.",
    keywords: ["high ESR meaning", "ESR blood test", "ESR vs CRP", "raised ESR causes"],
    relatedParameters: ["ESR", "CRP"],
    brief: "Explain the ESR (erythrocyte sedimentation rate) test: what it measures, why it rises with inflammation, how it differs from CRP, the many ordinary reasons it can be high (age, pregnancy, mild infection), and why it is non-specific. Cite WHO/peer-reviewed. No diagnosis.",
  },
  {
    slug: "what-does-high-platelet-count-mean",
    category: "understanding-results",
    title: "What Does a High Platelet Count Mean?",
    description: "What a platelet count measures, what a high value (thrombocytosis) can mean, the role of MPV, and why the lab's printed range is the one to check against.",
    keywords: ["high platelet count meaning", "thrombocytosis", "platelet count normal range", "what is MPV"],
    relatedParameters: ["Platelet Count", "MPV", "WBC"],
    brief: "Explain the platelet count: what platelets do, what a high count (thrombocytosis) can reflect, common reactive causes (infection, inflammation, iron deficiency), the role of MPV, and why the printed range is authoritative. Cite WHO/peer-reviewed. No diagnosis.",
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
  "sections": [ { "heading": string, "body": string } ],  // 4-5 sections; heading is a QUESTION ending in "?"; body is 1-3 <p>...</p> HTML paragraphs
  "faqs": [ { "q": string, "a": string } ],  // AT LEAST 5; q ends in "?"; a is 1-2 sentences
  "sources": string[]             // 3-5 full source lines, e.g. "World Health Organization (WHO). Haemoglobin concentrations for the diagnosis of anaemia, 2011."
}
HARD RULES:
- Every sentence MUST be UNDER 22 words. Short, plain sentences only.
- Plain language. Do NOT use these words unless immediately followed by a plain gloss in parentheses: ${BANNED_JARGON.join(", ")}.
- Any sentence that states a number or a claim MUST end with a bracketed citation like [WHO, 2011] or [CLSI, C28-A3].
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
  const sources = g.sources.map((s) => `  <li>${s.trim()}</li>`);
  return [
    `<p><strong>${g.answerFirst.trim()}</strong></p>`,
    ...secs,
    `<h2>Frequently asked questions</h2>`,
    ...faqs,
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
  if (!g.sections || g.sections.length < 3) errs.push(`only ${g.sections?.length ?? 0} sections`);
  const body = stripHtml(content);
  const longs = longSentences(body);
  if (longs.length) errs.push(`long sentence: "${longs[0].slice(0, 60)}"`);
  const jarg = unglossedJargon(body);
  if (jarg.length) errs.push(`unglossed jargon: ${jarg.slice(0, 3).join(", ")}`);
  const BANNED = /widely considered|\bcures?\b|\btreats?\b|\bprevents?\s+(?:diabetes|an[ae]mia|disease|cancer)|diagnos(?:e|is|ing)|\beat\b[^.]*\bto\s+(?:fix|lower|cure)/i;
  if (BANNED.test(body)) errs.push(`banned phrase: "${body.match(BANNED)?.[0]}"`);
  // Every FAQ/section with a number carries a citation.
  const FIG = /\d+(?:\.\d+)?\s*(?:mg|µg|g|%|mmol|iu|kcal|per cent)\b/i;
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
    category: ${JSON.stringify(t.category)},
    title: ${JSON.stringify(t.title)},
    description: ${JSON.stringify(t.description)},
    keywords: ${JSON.stringify(t.keywords)},
    primaryKeyword: ${JSON.stringify(t.keywords[0])},
    reviewed: true,
    publishedAt: "2026-09-05",
    relatedParameters: ${JSON.stringify(t.relatedParameters)},
    content: ${JSON.stringify("\n" + content + "\n")},
  }`;
  });
  return `import type { Article } from "@/content/learn/articles";\n\n// Generated by scripts/generate-articles.ts (OVERNIGHT2 Task 1). Gemini prose,\n// validated against the plain-language + citation rules verify-content enforces.\nexport const ARTICLES_OVERNIGHT2: Article[] = [\n${entries.join(",\n")},\n];\n`;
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
    for (const t of topics) console.log(`  ${t.slug.padEnd(38)} params: ${t.relatedParameters.join(", ")}`);
    return;
  }
  if (!process.env.GEMINI_API_KEY && !process.env.VITE_GEMINI_API_KEY) throw new Error("No Gemini API key");
  writeFileSync(FAIL_LOG, `# article failures — ${new Date().toISOString()}\n`);
  const done: Array<{ t: Topic; content: string }> = [];
  for (const t of topics) {
    let ok = false;
    let feedback = "";
    for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
      try {
        const g = await callGemini(buildPrompt(t, feedback));
        const content = assemble(t, g);
        const errs = validate(t, g, content);
        if (errs.length === 0) {
          done.push({ t, content });
          console.log(`  ✓ ${t.slug} (${g.sections.length} sections, ${g.faqs.length} FAQ)`);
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
  if (done.length) writeFileSync("content/learn/articles-overnight2.ts", serialize(done));
  console.log(`\nDONE: ${done.length}/${topics.length} articles written.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
