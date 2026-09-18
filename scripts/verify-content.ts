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
import { publishedFoodHubs, validateHub } from "@/content/foods/data";
import { publishedFoodPages, validateFoodPage } from "@/content/foods/food-pages";
import { PREGNANCY_TESTS } from "@/content/pregnancy/data";
import { ARTICLES } from "@/content/learn/articles";
import { ALL_MECHANICS_PAGES } from "@/content/learn/report-mechanics";
import { REPORT_FORMATS, REPORT_FORMATS_PILLAR } from "@/content/learn/report-formats";
import {
  longSentences,
  avgWordsPerSentence,
  paragraphSentenceCount,
  unglossedJargon,
  inPlainWordsViolations,
  questionViolations,
  sharedConsecutiveWordRun,
  DIRECTIONS,
  QUESTION_GROUP_KEYS,
  MAX_AVG_WORDS_PER_SENTENCE,
  MAX_PARAGRAPH_SENTENCES,
  MAX_SENTENCE_WORDS,
} from "@/lib/content/plain-language";
import { QUESTION_GROUP_ORDER } from "@/lib/types";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";
import { GLOSSARY } from "@/content/glossary/data";
import { COMBINATION_RULES } from "@/lib/questions/combinations";
import {
  buildSynthesisPartB,
  type SynthParam,
} from "@/lib/results/synthesis";
import {
  diagnosticInferenceViolations,
  predictionViolations,
  hasCitationMarker,
} from "@/lib/content/synthesis-safety";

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
  "e8f5f0",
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

// --- Day 8 (T7): medication names + dosage forms must never appear. -----------
// (a) explicit generic drug names, word-boundary matched (so "Cystatin" is safe);
// (b) a "capitalised drug-like token + dose" pattern (Metformin 500 mg); and
// (c) a "<number> <dose-unit> <frequency>" pattern (500 mg daily). The dose
// patterns use a slash lookahead so lab concentrations (140 mg/dL) never fire
// (Lesson #18), and a stoplist so sentence-initial capitals (Under 100 mg/dL)
// are not mistaken for a drug token.
const DRUG_NAME_RE = new RegExp(
  "\\b(" + BANNED_DRUG_NAMES.map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\b",
  "gi",
);
const DOSE_UNIT = "(?:mg|mcg|µg|iu|units)";
const DOSE_STOPWORDS = new Set([
  "under","below","above","about","around","roughly","nearly","over","value","less",
  "some","the","this","that","when","your","each","only","near","only","between","from",
  "typically","usually","often","generally","a","an","and","or","of","to","up","at",
]);
const DRUG_DOSE_RE = new RegExp(
  "\\b([A-Z][a-z]{3,})\\s+\\d+(?:\\.\\d+)?\\s?" + DOSE_UNIT + "\\b(?![/a-z])",
  "g",
);
const DOSE_FREQ_RE = new RegExp(
  "\\b\\d+(?:\\.\\d+)?\\s?" + DOSE_UNIT +
    "\\s+(?:daily|per day|once|twice|thrice|nightly|weekly|bd|od|tds|qid|a day|every day|every night)\\b",
  "gi",
);

function scanDrugsAndDosages(): Hit[] {
  const hits: Hit[] = [];
  for (const root of BANNED_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      // Session 4 Task 4 — the curated "Factors that can affect this test" notes
      // NAME the interfering medication on purpose (educational, non-prescriptive,
      // reviewed, cited). The T7 grep exists to stop the app RECOMMENDING a drug,
      // which this file never does — so its drug-NAME check is exempted here. The
      // dose + frequency checks below still apply (a dose could never be right).
      // NIGHT6 — normalise separators so the exemption also matches on Windows.
      const drugNameExempt = file.replace(/\\/g, "/").endsWith("content/parameters/medication-notes.ts");
      lines.forEach((line, i) => {
        DRUG_NAME_RE.lastIndex = 0;
        let m: RegExpExecArray | null;
        while (!drugNameExempt && (m = DRUG_NAME_RE.exec(line)) !== null)
          hits.push({ file, line: i + 1, detail: `medication name "${m[1]}" (T7)` });
        DRUG_DOSE_RE.lastIndex = 0;
        while ((m = DRUG_DOSE_RE.exec(line)) !== null) {
          if (DOSE_STOPWORDS.has(m[1].toLowerCase())) continue;
          hits.push({ file, line: i + 1, detail: `drug+dose "${m[0].trim()}" (T7)` });
        }
        DOSE_FREQ_RE.lastIndex = 0;
        while ((m = DOSE_FREQ_RE.exec(line)) !== null)
          hits.push({ file, line: i + 1, detail: `dosage form "${m[0].trim()}" (T7)` });
      });
    }
  }
  return hits;
}

// --- Day 8 (T8): symptom content is allowed ONLY as doctor-conversation prep.
// Flag "symptoms of <disease>" (self-diagnosis framing); the "symptoms people
// discuss with their doctor" framing has no "symptoms of" and passes.
const SYMPTOMS_OF_RE =
  /\bsymptoms of\s+(?:a\s+|an\s+|the\s+)?(diabetes|prediabetes|hypothyroid\w*|hyperthyroid\w*|thyroid disease|an[ae]mia|cancer|kidney disease|liver disease|heart disease|an? infection|deficiency disease)\b/gi;

