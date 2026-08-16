/**
 * scripts/verify-content.ts — guardrails for public copy + palette.
 *
 *  1. Banned marketing terms must NOT appear in app/, locales/, content/.
 *     Boundary language: we "help you understand / track / prepare questions",
 *     never "diagnose / detect disease / screen for / ...".
 *  2. Hex colors in app/ + components/ must all belong to the DESIGN-SYSTEM
 *     token set (defined in app/globals.css). Everything else uses Tailwind
 *     token classes; a stray hex is off-palette and fails.
 *
 * Exits non-zero on any hit.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { REPO_ROOT } from "./_env";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { ARTICLES } from "@/content/learn/articles";
import {
  longSentences,
  avgWordsPerSentence,
  paragraphSentenceCount,
  unglossedJargon,
  inPlainWordsViolations,
  questionViolations,
  DIRECTIONS,
  QUESTION_GROUP_KEYS,
  MAX_AVG_WORDS_PER_SENTENCE,
  MAX_PARAGRAPH_SENTENCES,
  MAX_SENTENCE_WORDS,
} from "@/lib/content/plain-language";
import { QUESTION_GROUP_ORDER } from "@/lib/types";

// Day-5 ABSOLUTE CONTENT TRUTH RULES (T1–T6). A hit is a launch-blocking
// failure. These govern every word of public copy. Grouped by rule for clarity.
const BANNED_TERMS = [
  // T1 — never claim data does not go to the internet (it does: Document AI + Gemini).
  "never leaves your device",
  "never goes to the internet",
  "never goes online",
  "fully offline",
  "we never see your data",
  "zero-knowledge",
  "end-to-end encrypted",
  // Security absolutes no online service can honestly promise.
  "100% secure",
  "completely safe",
  // T3 — the IMA does not publish reference ranges.
  "IMA range",
  "Indian Medical Association range",
  // T5/T6 — regulatory marketing boundary + no medical reviewer exists.
  "diagnose",
  "detect disease",
  "screen for",
  "know what's wrong",
  "AI doctor",
  "medically reviewed",
  "doctor-approved",
  "cure",
];

// DESIGN-SYSTEM palette (lowercase, no #). Anything else in app/ + components/ is off-palette.
const ALLOWED_HEX = new Set([
  "faf7f2",
  "ffffff",
  "e7e0d6",
  "1c2b3a",
  "5b6673",
  "1f6b4a",
  "2e7d52",
  "b45309",
  "b91c1c",
  // Google "G" logo — required exact brand colors (third-party asset, not part
  // of our palette). Used only in the "Continue with Google" button icon.
  "4285f4",
  "34a853",
  "fbbc05",
  "ea4335",
]);

const BANNED_ROOTS = ["app", "locales", "content"];
const HEX_ROOTS = ["app", "components"];

const TEXT_EXTS = new Set([".ts", ".tsx", ".css", ".json", ".md"]);

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walk(full));
    } else if (TEXT_EXTS.has(extname(name))) {
      out.push(full);
    }
  }
  return out;
}

interface Hit {
  file: string;
  line: number;
  detail: string;
}

// The two security absolutes are BANNED as a claim ("we are 100% secure") but
// the honest hedge that no service can be perfectly secure ("no method is 100%
// secure") is explicitly endorsed by truth rule T2. So they are only flagged
// when NOT preceded by a negation within the surrounding window.
const HEDGEABLE = new Set(["100% secure", "completely safe"]);
const NEGATION_RE = /\b(no|not|never|cannot|can't|isn't|aren't|won't|n't|without)\b/i;

function scanBanned(): Hit[] {
  const hits: Hit[] = [];
  const regexes = BANNED_TERMS.map(
    (t) =>
      [t, new RegExp("\\b" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + "\\b", "gi")] as const,
  );
  for (const root of BANNED_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        for (const [term, re] of regexes) {
          re.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = re.exec(line)) !== null) {
            if (HEDGEABLE.has(term)) {
              const before = line.slice(Math.max(0, m.index - 80), m.index);
              if (NEGATION_RE.test(before)) continue; // honest hedge (T2) — allowed
            }
            hits.push({ file, line: i + 1, detail: `banned term "${term}"` });
          }
        }
      });
    }
  }
  return hits;
}

function scanHex(): Hit[] {
  const hits: Hit[] = [];
  const hexRe = /#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g;
  for (const root of HEX_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        let m: RegExpExecArray | null;
        hexRe.lastIndex = 0;
        while ((m = hexRe.exec(line)) !== null) {
          const hex = m[1].toLowerCase();
          if (!ALLOWED_HEX.has(hex)) {
            hits.push({ file, line: i + 1, detail: `off-palette hex #${hex}` });
          }
        }
      });
    }
  }
  return hits;
}

// --- Day 7 Plain-Language Standard (S1–S8), measurable enforcement. -----------
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scanPlainLanguage(): Hit[] {
  const hits: Hit[] = [];
  const push = (id: string, detail: string) =>
    hits.push({ file: id, line: 0, detail });

  // ---- Parameters (151): full S1–S8 + direction + grouped questions. ----
  for (const p of PARAMETER_PAGES) {
    const id = `parameter:${p.slug}`;

    // S2 — inPlainWords required + constrained.
    for (const v of inPlainWordsViolations(p.inPlainWords))
      push(id, `inPlainWords ${v}`);

    // Direction field required + citation discipline.
    if (!DIRECTIONS.includes(p.direction as never))
      push(id, `direction missing/invalid ("${p.direction}")`);
    if (!p.directionExplanation || p.directionExplanation.trim().length === 0)
      push(id, "directionExplanation empty");
    if (p.direction && p.direction !== "balance" && !p.directionSource?.body)
      push(id, `direction "${p.direction}" has no directionSource citation`);

    // Grouped questions: non-empty, ordered, valid keys, safe.
    if (!p.questionGroups || p.questionGroups.length === 0) {
      push(id, "no questionGroups");
    } else {
      let lastOrder = -1;
      for (const g of p.questionGroups) {
        if (!QUESTION_GROUP_KEYS.includes(g.group as never))
          push(id, `invalid question group "${g.group}"`);
        if (!g.questions || g.questions.length === 0)
          push(id, `empty question group "${g.group}"`);
        const order = QUESTION_GROUP_ORDER.indexOf(g.group);
        if (order < lastOrder) push(id, `question groups out of order at "${g.group}"`);
        lastOrder = order;
        for (const q of g.questions ?? [])
          for (const v of questionViolations(q))
            push(id, `question ${v}: "${q.slice(0, 60)}"`);
      }
    }

    // S1/S-paragraph/S-jargon over body PROSE. The auto-generated range FAQ and
    // "factors that affect it" FAQ are data readouts (reference-range cut-offs +
    // a factor enumeration), not prose — their length is driven by immutable
    // range data, so they are excluded from the sentence-length/paragraph rules.
    // The rendered answer-first lede (whatItIs + whyTested) IS checked as a
    // paragraph so its combined length still obeys the ≤4-sentence rule.
    const paragraphs = [
      p.inPlainWords,
      p.whatItIs,
      p.whyTested,
      p.highMeans,
      p.lowMeans,
      p.directionExplanation,
      p.indiaContext ?? "",
      `${p.whatItIs} ${p.whyTested}`,
    ].filter((s) => s && s.trim().length > 0);

    for (const para of paragraphs) {
      for (const s of longSentences(para))
        push(id, `sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 70)}…"`);
      if (paragraphSentenceCount(para) > MAX_PARAGRAPH_SENTENCES)
        push(id, `paragraph >${MAX_PARAGRAPH_SENTENCES} sentences: "${para.slice(0, 50)}…"`);
    }
    const avg = avgWordsPerSentence(paragraphs);
    if (avg > MAX_AVG_WORDS_PER_SENTENCE)
      push(id, `avg words/sentence ${avg.toFixed(1)} > ${MAX_AVG_WORDS_PER_SENTENCE}`);
    for (const j of unglossedJargon(paragraphs.join(" ")))
      push(id, `unglossed jargon "${j}"`);
  }

  // ---- Pregnancy tests: S1/paragraph/jargon over prose. ----
  for (const test of PREGNANCY_TESTS) {
    const id = `pregnancy:${test.slug}`;
    const paragraphs = [
      test.whatItIs,
      test.whyInPregnancy,
      test.whenInSchedule,
      test.noRangeNote,
      test.discussWithObstetrician,
      ...test.faqs.map((f) => f.a),
    ].filter((s) => s && s.trim().length > 0);
    for (const para of paragraphs) {
      for (const s of longSentences(para))
        push(id, `sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 70)}…"`);
      if (paragraphSentenceCount(para) > MAX_PARAGRAPH_SENTENCES)
        push(id, `paragraph >${MAX_PARAGRAPH_SENTENCES} sentences`);
    }
    const avg = avgWordsPerSentence(paragraphs);
    if (avg > MAX_AVG_WORDS_PER_SENTENCE)
      push(id, `avg words/sentence ${avg.toFixed(1)} > ${MAX_AVG_WORDS_PER_SENTENCE}`);
    for (const j of unglossedJargon(paragraphs.join(" ")))
      push(id, `unglossed jargon "${j}"`);
  }

  // ---- Learn articles: S1/paragraph/jargon over stripped HTML. ----
  for (const a of ARTICLES) {
    const id = `article:${a.slug}`;
    const body = stripHtml(a.content);
    for (const s of longSentences(body))
      push(id, `sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 70)}…"`);
    for (const j of unglossedJargon(body))
      push(id, `unglossed jargon "${j}"`);
  }

  return hits;
}

function main() {
  const rel = (f: string) => f.replace(REPO_ROOT + "/", "");
  const banned = scanBanned();
  const hex = scanHex();
  const plain = scanPlainLanguage();

  console.log("CONTENT GUARDRAILS");
  console.log("==================");
  console.log(`banned-term hits: ${banned.length}`);
  console.log(`off-palette hex hits: ${hex.length}`);
  console.log(`plain-language (S1–S8) hits: ${plain.length}`);

  const all = [...banned, ...hex, ...plain];
  if (all.length) {
    console.log("------------------");
    for (const h of all) console.log(`  ${rel(h.file)}:${h.line} — ${h.detail}`);
    console.log("==================");
    console.log("RESULT: FAIL ❌");
    process.exitCode = 1;
  } else {
    console.log("==================");
    console.log("RESULT: PASS ✅");
  }
}

main();
