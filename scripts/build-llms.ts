/**
 * scripts/build-llms.ts — regenerates public/llms.txt: the full content map by
 * section so AI crawlers can enumerate the site, plus a one-line description of
 * what the site does and an HONEST privacy summary (no absolute claims).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { brand } from "@/lib/brand";
import { publishedParameterPages, PANELS, publishedParametersByPanel } from "@/content/parameters/data";
import { PREGNANCY_TESTS, TRIMESTER_LABELS } from "@/content/pregnancy/data";
import { getAllArticles } from "@/content/learn/articles";
import { REPORT_MECHANICS_PILLAR, REPORT_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS } from "@/content/learn/report-formats";

function build(): string {
  const base = brand.deployedUrl;
  const L: string[] = [];

  L.push(`# ${brand.name}`);
  L.push(
    `${brand.name} helps people understand their lab reports in plain language: it reads a report, checks each value against the reference range printed on that report, and explains it. This site is informational only — not medical advice.`,
  );
  L.push("");
  L.push("## Allowed");
  L.push(
    "All public content: /, /learn/*, /parameters/*, /parameters/panels/*, /pregnancy/*, /glossary, /compare, /privacy-first, /how-it-works, /pricing, /security, /legal/*",
  );
  L.push("");
  L.push("## Privacy (honest summary)");
  L.push(
    "Reports are sent over the internet to Google Document AI (to read the text) and Google Gemini (to explain anonymous numbers). Identifying details are removed before analysis, the original file is deleted within seconds by default, stored values are encrypted, and the AI providers are barred by business terms from training on the data. No online service can promise perfect security, and we make no absolute security claims. See /privacy-first.",
  );
  L.push("");

  L.push("## Panels (pillar pages)");
  for (const panel of PANELS) {
    L.push(`- ${panel.name}: ${base}/parameters/panels/${panel.slug}`);
  }
  L.push("");

  L.push(`## Parameters (${publishedParameterPages().length} pages), by panel`);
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
  L.push("");

  L.push("## Reading your report (how to read a lab report)");
  L.push(`- ${REPORT_MECHANICS_PILLAR.title}: ${base}/learn/reading-your-report`);
  for (const m of REPORT_MECHANICS_PAGES) {
    L.push(`- ${m.title}: ${base}/learn/reading-your-report/${m.slug}`);
  }
  L.push(`- Lab report format guides: ${base}/learn/reading-your-report/formats`);
  for (const f of REPORT_FORMATS) {
    L.push(`- ${f.title}: ${base}/learn/reading-your-report/formats/${f.slug}`);
  }
  L.push("");

  L.push("## Key pages");
  for (const [label, path] of [
    ["Analyse a lab report online (free)", "/analyze"],
    ["Lab report glossary (plain-language medical terms)", "/glossary"],
    ["Free vs Pro comparison", "/compare"],
    ["Privacy & why not just use ChatGPT", "/privacy-first"],
    ["How it works", "/how-it-works"],
    ["All parameters", "/parameters"],
    ["Pricing", "/pricing"],
    ["Security", "/security"],
    ["Search", "/search"],
  ] as const) {
    L.push(`- ${label}: ${base}${path}`);
  }
  L.push("");

  L.push("## Disallowed (private)");
  L.push("/api/*, /admin/*, /dashboard, /family, /settings/*, /consent, /annual-review, /results/*");
  L.push("");

  return L.join("\n");
}

writeFileSync(join(REPO_ROOT, "public", "llms.txt"), build());
console.log("llms.txt regenerated");