function scanSymptomsFraming(): Hit[] {
  const hits: Hit[] = [];
  for (const root of BANNED_ROOTS) {
    for (const file of walk(join(REPO_ROOT, root))) {
      const lines = readFileSync(file, "utf8").split("\n");
      lines.forEach((line, i) => {
        SYMPTOMS_OF_RE.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = SYMPTOMS_OF_RE.exec(line)) !== null)
          hits.push({
            file,
            line: i + 1,
            detail: `self-diagnosis framing "symptoms of ${m[1]}" (T8) — use doctor-discussion framing`,
          });
      });
    }
  }
  return hits;
}

// --- Day 8 (T3): anti-hallucination adjacency. Every numeric THRESHOLD in the
// new value-band prose must carry a [Source] marker in the same paragraph. The
// legacy per-parameter range/factor FAQ answers are cited via the separate
// citation field (data readouts), so this is scoped to the Day-8 band prose.
const THRESHOLD_RE =
  /\b\d+(?:\.\d+)?\s?(?:%|mg\/dL|mg\/dl|mmol\/L|g\/dL|g\/dl|ng\/mL|pg\/mL|mIU\/L|µIU\/mL|IU\/L|U\/L|mL\/min)\b/;
const CITATION_MARKER_RE = /\[[^\]]+\]/;

function scanCitationAdjacency(): Hit[] {
  const hits: Hit[] = [];
  for (const p of PARAMETER_PAGES) {
    for (const set of p.valueBandSets ?? []) {
      for (const band of set.bands) {
        if (THRESHOLD_RE.test(band.whatItMeans) && !CITATION_MARKER_RE.test(band.whatItMeans))
          hits.push({
            file: `parameter:${p.slug}`,
            line: 0,
            detail: `band "${band.label}" states a threshold with no [Source] in the same prose`,
          });
      }
    }
  }
  return hits;
}

// --- Batch 2, Phase 3: REPETITION RULE. -------------------------------------
// The `inPlainWords` line (orientation — what it is in one everyday sentence)
// and the FIRST FAQ answer (mechanism — how it works, one level deeper) must
// carry DISTINCT information, not the same definition rephrased. Concretely:
// after normalisation their longest shared run of CONSECUTIVE words must be ≤ 3.
// The detection logic lives in lib/content/plain-language (shared with tests).
interface RepetitionHit {
  slug: string;
  inPlainWords: string;
  firstFaq: string;
  shared: string;
}

function scanRepetition(): RepetitionHit[] {
  const hits: RepetitionHit[] = [];
  for (const p of PARAMETER_PAGES) {
    const ipw = p.inPlainWords ?? "";
    // The first FAQ answer is the generator's `${whatItIs} ${whyTested}`.
    const faq = p.faqs?.[0]?.a ?? "";
    // Handle a parameter with no inPlainWords or no FAQ gracefully (no crash).
    if (!ipw.trim() || !faq.trim()) continue;
    const run = sharedConsecutiveWordRun(ipw, faq);
    if (run.length > 3) {
      hits.push({
        slug: p.slug,
        inPlainWords: ipw,
        firstFaq: faq,
        shared: run.join(" "),
      });
    }
  }
  return hits;
}

// --- Duplication fix: PAGE DUPLICATION RULE. --------------------------------
// The page renders four related prose fields — inPlainWords (orientation),
// answerLede (the answer-first opening), whatItIs ("What is X?" section) and
// whyTested ("Why is X tested?" section). Historically the lede was
// `whatItIs + whyTested`, so every page showed the same sentences twice. This
// rule holds all FOUR apart: no two may share more than 3 consecutive words
// (normalised), and answerLede must be non-empty. Uses the same
// sharedConsecutiveWordRun helper as the repetition rule (no drift).
interface PageDupHit {
  slug: string;
  detail: string;
}

const PAGE_DUP_FIELDS = ["inPlainWords", "answerLede", "whatItIs", "whyTested"] as const;

function scanPageDuplication(): PageDupHit[] {
  const hits: PageDupHit[] = [];
  for (const p of PARAMETER_PAGES) {
    const fields: Record<string, string> = {
      inPlainWords: p.inPlainWords ?? "",
      answerLede: p.answerLede ?? "",
      whatItIs: p.whatItIs ?? "",
      whyTested: p.whyTested ?? "",
    };
    if (!fields.answerLede.trim()) {
      hits.push({ slug: p.slug, detail: "answerLede is empty" });
      // Still run the pairwise checks on the non-empty fields below.
    }
    for (let i = 0; i < PAGE_DUP_FIELDS.length; i++) {
      for (let j = i + 1; j < PAGE_DUP_FIELDS.length; j++) {
        const a = PAGE_DUP_FIELDS[i];
        const b = PAGE_DUP_FIELDS[j];
        if (!fields[a].trim() || !fields[b].trim()) continue;
        const run = sharedConsecutiveWordRun(fields[a], fields[b]);
        if (run.length > 3) {
          hits.push({
            slug: p.slug,
            detail: `${a} ↔ ${b} shared: ${run.join(" ")}`,
          });
        }
      }
    }
  }
  return hits;
}

