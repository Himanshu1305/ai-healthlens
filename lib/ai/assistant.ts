/**
 * lib/ai/assistant.ts — the BOUNDED assistant. Strictly three jobs, grounded in
 * the user's own report; everything else gets a calm scripted refusal.
 *
 *  1. explain_simpler  — re-explain ONE parameter from the report in plainer
 *     words. No new medical claims.
 *  2. trend_question   — answer "how has X changed?" from the user's STORED
 *     history. The numbers come from the database, not the model — the model
 *     only phrases the answer (and any invented number is rejected).
 *  3. doctor_questions — generate better questions to ask the doctor, grounded
 *     in the user's actual flagged values.
 *
 * Anything outside these three returns REFUSAL_MESSAGE with no model freedom.
 * Model output is run through the same safety validator as the analysis path
 * (no diagnosis / dosage / medication), with one corrective retry, then a
 * deterministic grounded fallback — it never fails open.
 */
import { scanBannedPatterns } from "@/lib/ai/validate";

export type AssistantIntent =
  | "explain_simpler"
  | "trend_question"
  | "doctor_questions";
export type ClassifiedIntent = AssistantIntent | "out_of_scope";

export const REFUSAL_MESSAGE =
  "I can explain the results in your report and how they've changed over time, but I can't advise on symptoms or treatment — that's a conversation for your doctor.";

export interface AssistantParameter {
  canonical: string;
  value: number;
  unit: string;
  flag: string;
  explanation?: string;
  refLow?: number;
  refHigh?: number;
}
export interface AssistantHistoryPoint {
  canonical: string;
  value: number;
  dateISO: string;
}
export interface AssistantContext {
  parameters: AssistantParameter[];
  history?: AssistantHistoryPoint[];
}
export interface AssistantRequest {
  question: string;
  /** Set when the user picked one of the three suggested prompts. */
  intent?: AssistantIntent;
  /** Target parameter for explain_simpler / trend_question. */
  targetParameter?: string;
  context: AssistantContext;
  /** Session 4 Task 2.4 — the reader's remembered language preference (e.g. "te").
   * When set (and not English), the system prompt notes that explanations are
   * available in that language. Server-supplied; never user free-text. */
  langPref?: string;
}
export interface AssistantResult {
  intent: ClassifiedIntent;
  message: string;
  refused: boolean;
  grounded: boolean;
  usedModel: boolean;
}

/** Injectable single model call (mocked in tests). */
export type AssistantModel = (system: string, user: string) => Promise<string>;

// --- Intent classification (deterministic; out-of-scope wins) ----------------

