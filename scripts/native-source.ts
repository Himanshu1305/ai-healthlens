/**
 * npx tsx scripts/native-source.ts <slug…>
 * The English facts a writer needs. For an older page pass its enSlug.
 */
import { getParameterPage } from "@/content/parameters/data";
import { foodHubFor, rangeFactFor } from "./native-lib";

for (const slug of process.argv.slice(2)) {
  const p = getParameterPage(slug);
  if (!p) {
    console.log(`\n### ${slug}: no such English page`);
    continue;
  }
  const lines: [string, string | undefined][] = [
    ["testName", p.canonical],
    ["rangeFact", JSON.stringify(rangeFactFor(p))],
    ["citation", JSON.stringify(p.citation)],
    ["foodHubSlug", foodHubFor(slug)],
    ["inPlainWords", p.inPlainWords],
    ["lede", p.answerLede],
    ["whatItIs", p.whatItIs],
    ["whyTested", p.whyTested],
    ["purpose", p.purpose],
    ["analogy", p.analogy],
    ["direction", p.directionExplanation],
    ["rangeNote", p.rangeContext?.note],
    ["groupRanges", p.groupRanges?.map((g) => `${g.group}: ${g.range}`).join(" | ")],
    ["lowMeans", p.lowMeans],
    ["highMeans", p.highMeans],
    ["whenLow", p.consequencesLow],
    ["whenHigh", p.consequencesHigh],
    ["urgentHelp", p.urgentHelp],
    ["cannotTellYou", p.cannotTellYou ?? "(none written: say only that one result is not enough on its own; a doctor reads it with symptoms, history and related tests)"],
    ["factors", p.factorsAffecting?.join(", ")],
    ["benignCauses", p.benignCauses?.map((c) => c.cause).join(" | ")],
    ["seriousCauses", p.seriousCauses?.map((c) => c.cause).join(" | ")],
    ["trend", p.trendNote],
    ["foodsIndian", p.foodSources?.indian?.foods],
    ["foodsOther", p.foodSources?.international?.foods],
    ["india", p.indiaContext],
    ["lifestyle", p.lifestyleNote],
    ["medicines", p.medicationNote],
    ["time", p.timeContext],
    ["family", p.familyContext],
  ];
  console.log(`\n### ${slug}`);
  for (const [k, v] of lines) if (v) console.log(`${k}: ${v}`);
  // The other FAQs only repeat the fields above.
  for (const f of p.faqs.slice(5)) console.log(`faq: ${f.q} — ${f.a}`);
}