// --- Day 7 Plain-Language Standard (S1–S8), measurable enforcement. -----------
// stripHtml inserts a sentence boundary at block/table element edges so that
// data readouts (table cells, list items, headings) are NOT merged into run-on
// prose "sentences" (lesson #20: scope the prose rule to prose). This only
// SPLITS text into shorter fragments — a genuine long sentence inside a single
// <p> is still fully checked; a table's cells can no longer masquerade as one.
function stripHtml(html: string): string {
  return html
    .replace(/<\/(p|h[1-6]|li|td|th|tr|caption|div|thead|tbody|table|ul|ol|dt|dd)>/gi, ". ")
    .replace(/<br\s*\/?>/gi, ". ")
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
      p.openingNote ?? "",
      // The rendered answer-first lede is now answerLede (not whatItIs+whyTested).
      p.answerLede,
      p.whatItIs,
      p.whyTested,
      p.highMeans,
      p.lowMeans,
      p.directionExplanation,
      p.indiaContext ?? "",
      // Range-context note (e.g. HbA1c) is rendered prose — hold it to S1–S8.
      p.rangeContext?.note ?? "",
      // Content V2 — the new prose sections are held to the SAME S1–S8 standard.
      p.purpose ?? "",
      p.analogy ?? "",
      p.consequencesHigh ?? "",
      p.consequencesLow ?? "",
      p.comparedWith?.difference ?? "",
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

    // Day 8 (1.2b): value-band prose meets S1–S8; band questions stay safe.
    for (const set of p.valueBandSets ?? []) {
      for (const band of set.bands) {
        for (const s of longSentences(band.whatItMeans))
          push(id, `band "${band.label}" sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 60)}…"`);
        if (paragraphSentenceCount(band.whatItMeans) > MAX_PARAGRAPH_SENTENCES)
          push(id, `band "${band.label}" paragraph >${MAX_PARAGRAPH_SENTENCES} sentences`);
        for (const j of unglossedJargon(band.whatItMeans))
          push(id, `band "${band.label}" unglossed jargon "${j}"`);
        for (const q of band.discussWithDoctor)
          for (const v of questionViolations(q))
            push(id, `band "${band.label}" question ${v}: "${q.slice(0, 50)}"`);
      }
    }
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

  // ---- Report-mechanics + format guides (Day 8): S1/paragraph/jargon. ----
  for (const m of [...ALL_MECHANICS_PAGES, ...REPORT_FORMATS, REPORT_FORMATS_PILLAR]) {
    const id = `mechanics:${m.slug}`;
    const paragraphs = [
      m.answer,
      m.scienceNote ?? "",
      ...m.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
      ...m.faqs.map((f) => f.a),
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
    // A table is a data readout, not a prose paragraph: check its cells for long
    // sentences + jargon (stripHtml splits at cell edges), but not the
    // paragraph-sentence-count or avg rules that only make sense for prose.
    if (m.tableHtml) {
      const tableText = stripHtml(m.tableHtml);
      for (const s of longSentences(tableText))
        push(id, `table cell sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 70)}…"`);
      for (const j of unglossedJargon(tableText))
        push(id, `table unglossed jargon "${j}"`);
    }
    // Phase 3: mechanics/format doctor questions are held to the same safety
    // rules as parameter questions (no drug, dose or self-diagnosis phrasing).
    for (const g of m.questionGroups ?? [])
      for (const q of g.questions)
        for (const v of questionViolations(q)) push(id, `question ${v}: "${q.slice(0, 60)}"`);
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

// --- Content V2 (Phase 0.5): the "so what?" layer guardrails. ----------------
// Enforced BEFORE any content is written, so violations fail immediately rather
// than accumulate. Covers: purpose presence + distinctness + citation; the
// document-required + valid-URL contract on every new-content CitationRef;
// consequences as MECHANISM not PREDICTION (T7); foods-only in foodSources (T4,
// no dose/unit-on-supplement/brand); and a citation on every groupRanges entry.

// T7 — consequence prose is mechanism, never a prediction about the reader.
const PREDICTION_PHRASES = [
  "will develop",
  "will cause",
  "will get",
  "you will get",
  "will lead to",
  "leads to disease",
  "results in disease",
  "you will have",
  "you will suffer",
  "is going to",
  "guaranteed to",
  "inevitably",
];
// A disease named as an OUTCOME "results in / leads to <disease>" (T7).
const CONSEQUENCE_DISEASE_RE =
  /\b(?:results in|leads? to|causes?|will cause|ends? in)\s+(?:a\s+|an\s+|the\s+)?(diabetes|osteoporosis|cancer|kidney disease|liver disease|heart disease|a heart attack|a stroke|dementia|an[ae]mia|osteomalacia|rickets|goit(?:er|re))\b/gi;
// Alarm words used ABOUT the reader's likely result (Phase 3 negative test).
const CONSEQUENCE_ALARM = ["dangerous", "alarming"];

// T4 — a supplement dose ("60,000 IU", "1000 mg tablet") must never appear in a
// food section. A per-volume lab unit (mg/dL) is NOT a dose (negative lookahead
// for "/"). Also ban supplement brand-like "tablet/capsule/softgel/supplement".
const FOOD_DOSE_RE =
  /\b\d[\d,]*(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)\b(?![/a-zA-Z])/i;
const FOOD_SUPPLEMENT_RE = /\b(tablet|capsule|softgel|supplement|gummy|gummies|multivitamin)s?\b/i;

const ABS_HTTPS_URL_RE = /^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/;

interface ContentV2Hit {
  slug: string;
  detail: string;
}

/** Every CitationRef reachable from the new content fields, with a label. */
function contentV2Citations(
  p: (typeof PARAMETER_PAGES)[number],
): Array<{ label: string; ref: { body?: string; document?: string; year?: string; url?: string } }> {
  const out: Array<{ label: string; ref: { body?: string; document?: string; year?: string; url?: string } }> = [];
  if (p.foodSources?.indian) out.push({ label: "foodSources.indian", ref: p.foodSources.indian.source });
  if (p.foodSources?.international)
    out.push({ label: "foodSources.international", ref: p.foodSources.international.source });
  for (const g of p.groupRanges ?? [])
    out.push({ label: `groupRanges["${g.group}"]`, ref: g.source });
  if (p.comparedWith) out.push({ label: "comparedWith", ref: p.comparedWith.source });
  return out;
}

const CONTENTV2_SLUGS = new Set(PARAMETER_PAGES.map((p) => p.slug));

function scanContentV2(): ContentV2Hit[] {
  const hits: ContentV2Hit[] = [];
  const push = (slug: string, detail: string) => hits.push({ slug, detail });

  for (const p of PARAMETER_PAGES) {
    const slug = p.slug;

    // (1) Every parameter has a non-empty purpose.
    if (!p.purpose || !p.purpose.trim()) {
      push(slug, "purpose is empty");
    } else {
      // (2a) purpose carries ≥1 inline [Body, year]-style citation marker.
      if (!/\[[^\]]+\]/.test(p.purpose))
        push(slug, "purpose has no inline [citation] marker");
      // (2b) purpose is DISTINCT from the four related prose fields (≤3 shared run).
      for (const [field, text] of [
        ["inPlainWords", p.inPlainWords],
        ["answerLede", p.answerLede],
        ["whatItIs", p.whatItIs],
        ["whyTested", p.whyTested],
      ] as const) {
        if (!text || !text.trim()) continue;
        const run = sharedConsecutiveWordRun(p.purpose, text);
        if (run.length > 3)
          push(slug, `purpose ↔ ${field} shared >3 words: "${run.join(" ")}"`);
      }
    }

    // (3)+(4) Every new-content CitationRef needs a document; any url is https-absolute.
    for (const { label, ref } of contentV2Citations(p)) {
      if (!ref || !ref.body || !ref.body.trim()) push(slug, `${label}: citation has no body`);
      if (!ref || !ref.document || !ref.document.trim())
        push(slug, `${label}: citation has no document title`);
      if (ref?.url && !ABS_HTTPS_URL_RE.test(ref.url))
        push(slug, `${label}: url "${ref.url}" is not a well-formed absolute https URL`);
    }

    // (5) Consequences are MECHANISM, never PREDICTION (T7).
    for (const [dir, text] of [
      ["consequencesHigh", p.consequencesHigh],
      ["consequencesLow", p.consequencesLow],
    ] as const) {
      if (!text || !text.trim()) continue;
      const lower = text.toLowerCase();
      for (const phrase of PREDICTION_PHRASES)
        if (lower.includes(phrase))
          push(slug, `${dir}: prediction phrasing "${phrase}" (T7 — mechanism only)`);
      CONSEQUENCE_DISEASE_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = CONSEQUENCE_DISEASE_RE.exec(text)) !== null)
        push(slug, `${dir}: names "${m[1]}" as an outcome for the reader (T7)`);
      for (const word of CONSEQUENCE_ALARM)
        if (new RegExp(`\\b${word}\\b`, "i").test(text))
          push(slug, `${dir}: alarm word "${word}" about the reader's result`);
      // Consequences must be citable — a mechanism claim carries a marker.
      if (!/\[[^\]]+\]/.test(text))
        push(slug, `${dir}: no inline [citation] marker (consequences must be citable)`);
    }

    // (6) foodSources — foods only: no dose, no supplement unit, no brand (T4).
    for (const [region, entry] of [
      ["indian", p.foodSources?.indian],
      ["international", p.foodSources?.international],
    ] as const) {
      if (!entry) continue;
      if (!entry.foods || !entry.foods.trim()) push(slug, `foodSources.${region}: empty foods`);
      if (FOOD_DOSE_RE.test(entry.foods))
        push(slug, `foodSources.${region}: contains a dose/supplement unit (T4)`);
      if (FOOD_SUPPLEMENT_RE.test(entry.foods))
        push(slug, `foodSources.${region}: names a supplement product (T4 — foods only)`);
    }

    // (7) Every groupRanges entry has a citation with a body.
    for (const g of p.groupRanges ?? []) {
      if (!g.group?.trim() || !g.range?.trim())
        push(slug, `groupRanges entry has an empty group/range`);
      if (!g.source?.body?.trim())
        push(slug, `groupRanges["${g.group}"] has no citation body`);
    }

    // (8) comparedWith.slug resolves to a real parameter page (no dead cross-link).
    if (p.comparedWith) {
      if (!CONTENTV2_SLUGS.has(p.comparedWith.slug))
        push(slug, `comparedWith.slug "${p.comparedWith.slug}" does not resolve to a parameter`);
      if (!p.comparedWith.difference?.trim())
        push(slug, "comparedWith.difference is empty");
    }
  }
  return hits;
}

