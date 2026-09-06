/** CONTENT_NIGHT Task 4 — panel landing pages (condition-type /understand pages).
 * Generates intro + FAQs via Gemini (number-free), merges into the pipeline index
 * with deterministic member landings + hubs. npx tsx scripts/gen-panel-pages.ts */
import { loadDevVars } from "./_env"; loadDevVars();
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "./_env";
import { callGemini } from "@/lib/ai/providers/gemini";

const PANELS = [
  { slug: "cbc-test", title: "CBC blood test", query: "CBC test kya hota hai / normal range", members: ["hemoglobin","rbc","wbc","platelets","hematocrit"], hubs: ["iron-rich-foods"] },
  { slug: "lipid-profile-test", title: "Lipid Profile test", query: "lipid profile test normal range", members: ["total-cholesterol","ldl","hdl","triglycerides"], hubs: ["fibre-rich-foods","omega-3-rich-foods"] },
  { slug: "liver-function-test", title: "Liver Function Test (LFT)", query: "LFT test results explained", members: ["alt","ast","bilirubin","albumin"], hubs: ["protein-rich-foods"] },
  { slug: "kidney-function-test", title: "Kidney Function Test (KFT)", query: "kidney function test results", members: ["creatinine","urea","uric-acid","egfr"], hubs: ["protein-rich-foods"] },
  { slug: "thyroid-profile-test", title: "Thyroid Profile test", query: "thyroid profile test results", members: ["tsh","t3","t4","anti-tpo"], hubs: ["selenium-rich-foods"] },
];
function prompt(p: typeof PANELS[number]): string {
  return `Write a PANEL overview for "${p.title}" (target query "${p.query}"), grouping: ${p.members.join(", ")}.
STRICT: NO numbers/ranges/thresholds, NO diagnosis, NO "you have", NO health claims, NO medicine/dose, NO "widely considered". Explain what the panel is FOR and why a doctor orders it together. Plain calm English.
Return STRICT JSON: {"intro":"2-3 sentences, no numbers","faqs":[{"q":"","a":""}] (exactly 4)}`;
}
interface PanelGen { intro: string; faqs: { q: string; a: string }[] }
function ex(t: string): PanelGen {const c=t.replace(/^```(?:json)?/i,"").replace(/```\s*$/,"").trim();return JSON.parse(c.slice(c.indexOf("{"),c.lastIndexOf("}")+1)) as PanelGen;}
async function main(){
  const idxPath = join(REPO_ROOT, "content/understand/_pipeline/index.json");
  const idx = JSON.parse(readFileSync(idxPath,"utf8"));
  for (const p of PANELS){
    process.stderr.write(`panel ${p.slug}...\n`);
    let gen:PanelGen|null=null;
    for(let a=0;a<3&&!gen;a++){ try{ gen=ex(await callGemini(prompt(p),"flash")); }catch{ await new Promise(r=>setTimeout(r,2000)); } }
    if(!gen){ console.error("FAILED",p.slug); continue; }
    idx.conditions[p.slug]={ intro: gen.intro, faqs: gen.faqs, title: p.title, members: p.members, hubs: p.hubs };
    await new Promise(r=>setTimeout(r,2000));
  }
  writeFileSync(idxPath, JSON.stringify(idx,null,2));
  process.stderr.write("merged panels into index.json\n");
}
main();
