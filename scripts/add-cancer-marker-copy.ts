/**
 * scripts/add-cancer-marker-copy.ts — OVERNIGHT2 Task 5. Every tumour-marker fact
 * ALREADY names "cancer marker" in its whatItIs body copy (a prior session added
 * it), so no body edit is needed — adding one to `purpose` only duplicates whatItIs
 * and trips the Content-V2 no-shared-phrase rule. What was still missing is the
 * dedicated "Is X a cancer marker?" FAQ, added here (idempotently) via `extraFaqs`.
 * The H1 ("Tumour markers", panel-driven) is untouched. The answer is authored — no
 * diagnosis, ≤25-word sentences, no health claim; verify:content is the gate.
 *
 *   npx tsx scripts/add-cancer-marker-copy.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

const FILE = "content/parameters/facts/tumour-markers.json";

interface Fact {
  canonical: string;
  extraFaqs?: Array<{ q: string; a: string }>;
  [k: string]: unknown;
}

function faq(name: string): { q: string; a: string } {
  return {
    q: `Is ${name} a cancer marker?`,
    a: `${name} is sometimes called a cancer marker, though it is more precisely a tumour marker. A doctor reads it alongside your history, imaging and other tests — never as proof of cancer on its own.`,
  };
}

const facts = JSON.parse(readFileSync(FILE, "utf8")) as Fact[];
let added = 0;
for (const f of facts) {
  const hasFaq = (f.extraFaqs ?? []).some((q) => /cancer marker/i.test(q.q));
  if (!hasFaq) {
    f.extraFaqs = [...(f.extraFaqs ?? []), faq(f.canonical)];
    added++;
  }
}
writeFileSync(FILE, JSON.stringify(facts, null, 2) + "\n");
console.log(`Added the cancer-marker FAQ to ${added}/${facts.length} tumour markers.`);
console.log(facts.map((f) => f.canonical).join(", "));