// --- Tumour markers (FIXES2 Part B): the category standard C1–C6. ------------
// Enforced BEFORE any page is written, so the three existing staging pages (PSA,
// Beta-hCG, Thyroglobulin), which predate this standard, fail until rewritten.
//   C1 — cannotTellYou non-empty, cited, and FIRST (rendered before purpose).
//   C2 — benignCauses non-empty and precedes seriousCauses; every cause cited
//        with a document title.
//   C4 — the exact category banner string is present (the constant).
//   No numeric band without a named source; where none, the honest fallback.
function scanTumourMarkers(): ContentV2Hit[] {
  const hits: ContentV2Hit[] = [];
  const push = (slug: string, detail: string) => hits.push({ slug, detail });

  for (const p of PARAMETER_PAGES) {
    if (!p.isTumourMarker) continue;
    const slug = `tumour:${p.slug}`;

    // C1 — cannotTellYou is the lead: non-empty and cited.
    if (!p.cannotTellYou || !p.cannotTellYou.trim()) {
      push(slug, "cannotTellYou (C1) is empty — must lead the page");
    } else if (!/\[[^\]]+\]/.test(p.cannotTellYou)) {
      push(slug, "cannotTellYou (C1) has no inline [citation] marker");
    }

    // C2 — benignCauses non-empty and precede seriousCauses; each cited.
    const benign = p.benignCauses ?? [];
    const serious = p.seriousCauses ?? [];
    if (benign.length === 0) push(slug, "benignCauses (C2) is empty — benign causes come FIRST");
    if (serious.length === 0) push(slug, "seriousCauses (C2) is empty");
    for (const [label, list] of [["benignCauses", benign], ["seriousCauses", serious]] as const) {
      for (const c of list) {
        if (!c.cause || !c.cause.trim()) push(slug, `${label}: an empty cause`);
        if (!c.source?.body?.trim()) push(slug, `${label} "${(c.cause || "").slice(0, 30)}": no citation body`);
        if (!c.source?.document?.trim())
          push(slug, `${label} "${(c.cause || "").slice(0, 30)}": no citation document title`);
        if (c.source?.url && !/^https:\/\/\S+$/.test(c.source.url))
          push(slug, `${label} "${(c.cause || "").slice(0, 30)}": url is not an absolute https URL`);
      }
    }

    // C3 — a trend note is present (single readings are incomplete).
    if (!p.trendNote || !p.trendNote.trim()) push(slug, "trendNote (C3) is empty");

    // No numeric band unless a named source publishes one. A tumour marker must
    // NOT carry an invented value band; where none exists the honest fallback
    // string is present on the page (rendered by the no-range state).
    if (p.valueBandSets && p.valueBandSets.length > 0) {
      for (const set of p.valueBandSets)
        for (const b of set.bands)
          if (!b.source?.body?.trim())
            push(slug, `value band "${b.label}" has no named source (no invented bands)`);
    } else if (!p.normalRange?.global?.trim() && !p.normalRange?.note?.trim()) {
      push(slug, "no band and no honest no-range note present");
    }
  }
  return hits;
}

