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

export interface AssistantValidation {
  ok: boolean;
  reason?: "banned" | "invented_number";
}

/**
 * Validate untrusted assistant output. Rejects any banned diagnosis/dosage/
 * medication language, and (when an allowlist of numbers is supplied) any number
 * not present in that allowlist — so a trend answer can never invent a value.
 */
export function validateAssistantOutput(
  text: string,
  opts: { allowedNumbers?: number[] } = {},
): AssistantValidation {
  if (scanBannedPatterns(text)) return { ok: false, reason: "banned" };
  if (opts.allowedNumbers) {
    const allowed = new Set(opts.allowedNumbers.map((n) => n.toString()));
    for (const n of numbersIn(text)) {
      if (!allowed.has(n.toString())) return { ok: false, reason: "invented_number" };
    }
  }
  return { ok: true };
}

export function assistantAvailable(hasAiChatConsent: boolean): boolean {
  return hasAiChatConsent === true;
}

// --- Prompts (system is fixed; user is grounded context) ---------------------

const SYSTEM_EXPLAIN =
  "You re-explain ONE lab result in plainer words for a layperson. Use ONLY the explanation and values provided. Do not add new medical claims, diagnoses, medications, or doses. Two or three short sentences.";
const SYSTEM_DOCTOR =
  "You suggest better questions a patient could ask their doctor, grounded ONLY in the flagged values provided. Do not diagnose, name medications, or give doses. Return a short list of questions.";
const SYSTEM_TREND =
  "You phrase a factual trend sentence. Use ONLY the numbers provided verbatim; never introduce a different number. No diagnosis, medication, or dose.";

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
  const base = p.explanation?.trim();
  const range =
    p.refLow !== undefined && p.refHigh !== undefined
      ? ` Your report's range for it is ${p.refLow}–${p.refHigh}${p.unit ? " " + p.unit : ""}.`
      : "";
  return (
    (base && base.length > 0
      ? base
      : `${p.canonical} on your report reads ${p.value}${p.unit ? " " + p.unit : ""}.`) +
    range +
    " Your doctor can tell you what it means for you."
  );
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
    const user = `Parameter: ${p.canonical}\nValue: ${p.value} ${p.unit}\nFlag: ${p.flag}\nExisting explanation: ${p.explanation ?? "(none)"}\nQuestion: ${req.question}`;
    const text = await callWithRetry(model, SYSTEM_EXPLAIN, user, (t) =>
      validateAssistantOutput(t),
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
    const text = await callWithRetry(model, SYSTEM_TREND, user, (t) =>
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
  const text = await callWithRetry(model, SYSTEM_DOCTOR, user, (t) =>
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
