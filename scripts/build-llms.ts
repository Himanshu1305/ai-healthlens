/**
 * scripts/build-llms.ts — regenerates public/llms.txt (Session 2 Task 7): a clear
 * editorial + authority section, the content taxonomy by section, and an honest
 * "what this site does not do" block, so AI crawlers understand what the site is,
 * what it covers, and its limits. Educational only — no diagnostic language, no
 * invented authority claims.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { brand } from "@/lib/brand";
import {
  publishedParameterPages,
  getParameterPage,
  PANELS,
  publishedParametersByPanel,
} from "@/content/parameters/data";
import { publishedPatternPages, patternH1 } from "@/content/patterns/data";
import { SYSTEM_INDEX } from "@/content/systems/data";
import { publishedConditionPages, conditionH1 } from "@/content/conditions/data";
import { PREGNANCY_TESTS, TRIMESTER_LABELS } from "@/content/pregnancy/data";
import { getAllArticles } from "@/content/learn/articles";
import { REPORT_MECHANICS_PILLAR, REPORT_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";
import { MCV_ARTICLE } from "@/content/blog/mcv";
import { MCH_ARTICLE } from "@/content/blog/mch";
import { TSH_ARTICLE } from "@/content/blog/tsh";
import { HEMOGLOBIN_ARTICLE } from "@/content/blog/hemoglobin";
import { WBC_ARTICLE } from "@/content/blog/wbc";
import { PLATELETS_ARTICLE } from "@/content/blog/platelets";
import { CREATININE_ARTICLE } from "@/content/blog/creatinine";
import { UNDERSTAND_COMPARISONS } from "@/content/understand/comparisons";

// The canonical production domain when built for production; falls back to the
// deployed workers URL otherwise. Keeps committed llms.txt consistent with prod.
function baseUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? brand.deployedUrl;
}

/** Top parameters by search volume, with a one-line description + source body. */
const TOP_PARAMETERS: Array<{ slug: string; desc: string }> = [
  { slug: "hemoglobin", desc: "oxygen-carrying protein; range and patterns (ICMR-NIN)" },
  { slug: "hba1c", desc: "3-month blood sugar average; ADA/RSSDI ranges" },
  { slug: "tsh", desc: "thyroid-stimulating hormone; ATA ranges" },
  { slug: "ldl-cholesterol", desc: "cardiovascular risk marker; NCEP ATP III ranges" },
  { slug: "creatinine", desc: "kidney filtration marker; KDIGO ranges" },
  { slug: "vitamin-d-25-oh", desc: "bone and immune health; ICMR ranges" },
  { slug: "vitamin-b12", desc: "nerve function; BSH ranges" },
  { slug: "ferritin", desc: "iron stores; BSH ranges" },
  { slug: "alt-sgpt", desc: "liver enzyme; AASLD ranges" },
  { slug: "egfr", desc: "kidney function estimate; KDIGO staging" },
  { slug: "fasting-glucose", desc: "single-moment blood sugar; ADA/RSSDI ranges" },
  { slug: "triglycerides", desc: "blood fat; NCEP ATP III ranges" },
  { slug: "hdl-cholesterol", desc: "protective cholesterol; NCEP ATP III ranges" },
  { slug: "total-cholesterol", desc: "overall cholesterol; NCEP ATP III ranges" },
  { slug: "uric-acid", desc: "purine by-product; cited ranges" },
  { slug: "calcium", desc: "bone and nerve mineral; cited ranges" },
  { slug: "crp", desc: "inflammation marker; cited ranges" },
  { slug: "platelet-count", desc: "clotting cells; cited ranges" },
  { slug: "ast-sgot", desc: "liver enzyme; AASLD ranges" },
  { slug: "ggt", desc: "liver enzyme; AASLD ranges" },
];