// --- Pregnancy Content V2 (Phase 6): parity with the parameter guardrails, ---
// under the STRICTER pregnancy safety framing. Every pregnancy test carries a
// purpose (distinct + cited); consequences are MECHANISM-only + cited; food
// sections are foods-only (no dose/supplement/brand — T4); every new CitationRef
// (food source) carries a document title and, where present, an https URL; and
// the stricter pregnancy rules are asserted alongside (obstetrician line kept
// prominent by the page template + tests, reassurance phrasing banned, no
// trimester range without a citation).

// Reassurance phrasing that could delay antenatal care stays BANNED (not relaxed).
const PREGNANCY_REASSURANCE = [
  "probably fine",
  "nothing to worry about",
  "don't worry",
  "dont worry",
  "no need to worry",
  "no cause for concern",
  "you'll be fine",
  "youll be fine",
];

function scanPregnancyContentV2(): ContentV2Hit[] {
  const hits: ContentV2Hit[] = [];
  const push = (slug: string, detail: string) => hits.push({ slug, detail });

  for (const test of PREGNANCY_TESTS) {
    const slug = `pregnancy:${test.slug}`;

    // (1) Every pregnancy test has a non-empty purpose.
    if (!test.purpose || !test.purpose.trim()) {
      push(slug, "purpose is empty");
    } else {
      // (2a) purpose carries ≥1 inline [Body, year]-style citation marker.
      if (!/\[[^\]]+\]/.test(test.purpose))
        push(slug, "purpose has no inline [citation] marker");
      // (2b) purpose is DISTINCT from whatItIs and whyInPregnancy (≤3 shared run).
      for (const [field, text] of [
        ["whatItIs", test.whatItIs],
        ["whyInPregnancy", test.whyInPregnancy],
      ] as const) {
        if (!text || !text.trim()) continue;
        const run = sharedConsecutiveWordRun(test.purpose, text);
        if (run.length > 3)
          push(slug, `purpose ↔ ${field} shared >3 words: "${run.join(" ")}"`);
      }
    }

    // (3)+(4) Every new-content CitationRef (food sources) needs a document; any
    // url is https-absolute (lesson #39 — never invent a URL).
    const foodRefs: Array<{ label: string; ref: CitationRefLike }> = [];
    if (test.foodSources?.indian)
      foodRefs.push({ label: "foodSources.indian", ref: test.foodSources.indian.source });
    if (test.foodSources?.international)
      foodRefs.push({ label: "foodSources.international", ref: test.foodSources.international.source });
    for (const { label, ref } of foodRefs) {
      if (!ref || !ref.body || !ref.body.trim()) push(slug, `${label}: citation has no body`);
      if (!ref || !ref.document || !ref.document.trim())
        push(slug, `${label}: citation has no document title`);
      if (ref?.url && !ABS_HTTPS_URL_RE.test(ref.url))
        push(slug, `${label}: url "${ref.url}" is not a well-formed absolute https URL`);
    }

    // (5) Consequences are MECHANISM, never PREDICTION (T7), and cited.
    for (const [dir, text] of [
      ["consequencesHigh", test.consequencesHigh],
      ["consequencesLow", test.consequencesLow],
    ] as const) {
      if (!text || !text.trim()) continue;
      const lower = text.toLowerCase();
      for (const phrase of PREDICTION_PHRASES)
        if (lower.includes(phrase))
          push(slug, `${dir}: prediction phrasing "${phrase}" (T7 — mechanism only)`);
      CONSEQUENCE_DISEASE_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = CONSEQUENCE_DISEASE_RE.exec(text)) !== null)
        push(slug, `${dir}: names "${m[1]}" as an outcome for the reader (T7)`);
      for (const word of CONSEQUENCE_ALARM)
        if (new RegExp(`\\b${word}\\b`, "i").test(text))
          push(slug, `${dir}: alarm word "${word}" about the reader's result`);
      if (!/\[[^\]]+\]/.test(text))
        push(slug, `${dir}: no inline [citation] marker (consequences must be citable)`);
    }

    // (6) foodSources — foods only: no dose, no supplement unit, no brand (T4).
    //     Folic-acid dosing is a treatment protocol and stays banned here.
    for (const [region, entry] of [
      ["indian", test.foodSources?.indian],
      ["international", test.foodSources?.international],
    ] as const) {
      if (!entry) continue;
      if (!entry.foods || !entry.foods.trim()) push(slug, `foodSources.${region}: empty foods`);
      if (FOOD_DOSE_RE.test(entry.foods))
        push(slug, `foodSources.${region}: contains a dose/supplement unit (T4)`);
      if (FOOD_SUPPLEMENT_RE.test(entry.foods))
        push(slug, `foodSources.${region}: names a supplement product (T4 — foods only)`);
    }

    // (7) STRICTER pregnancy rules — not relaxed by Content V2.
    //   (7a) Reassurance phrasing that could delay care stays banned across ALL
    //        pregnancy prose, including the new Content-V2 fields.
    const allPregnancyProse = [
      test.purpose,
      test.analogy ?? "",
      test.consequencesHigh ?? "",
      test.consequencesLow ?? "",
      test.foodSources?.indian?.foods ?? "",
      test.foodSources?.international?.foods ?? "",
      test.whatItIs,
      test.whyInPregnancy,
      test.noRangeNote,
      test.discussWithObstetrician,
      ...test.faqs.map((f) => f.a),
    ]
      .join(" ")
      .toLowerCase();
    for (const phrase of PREGNANCY_REASSURANCE)
      if (allPregnancyProse.includes(phrase))
        push(slug, `reassurance phrasing "${phrase}" (banned in pregnancy — could delay care)`);
    //   (7b) The obstetrician-first line must be present + non-empty.
    if (!test.discussWithObstetrician || !test.discussWithObstetrician.trim())
      push(slug, "discussWithObstetrician (obstetrician-first line) is empty");
    //   (7c) Every published trimester range carries a named source (no invented
    //        range). A range without a source body is a fabricated range.
    for (const r of test.trimesterRanges) {
      if (!r.range?.trim()) push(slug, `trimester ${r.trimester} range is empty`);
      if (!r.source?.body?.trim())
        push(slug, `trimester ${r.trimester} range has no citation source (T7)`);
    }
    //   (7d) A test with no published trimester range must say so honestly.
    if (test.trimesterRanges.length === 0 && (!test.noRangeNote || !test.noRangeNote.trim()))
      push(slug, "no trimester range AND no honest no-range note");
  }
  return hits;
}