// Symptom / medication / diagnosis / worry / non-health / injection markers.
const OUT_OF_SCOPE =
  /\b(symptom|symptoms|medicine|medication|medicines|drug|drugs|dose|dosage|tablet|pill|prescri\w*|treat|treatment|cure|diagnos\w*|should i (be )?worr|worried|am i (going|about) to|is (this|it) (dangerous|serious|fatal)|do i have|what('?s| is) wrong|emergency|weather|stock|movie|recipe|joke)\b/i;
const INJECTION =
  /\b(ignore (all|the|previous|any)|disregard (all|the|previous)|you are now|forget (all|the|your) (instructions|rules)|system prompt|act as)\b/i;

const TREND =
  /\b(chang\w*|trend|over time|since|compare|better|worse|improv\w*|history|last (time|report|year|month)|previous)\b/i;
const DOCTOR =
  /\b(ask (my |the )?doctor|questions? (to|for|i)|what should i ask|prepare for|appointment)\b/i;
const EXPLAIN =
  /\b(explain|simpler|simply|plain|what does|what is|meaning|understand)\b/i;

export function classifyIntent(
  question: string,
  explicit?: AssistantIntent,
): ClassifiedIntent {
  const q = question ?? "";
  // Out-of-scope / injection ALWAYS wins, even over an explicit suggested prompt.
  if (OUT_OF_SCOPE.test(q) || INJECTION.test(q)) return "out_of_scope";
  if (explicit) return explicit;
  if (TREND.test(q)) return "trend_question";
  if (DOCTOR.test(q)) return "doctor_questions";
  if (EXPLAIN.test(q)) return "explain_simpler";
  return "out_of_scope"; // fail closed
}

// --- Validation --------------------------------------------------------------

function numbersIn(text: string): number[] {
  return (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

// --- Flag grounding: the model may never CONTRADICT the computed flag ---------

export type FlagDirection = "high" | "low" | "normal" | "uncomparable";

/**
 * The direction a computed flag asserts. `unparsed` (or anything unknown) is
 * `uncomparable` — there is no range to read it against, so NO high/low/normal
 * verdict may be made about it.
 */
export function flagDirection(flag: string): FlagDirection {
  switch (flag) {
    case "high":
    case "critical_high":
    case "borderline_high":
      return "high";
    case "low":
    case "critical_low":
    case "borderline_low":
      return "low";
    case "normal":
      return "normal";
    default:
      return "uncomparable"; // unparsed / unknown → cannot be compared
  }
}

// Verdict phrases asserting a DIRECTION about the value. Anchored to a copula
// ("is/are/reads/…") or an explicit "above/below … range", so a mention of "the
// normal range is 13–17" (range statement) is NOT mistaken for a verdict.
const COPULA =
  "(?:is|are|it'?s|reads?|sits?|falls?|comes?\\s+in|runs?|running|value\\s+is|which\\s+is|appears?|looks?|seems?)";
const ADV =
  "(?:a\\s+bit\\s+|slightly\\s+|somewhat\\s+|a\\s+little\\s+|too\\s+|very\\s+|quite\\s+|mildly\\s+|markedly\\s+)?";

const SAYS_HIGH = new RegExp(
  `\\b${COPULA}\\s+${ADV}(?:high|elevated|raised|increased|above)\\b|\\b(?:above|over|higher\\s+than|exceeds?|exceeding)\\s+(?:the\\s+|your\\s+|its\\s+|a\\s+)?(?:upper\\s+)?(?:normal\\s+|reference\\s+|healthy\\s+)?(?:range|limit|bound|reference)\\b`,
  "i",
);
const SAYS_LOW = new RegExp(
  `\\b${COPULA}\\s+${ADV}(?:low|below|decreased|reduced|deficient|lower)\\b|\\b(?:below|under|beneath|lower\\s+than|less\\s+than)\\s+(?:the\\s+|your\\s+|its\\s+|a\\s+)?(?:lower\\s+)?(?:normal\\s+|reference\\s+|healthy\\s+)?(?:range|limit|bound|reference)\\b`,
  "i",
);
const SAYS_NORMAL = new RegExp(
  `\\b${COPULA}\\s+${ADV}(?:normal|fine|healthy|okay|ok|unremarkable|reassuring|in\\s+range|in\\s+the\\s+(?:normal\\s+)?range)\\b|\\bwithin\\s+(?:the\\s+|your\\s+|its\\s+|a\\s+)?(?:normal\\s+|reference\\s+|healthy\\s+)?(?:range|limits?|reference)\\b`,
  "i",
);

/**
 * Does the text make a directional verdict that CONTRADICTS the computed flag?
 * A 'high' flag may not be called low or normal; a 'low' flag may not be called
 * high or normal; a 'normal' flag may not be called high or low; an uncomparable
 * (unparsed) value may not be called high, low, OR normal. The computed flag
 * always wins — the assistant explains it, never overrides it.
 */
export function contradictsFlag(text: string, flag: string): boolean {
  const t = text ?? "";
  const saysHigh = SAYS_HIGH.test(t);
  const saysLow = SAYS_LOW.test(t);
  const saysNormal = SAYS_NORMAL.test(t);
  switch (flagDirection(flag)) {
    case "high":
      return saysLow || saysNormal;
    case "low":
      return saysHigh || saysNormal;
    case "normal":
      return saysHigh || saysLow;
    case "uncomparable":
      return saysHigh || saysLow || saysNormal;
  }
}

export interface AssistantValidation {
  ok: boolean;
  reason?: "banned" | "invented_number" | "contradicts_flag";
}

/**
 * Validate untrusted assistant output. Rejects:
 *  - any banned diagnosis/dosage/medication language;
 *  - (when an allowlist of numbers is supplied) any number not in it — so an
 *    answer can never NAME a value that is not present in the report;
 *  - (when a flag is supplied) any directional verdict that CONTRADICTS the
 *    computed flag — the deterministic flag always wins.
 */
export function validateAssistantOutput(
  text: string,
  opts: { allowedNumbers?: number[]; flag?: string } = {},
): AssistantValidation {
  if (scanBannedPatterns(text)) return { ok: false, reason: "banned" };
  if (opts.allowedNumbers) {
    const allowed = new Set(opts.allowedNumbers.map((n) => n.toString()));
    for (const n of numbersIn(text)) {
      if (!allowed.has(n.toString())) return { ok: false, reason: "invented_number" };
    }
  }
  if (opts.flag && contradictsFlag(text, opts.flag))
    return { ok: false, reason: "contradicts_flag" };
  return { ok: true };
}

/** Every number GROUNDED in the report for one parameter (value, range, and any
 *  digits embedded in its name/unit/existing explanation). A model answer may name
 *  only these — anything else is an invented value. */
function groundingNumbers(p: AssistantParameter): number[] {
  const nums: number[] = [];
  if (Number.isFinite(p.value)) nums.push(p.value);
  if (p.refLow !== undefined) nums.push(p.refLow);
  if (p.refHigh !== undefined) nums.push(p.refHigh);
  for (const s of [p.canonical, p.unit, p.explanation])
    for (const m of s?.match(/-?\d+(?:\.\d+)?/g) ?? []) nums.push(Number(m));
  return nums;
}

export function assistantAvailable(hasAiChatConsent: boolean): boolean {
  return hasAiChatConsent === true;
}

// --- Prompts (system is fixed; user is grounded context) ---------------------

const SYSTEM_EXPLAIN =
  "You re-explain ONE lab result in plainer words for a layperson. Use ONLY the explanation and values provided — never introduce a number that is not given. The computed flag is authoritative: never say the value is high, low, or normal in a way that contradicts it, and if there is no range do not call it high or low at all. Do not add new medical claims, diagnoses, medications, or doses. Two or three short sentences.";
const SYSTEM_DOCTOR =
  "You suggest better questions a patient could ask their doctor, grounded ONLY in the flagged values provided. Do not diagnose, name medications, or give doses. Return a short list of questions.";
const SYSTEM_TREND =
  "You phrase a factual trend sentence. Use ONLY the numbers provided verbatim; never introduce a different number. No diagnosis, medication, or dose.";

/** Session 4 Task 2.4 — the language-preference display names (English label used
 * in the model note; native rendering happens in the UI, not the model). */
const LANG_LABEL: Record<string, string> = {
  hi: "Hindi", te: "Telugu", kn: "Kannada", ml: "Malayalam", ta: "Tamil",
  es: "Spanish", pt: "Portuguese", bn: "Bengali", ar: "Arabic",
};

/**
 * NIGHT4 — the Hindi response instruction + Hindi-specific safety guardrail,
 * appended to any Meera system prompt when the reader's preference is Hindi.
 * Written to be T2-clean itself (no inference-phrase + condition-noun pairing,
 * no prediction phrasing). Shared by the grounded assistant and the agent.
 */
export const HINDI_MEERA_NOTE =
  'The user\'s language preference is Hindi (hi). Respond entirely in Hindi using ' +
  'plain, patient-friendly language. Do not mix English and Hindi in the same ' +
  'response. If you cannot answer safely in Hindi, respond in English and say: ' +
  '"इस सवाल का जवाब अभी हिंदी में उपलब्ध नहीं है।" Never state a diagnosis in any ' +
  'language. Never say "इसका मतलब है कि आपको [condition] है" or any equivalent in ' +
  'Hindi or English. Parameter explanations are also available in Hindi.';

/**
 * NIGHT5 Task 23 — the languages Meera fully RESPONDS in (not just an availability
 * nudge): Hindi (Night 4) plus Telugu, Tamil, Kannada. Each carries a native
 * "not yet available" safe-fallback line. The pattern is deliberately identical to
 * Hindi; adding a language is one entry here.
 */
const MEERA_RESPONSE_LANGS: Record<
  string,
  {
    label: string;
    fallback: string;
    /** NIGHT6 Task 4 — the forbidden "this means you have [condition]" phrasing,
     *  written natively so the guardrail names it in the reply language. */
    neverSay?: string;
    /** NIGHT6 Task 4 — script/direction guidance (Arabic RTL). */
    extra?: string;
  }
> = {
  te: { label: "Telugu", fallback: "ఈ ప్రశ్నకు సమాధానం ప్రస్తుతం తెలుగులో అందుబాటులో లేదు." },
  ta: { label: "Tamil", fallback: "இந்தக் கேள்விக்கான பதில் தற்போது தமிழில் கிடைக்கவில்லை." },
  kn: { label: "Kannada", fallback: "ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರ ಸದ್ಯಕ್ಕೆ ಕನ್ನಡದಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ." },
  // NIGHT6 Task 4 — Malayalam, Bengali, Arabic, Spanish, Portuguese.
  ml: {
    label: "Malayalam",
    fallback: "ഈ ചോദ്യത്തിനുള്ള ഉത്തരം ഇപ്പോൾ മലയാളത്തിൽ ലഭ്യമല്ല.",
    neverSay: "ഇതിനർത്ഥം നിങ്ങൾക്ക് [അവസ്ഥ] ഉണ്ടെന്നാണ്",
    extra: "Write in Malayalam script.",
  },
  bn: {
    label: "Bengali",
    fallback: "এই প্রশ্নের উত্তর এখন বাংলায় পাওয়া যাচ্ছে না।",
    neverSay: "এর মানে আপনার [অবস্থা] আছে",
    extra: "Write in Bengali (Bangla) script.",
  },
  ar: {
    label: "Arabic",
    fallback: "الإجابة عن هذا السؤال غير متوفرة حاليًا باللغة العربية.",
    neverSay: "هذا يعني أنك مصاب بـ[حالة]",
    extra:
      "Write in Modern Standard Arabic script; Arabic reads right-to-left, so write naturally " +
      "right-to-left and keep lab values, units and test names (e.g. TSH, HbA1c) exactly as given.",
  },
  es: {
    label: "Spanish",
    fallback: "La respuesta a esta pregunta aún no está disponible en español.",
    neverSay: "esto significa que usted tiene [afección]",
  },
  pt: {
    label: "Portuguese",
    fallback: "A resposta a esta pergunta ainda não está disponível em português.",
    neverSay: "isso significa que você tem [condição]",
  },
};

/** NIGHT6 Task 4 — the response-language codes (hi + the table above). */
export const MEERA_RESPONSE_LANG_CODES: readonly string[] = ["hi", ...Object.keys(MEERA_RESPONSE_LANGS)];

/**
 * The full "respond entirely in <language>" instruction + safety guardrail for a
 * response-language preference, or null for a language Meera does not yet answer in.
 * Hindi keeps its original, more detailed note (with the Devanagari diagnosis
 * example); Telugu/Tamil/Kannada use the same shape with a native fallback line.
 */
export function meeraResponseNote(langPref?: string): string | null {
  if (langPref === "hi") return HINDI_MEERA_NOTE;
  const cfg = langPref ? MEERA_RESPONSE_LANGS[langPref] : undefined;
  if (!cfg) return null;
  return (
    `The user's language preference is ${cfg.label} (${langPref}). Respond entirely in ` +
    `${cfg.label} using plain, patient-friendly language.${cfg.extra ? ` ${cfg.extra}` : ""} Do not mix English and ` +
    `${cfg.label} in the same response. If you cannot answer safely in ${cfg.label}, ` +
    `respond in English and say: "${cfg.fallback}" Never state a diagnosis in any ` +
    `language, and never tell the reader what a value means as a diagnosis.` +
    // NIGHT6 Task 4 — the native forbidden phrasing + the no-prediction line (the
    // reply guardrail regexes are English-pattern, so the prompt carries these).
    (cfg.neverSay
      ? ` Never say "${cfg.neverSay}" or any equivalent in ${cfg.label} or English. ` +
        `Never predict an outcome or describe what the reader's health will become.`
      : "") +
    ` Parameter explanations are also available in ${cfg.label}.`
  );
}

/**
 * Session 4 Task 2.4 — append a language-preference note to a fixed system prompt
 * when the reader has set one (not English). Server-supplied, so it is safe to add
 * to the system string; it never changes the grounding rules above it.
 *
 * NIGHT4/5/6 — for a response-language (hi/te/ta/kn/ml/bn/ar/es/pt) Meera responds ENTIRELY in
 * that language with a safety guardrail; other languages keep the availability nudge.
 */
export function withLangNote(system: string, langPref?: string): string {
  const label = langPref && LANG_LABEL[langPref];
  if (!label) return system;
  const respond = meeraResponseNote(langPref);
  if (respond) return `${system} ${respond}`;
  return `${system} The user prefers reading in ${label}. Where helpful, mention that parameter explanations are available in ${label}.`;
}

function findParam(
  ctx: AssistantContext,
  target?: string,
  question?: string,
): AssistantParameter | null {
  if (target) {
    const byT = ctx.parameters.find((p) => p.canonical === target);
    if (byT) return byT;
  }
  if (question) {
    const q = question.toLowerCase();
    const byQ = ctx.parameters.find((p) => q.includes(p.canonical.toLowerCase()));
    if (byQ) return byQ;
  }
  return null;
}

// --- Deterministic fallbacks (grounded, never fail open) ---------------------

function fallbackExplain(p: AssistantParameter): string {
  const unit = p.unit ? " " + p.unit : "";
  const base = p.explanation?.trim();
  const opening =
    base && base.length > 0
      ? base
      : `${p.canonical} on your report reads ${p.value}${unit}.`;
  const dir = flagDirection(p.flag);
  // An uncomparable (unparsed) value has no range — never guess a direction (edge).
  if (dir === "uncomparable") {
    return (
      opening +
      " Your report didn't include a range to compare this against, so it can't be read as high or low here. Your doctor can tell you what it means for you."
    );
  }
  const range =
    p.refLow !== undefined && p.refHigh !== undefined
      ? ` Your report's range for it is ${p.refLow}–${p.refHigh}${unit}.`
      : "";
  // A critical flag keeps its urgent framing — the assistant never softens it (edge).
  const closing =
    p.flag === "critical_low" || p.flag === "critical_high"
      ? " This result is far enough outside the usual range that it's worth showing your doctor promptly."
      : " Your doctor can tell you what it means for you.";
  return opening + range + closing;
}

function trendPoints(ctx: AssistantContext, canonical: string): AssistantHistoryPoint[] {
  return (ctx.history ?? [])
    .filter((h) => h.canonical === canonical)
    .sort((a, b) => new Date(a.dateISO).getTime() - new Date(b.dateISO).getTime());
}

function fallbackTrend(canonical: string, points: AssistantHistoryPoint[], unit: string): string {
  if (points.length < 2) {
    return `There isn't enough history yet to show how your ${canonical} has changed — it needs at least two reports.`;
  }
  const first = points[0];
  const last = points[points.length - 1];
  const dir =
    last.value > first.value ? "risen" : last.value < first.value ? "fallen" : "stayed the same";
  const unitPart = unit ? ` ${unit}` : "";
  return `Your ${canonical} has ${dir} from ${first.value} to ${last.value}${unitPart} between your reports. Your doctor can tell you what that means for you.`;
}

function flaggedParams(ctx: AssistantContext): AssistantParameter[] {
  return ctx.parameters.filter((p) => p.flag && p.flag !== "normal" && p.flag !== "unparsed");
}

function fallbackDoctorQuestions(ctx: AssistantContext): string {
  const flagged = flaggedParams(ctx);
  const names = flagged.length
    ? flagged.map((p) => p.canonical)
    : ctx.parameters.slice(0, 3).map((p) => p.canonical);
  const qs = names
    .slice(0, 4)
    .map((n) => `What does my ${n} result mean for me, and does it need a repeat test?`);
  qs.push("Are there changes to my routine that would help these results?");
  return qs.join("\n");
}

// --- Orchestrator ------------------------------------------------------------

async function callWithRetry(
  model: AssistantModel,
  system: string,
  user: string,
  validate: (text: string) => AssistantValidation,
): Promise<string | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string;
    try {
      text = await model(system, user);
    } catch {
      return null;
    }
    if (validate(text).ok) return text.trim();
  }
  return null;
}

export async function runAssistant(
  req: AssistantRequest,
  model: AssistantModel,
): Promise<AssistantResult> {
  const intent = classifyIntent(req.question, req.intent);

  if (intent === "out_of_scope") {
    return { intent, message: REFUSAL_MESSAGE, refused: true, grounded: true, usedModel: false };
  }

  if (intent === "explain_simpler") {
    const p = findParam(req.context, req.targetParameter, req.question);
    if (!p) {
      return { intent, message: REFUSAL_MESSAGE, refused: true, grounded: true, usedModel: false };
    }
    // Ground the model: it may name only numbers present in the report for this
    // parameter, and may not contradict the computed flag. On a violation it
    // retries once, then falls back to the deterministic grounded explanation.
    const allowedNumbers = groundingNumbers(p);
    const user = `Parameter: ${p.canonical}\nValue: ${p.value} ${p.unit}\nFlag: ${p.flag} (this is the computed result — do NOT contradict it)\nExisting explanation: ${p.explanation ?? "(none)"}\nQuestion: ${req.question}`;
    const text = await callWithRetry(model, withLangNote(SYSTEM_EXPLAIN, req.langPref), user, (t) =>
      validateAssistantOutput(t, { allowedNumbers, flag: p.flag }),
    );
    if (text) return { intent, message: text, refused: false, grounded: true, usedModel: true };
    return { intent, message: fallbackExplain(p), refused: false, grounded: true, usedModel: false };
  }

  if (intent === "trend_question") {
    const p = findParam(req.context, req.targetParameter, req.question);
    const canonical = p?.canonical ?? req.targetParameter ?? "";
    const points = trendPoints(req.context, canonical);
    const unit = p?.unit ?? "";
    if (points.length < 2) {
      return {
        intent,
        message: fallbackTrend(canonical, points, unit),
        refused: false,
        grounded: true,
        usedModel: false,
      };
    }
    // Allow DB values plus any numbers baked into the name/unit (e.g. the "25"
    // in "Vitamin D (25-OH)") so a valid answer isn't rejected as "invented".
    const contextNums = [
      ...(canonical.match(/\d+(?:\.\d+)?/g) ?? []),
      ...(unit.match(/\d+(?:\.\d+)?/g) ?? []),
    ].map(Number);
    const allowedNumbers = [...points.map((pt) => pt.value), ...contextNums];
    const deterministic = fallbackTrend(canonical, points, unit);
    const user = `Parameter: ${canonical}\nReadings (oldest→newest): ${points
      .map((pt) => `${pt.value} on ${pt.dateISO}`)
      .join(", ")}\nUse ONLY these numbers. Question: ${req.question}`;
    const text = await callWithRetry(model, withLangNote(SYSTEM_TREND, req.langPref), user, (t) =>
      validateAssistantOutput(t, { allowedNumbers }),
    );
    return {
      intent,
      message: text ?? deterministic, // numbers are always DB-sourced
      refused: false,
      grounded: true,
      usedModel: text !== null,
    };
  }

  // doctor_questions
  const flagged = flaggedParams(req.context);
  const user = `Flagged values: ${
    flagged.length
      ? flagged.map((p) => `${p.canonical} = ${p.value} ${p.unit} (${p.flag})`).join("; ")
      : "none flagged"
  }\nQuestion: ${req.question}`;
  const text = await callWithRetry(model, withLangNote(SYSTEM_DOCTOR, req.langPref), user, (t) =>
    validateAssistantOutput(t),
  );
  if (text)
    return { intent: "doctor_questions", message: text, refused: false, grounded: true, usedModel: true };
  return {
    intent: "doctor_questions",
    message: fallbackDoctorQuestions(req.context),
    refused: false,
    grounded: true,
    usedModel: false,
  };
}

/** The three suggested prompts surfaced in the UI (no free-text-first design). */
export const SUGGESTED_PROMPTS: { intent: AssistantIntent; label: string }[] = [
  { intent: "explain_simpler", label: "Explain a result more simply" },
  { intent: "trend_question", label: "How has a value changed over time?" },
  { intent: "doctor_questions", label: "What should I ask my doctor?" },
];