function build(): string {
  const base = baseUrl();
  const L: string[] = [];

  L.push(`# ${brand.name}`);
  L.push("");
  L.push(
    "> Patient education platform for blood test results. Explains what laboratory values mean, how tests relate to each other, and what questions to bring to a doctor. Educational only — not diagnosis, not medical advice, not a substitute for a clinician.",
  );
  L.push("");

  L.push("## Editorial standards");
  L.push(
    "- All reference ranges cited to ICMR-NIN, WHO, ADA, RSSDI, KDIGO, AASLD, NCEP ATP III, or peer-reviewed literature",
  );
  L.push(
    "- No diagnostic inference — we explain what values are, not what conditions a person has",
  );
  L.push("- Content reviewed on a rolling basis; lastReviewed dates on pages");
  L.push(`- Sources and method: ${base}/about/methodology`);
  L.push(`- Medical safety and limits: ${base}/about/medical-safety`);
  L.push("");

  L.push("## Allowed");
  L.push(
    "All public content: /, /analyze, /learn/*, /parameters/*, /parameters/panels/*, /patterns/*, /conditions/*, /understand/*, /pregnancy/*, /glossary, /compare, /about/methodology, /about/medical-safety, /privacy-first, /how-it-works, /pricing, /security, /legal/*. This site is informational only — not medical advice.");
  L.push("");

  L.push("## Privacy (honest summary)");
  L.push(
    "Reports are sent over the internet to Google Document AI (to read the text) and Google Gemini (to explain anonymous numbers). Identifying details are removed before analysis, the original file is deleted within seconds by default, stored values are encrypted, and the AI providers are barred by business terms from training on the data. No online service can promise perfect security, and we make no absolute security claims. See /privacy-first.",
  );
  L.push("");

  L.push("## Core guides");
  L.push(`- How to read a blood test report: ${base}/learn/reading-your-report`);
  L.push(`- Understand your results (by test and by condition): ${base}/understand`);
  L.push(`- All parameters A–Z: ${base}/parameters`);
  L.push(`- Enter or upload your results: ${base}/enter-results`);
  L.push(`- Pricing (free plan: 2 reports; Pro: unlimited reports, trends, doctor PDF, family profiles): ${base}/pricing`);
  L.push(`- Meera, the AI health guide that has read your report (Pro): ${base}/meera`);
  L.push(`- Annual blood test review (compare your reports across a year): ${base}/annual-blood-test-review`);
  L.push("");

  // SEO Sprint 1 (E.4) — calculators, blood test guides and test-vs-test pages.
  L.push("## Calculators");
  L.push(`- All health calculators: ${base}/calculators`);
  L.push(`- A1C to eAG calculator (ADA formula): ${base}/calculators/a1c`);
  L.push(`- eGFR calculator (CKD-EPI 2021, KDIGO stages): ${base}/calculators/egfr`);
  L.push(`- Cholesterol ratio calculator (TC/HDL, LDL/HDL, non-HDL): ${base}/calculators/cholesterol-ratio`);
  L.push("");

  L.push("## Blood test guides");
  L.push(`- All guides: ${base}/blog`);
  for (const a of [MCV_ARTICLE, MCH_ARTICLE, TSH_ARTICLE, HEMOGLOBIN_ARTICLE, WBC_ARTICLE, PLATELETS_ARTICLE, CREATININE_ARTICLE]) {
    L.push(`- ${a.title}: ${base}/blog/${a.slug}`);
  }
  L.push("");

  L.push("## Compare two tests");
  for (const c of UNDERSTAND_COMPARISONS) {
    L.push(`- ${c.h1.replace(/:.*$/, "")}: ${base}/understand/${c.slug}`);
  }
  L.push("");

  L.push("## Test panels");
  for (const panel of PANELS) {
    L.push(`- ${panel.name}: ${base}/parameters/panels/${panel.slug}`);
  }
  L.push("");

  L.push("## Parameter reference (top 20 by search volume)");
  for (const t of TOP_PARAMETERS) {
    const p = getParameterPage(t.slug);
    if (!p) continue;
    L.push(`- ${p.canonical}: ${base}/parameters/${p.slug} — ${t.desc}`);
  }
  L.push("");

  L.push("## Pattern pages (multi-parameter combinations)");
  for (const p of publishedPatternPages()) {
    L.push(`- ${patternH1(p)}: ${base}/patterns/${p.slug}`);
  }
  L.push("");

  // NIGHT1B Task 10 — body-system hubs in the taxonomy.
  L.push("## Tests by body system");
  L.push(`- All body systems: ${base}/systems`);
  for (const s of SYSTEM_INDEX) {
    L.push(`- ${s.name} (${s.primaryCount} tests): ${base}/systems/${s.slug}`);
  }
  L.push("");

  L.push("## Tests by condition");
  for (const c of publishedConditionPages()) {
    L.push(`- ${conditionH1(c)}: ${base}/conditions/${c.slug}`);
  }
  L.push("");

  L.push("## Languages");
  L.push(`- Hindi (हिंदी): 44 parameters — ${base}/hi/parameters`);
  L.push(`- Telugu (తెలుగు): 44 parameters — ${base}/te/parameters`);
  L.push(`- Spanish (Español): 44 parameters — ${base}/es/parameters`);
  L.push(`- All languages: ${base}/languages`);
  L.push("");

  // Full enumeration (kept so crawlers can reach every page).
  L.push(`## All parameters (${publishedParameterPages().length} pages), by panel`);
  for (const panel of PANELS) {
    const members = publishedParametersByPanel(panel.key);
    if (!members.length) continue;
    L.push(`### ${panel.name}`);
    for (const m of members) {
      L.push(`- ${m.canonical}: ${base}/parameters/${m.slug}`);
    }
  }
  L.push("");

  L.push("## Pregnancy (antenatal) tests");
  L.push(`- Pillar: ${base}/pregnancy`);
  for (const n of [1, 2, 3] as const) {
    L.push(`- ${TRIMESTER_LABELS[n]}: ${base}/pregnancy/trimester/${n}`);
  }
  for (const t of PREGNANCY_TESTS) {
    L.push(`- ${t.canonical}: ${base}/pregnancy/${t.slug}`);
  }
  L.push("");

  L.push("## Learn (articles)");
  for (const a of getAllArticles()) {
    L.push(`- ${a.title}: ${base}/learn/${a.category}/${a.slug}`);
  }
  L.push(`- ${REPORT_MECHANICS_PILLAR.title}: ${base}/learn/reading-your-report`);
  for (const m of REPORT_MECHANICS_PAGES) {
    L.push(`- ${m.title}: ${base}/learn/reading-your-report/${m.slug}`);
  }
  L.push(`- Lab report format guides: ${base}/learn/reading-your-report/formats`);
  for (const f of REPORT_FORMATS) {
    L.push(`- ${f.title}: ${base}/learn/reading-your-report/formats/${f.slug}`);
  }
  L.push("");

  L.push("## What this site does not do");
  L.push("- Does not diagnose medical conditions");
  L.push("- Does not recommend medications or treatments");
  L.push("- Does not replace clinical judgment");
  L.push("- Does not store reports beyond the user's session (unless opted in)");
  L.push("");

  L.push("## Disallowed (private)");
  L.push("/api/*, /admin/*, /dashboard, /family, /settings/*, /consent, /annual-review, /results/*");
  L.push("");

  return L.join("\n");
}

writeFileSync(join(REPO_ROOT, "public", "llms.txt"), build());
console.log("llms.txt regenerated");