interface CitationRefLike {
  body?: string;
  document?: string;
  year?: string;
  url?: string;
}

// --- Synthesis layer (Phase 0.4): the T2 line + glossary integrity. ----------
// The report-level summary (Part A/B/C) and the glossary are held to the safety
// standard BEFORE any of it is written, so a diagnostic phrasing fails the gate
// rather than reaching a user. Covers:
//   - no summary/synthesis field NAMES a condition as an inference from values
//     (diagnosticInferenceViolations — "suggests/indicates/consistent with/
//     points to/signs of" within a few words of a condition noun);
//   - every cross-parameter (Part B) statement carries a citation;
//   - no synthesis text predicts what will happen to the reader (T3);
//   - every glossary entry has a plain definition + a unique anchor, makes no
//     diagnosis/prediction, and carries a citation where it states a numeric fact.
interface SynthHit {
  where: string;
  detail: string;
}

/** Params that fire exactly ONE rule (so the Part B cap never masks a rule). */
function probeParamsForRule(rule: (typeof COMBINATION_RULES)[number]): SynthParam[] {
  return rule.params.map((rp) => {
    const flag =
      rp.pattern === "low" ? "low" : rp.pattern === "normal" ? "normal" : "high";
    return { canonical: rp.canonical, value: 1, unit: "u", flag, refLow: 0, refHigh: 2 };
  });
}

/**
 * FOODS — the nutrient-hub content contract (F1–F8): every composition figure
 * cited to ICMR-NIN/USDA, ≥6 FAQ, no health claim / hedge / diagnosis, every image
 * licensed + attributed, prose figures cited. The rules live in validateHub so the
 * pages and this guard can never drift.
 */
function scanFoods(): ContentV2Hit[] {
  const hits: ContentV2Hit[] = [];
  for (const hub of publishedFoodHubs()) {
    for (const detail of validateHub(hub)) hits.push({ slug: `foods:${hub.slug}`, detail });
  }
  // BIGBATCH Part B — individual food pages (G1–G5).
  for (const page of publishedFoodPages()) {
    for (const detail of validateFoodPage(page)) hits.push({ slug: `foods:${page.slug}`, detail });
  }
  return hits;
}

function scanSynthesis(): SynthHit[] {
  const hits: SynthHit[] = [];

  // Part B statements — every combination rule must render a safe, cited clause.
  // Probe each rule in isolation so the display cap (MAX_PART_B_STATEMENTS) can
  // never mask a rule that fails to render.
  for (const rule of COMBINATION_RULES) {
    // NIGHT23 Task 27 — reviewer-gated rules are deliberately not surfaced in Part B
    // (buildSynthesisPartB skips them), so the fire-probe does not apply. Their
    // strings are still T2-checked below.
    const gated = rule.reviewPending === true;
    if (!rule.source?.body?.trim())
      hits.push({ where: `combination:${rule.id}`, detail: "no citation body" });
    if (!rule.groupLabel?.trim())
      hits.push({ where: `combination:${rule.id}`, detail: "no groupLabel" });
    if (!rule.readTogether?.trim())
      hits.push({ where: `combination:${rule.id}`, detail: "no readTogether clause" });
    if (gated) {
      // T2-check the rule's own strings directly (it never renders in Part B).
      for (const s of [rule.readTogether, rule.cannotConclude ?? "", rule.question([])]) {
        for (const v of diagnosticInferenceViolations(s))
          hits.push({ where: `combination:${rule.id}`, detail: `names a condition as an inference (T2): "${v}"` });
        for (const v of predictionViolations(s))
          hits.push({ where: `combination:${rule.id}`, detail: `prediction phrasing (T3): "${v}"` });
      }
      continue;
    }
    const partB = buildSynthesisPartB(probeParamsForRule(rule));
    const b = partB.find((x) => x.ruleId === rule.id);
    if (!b) {
      hits.push({ where: `combination:${rule.id}`, detail: "rule did not fire in the Part B probe" });
      continue;
    }
    for (const v of diagnosticInferenceViolations(b.text))
      hits.push({ where: `partB:${b.ruleId}`, detail: `names a condition as an inference (T2): "${v}"` });
    for (const v of predictionViolations(b.text))
      hits.push({ where: `partB:${b.ruleId}`, detail: `prediction phrasing (T3): "${v}"` });
    if (!hasCitationMarker(b.text))
      hits.push({ where: `partB:${b.ruleId}`, detail: "cross-parameter statement has no [citation] (T7)" });
  }

  // Glossary entries.
  const seenAnchors = new Set<string>();
  for (const e of GLOSSARY) {
    const id = `glossary:${e.anchor}`;
    if (!e.anchor?.trim()) hits.push({ where: id, detail: "empty anchor" });
    if (seenAnchors.has(e.anchor))
      hits.push({ where: id, detail: `duplicate anchor "${e.anchor}"` });
    seenAnchors.add(e.anchor);
    if (!e.term?.trim()) hits.push({ where: id, detail: "empty term" });
    if (!e.question?.trim()) hits.push({ where: id, detail: "empty question (H2)" });
    if (!e.definition?.trim()) {
      hits.push({ where: id, detail: "empty definition" });
      continue;
    }
    // S1–S8 on the definition prose.
    for (const s of longSentences(e.definition))
      hits.push({ where: id, detail: `definition sentence >${MAX_SENTENCE_WORDS} words: "${s.slice(0, 60)}…"` });
    if (paragraphSentenceCount(e.definition) > MAX_PARAGRAPH_SENTENCES)
      hits.push({ where: id, detail: `definition paragraph >${MAX_PARAGRAPH_SENTENCES} sentences` });
    for (const j of unglossedJargon(e.definition))
      hits.push({ where: id, detail: `definition unglossed jargon "${j}"` });
    // No diagnosis/prediction framing.
    for (const v of diagnosticInferenceViolations(e.definition))
      hits.push({ where: id, detail: `names a condition as an inference (T2): "${v}"` });
    for (const v of predictionViolations(e.definition))
      hits.push({ where: id, detail: `prediction phrasing (T3): "${v}"` });
    // A numeric factual claim requires a citation.
    if (/\d/.test(e.definition) && !e.source?.body?.trim())
      hits.push({ where: id, detail: "numeric factual claim with no citation source" });
  }
  return hits;
}

function main() {
  const rel = (f: string) => f.replace(REPO_ROOT + "/", "");
  const banned = scanBanned();
  const hex = scanHex();
  const plain = scanPlainLanguage();
  const drugs = scanDrugsAndDosages();
  const symptoms = scanSymptomsFraming();
  const adjacency = scanCitationAdjacency();
  const repetition = scanRepetition();
  const pageDup = scanPageDuplication();
  const contentV2 = scanContentV2();
  const tumour = scanTumourMarkers();
  const pregnancyV2 = scanPregnancyContentV2();
  const foods = scanFoods();
  const synthesis = scanSynthesis();

  console.log("CONTENT GUARDRAILS");
  console.log("==================");
  console.log(`banned-term hits: ${banned.length}`);
  console.log(`off-palette hex hits: ${hex.length}`);
  console.log(`plain-language (S1–S8) hits: ${plain.length}`);
  console.log(`drug/dosage (T7) hits: ${drugs.length}`);
  console.log(`symptoms-of framing (T8) hits: ${symptoms.length}`);
  console.log(`citation-adjacency (T3) hits: ${adjacency.length}`);
  console.log(`repetition (inPlainWords vs first FAQ) hits: ${repetition.length}`);
  console.log(`page-duplication (lede vs sections) hits: ${pageDup.length}`);
  console.log(`content-v2 (purpose/consequences/food/citations) hits: ${contentV2.length}`);
  console.log(`tumour-marker (C1 lead / benign-first / cited / no invented band) hits: ${tumour.length}`);
  console.log(`pregnancy content-v2 (purpose/consequences/food, stricter safety) hits: ${pregnancyV2.length}`);
  console.log(`foods hub (F1 cited figures / F2 no claim / ≥6 FAQ / F6 images) hits: ${foods.length}`);
  console.log(`synthesis (T2 line / glossary integrity) hits: ${synthesis.length}`);

  const all = [...banned, ...hex, ...plain, ...drugs, ...symptoms, ...adjacency];
  if (
    all.length ||
    repetition.length ||
    pageDup.length ||
    contentV2.length ||
    tumour.length ||
    pregnancyV2.length ||
    foods.length ||
    synthesis.length
  ) {
    console.log("------------------");
    for (const h of all) console.log(`  ${rel(h.file)}:${h.line} — ${h.detail}`);
    for (const r of repetition) {
      console.log(`[REPETITION] ${r.slug}`);
      console.log(`    inPlainWords: ${r.inPlainWords}`);
      console.log(`    first FAQ:   ${r.firstFaq}`);
      console.log(`    shared:      ${r.shared}`);
    }
    for (const d of pageDup) console.log(`[PAGE-DUP] ${d.slug} ${d.detail}`);
    for (const c of contentV2) console.log(`[CONTENT-V2] ${c.slug} — ${c.detail}`);
    for (const c of tumour) console.log(`[TUMOUR] ${c.slug} — ${c.detail}`);
    for (const c of pregnancyV2) console.log(`[PREGNANCY-V2] ${c.slug} — ${c.detail}`);
    for (const c of foods) console.log(`[FOODS] ${c.slug} — ${c.detail}`);
    for (const s of synthesis) console.log(`[SYNTHESIS] ${s.where} — ${s.detail}`);
    console.log("==================");
    console.log("RESULT: FAIL ❌");
    process.exitCode = 1;
  } else {
    console.log("==================");
    console.log("RESULT: PASS ✅");
  }
}

main();
