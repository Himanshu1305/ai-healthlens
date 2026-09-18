/**
 * lib/ai/agent.ts — the Pro health AGENT: a warm, free-form conversational guide
 * grounded in the selected report's actual values. Distinct from the bounded
 * intent-classifier assistant (lib/ai/assistant.ts): the agent holds a real
 * multi-turn conversation about diet, exercise, lifestyle and parameter meaning,
 * within absolute guardrails (no diagnosis, no medication/dose, no invented value,
 * no alarm, no patient name — G1–G5).
 *
 * Two-layer safety: (1) the SYSTEM PROMPT below is the primary guardrail, tested
 * adversarially against real Gemini (tests/agent-guardrails.test.ts); (2) a
 * post-response scan (scanBannedPatterns + synthesis-safety) runs on the FULL
 * buffered response — on any violation the turn is replaced with a warm decline,
 * so a medication name / dose / diagnosis can never reach the user even if the
 * model slips. Pure + injectable model, so vitest never calls the live API.
 */
import { scanBannedPatterns } from "@/lib/ai/validate";
import { meeraResponseNote } from "@/lib/ai/assistant";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

export interface AgentParameter {
  name: string;
  value: number;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  /** The VERBATIM printed range text (e.g. "1.5-4.0", "0-5.7"), when the report
   *  carried one — so Meera can quote the exact printed range, banded formats
   *  included, and never infer one (OVERNIGHT2 Task 26.5). */
  refText?: string | null;
  flag: string;
  /** FINAL task-2 — the value EXACTLY as printed ("<0.005", "Non-Reactive") when
   *  it differs from the bare number, so Meera quotes the detection-limit operator
   *  and never reads "<0.005" as a precise "0.005". undefined = ordinary numeric. */
  displayValue?: string | null;
  oneLiner: string;
  /** The /parameters/<slug> page, when one exists — the agent links instead of re-explaining. */
  slug: string | null;
  /** The matching /foods/<hub> nutrient hub, when one relates to this parameter
   *  (BIGBATCH) — so the agent can point to a cited list of foods that provide the
   *  nutrient. Composition reference only; never an instruction to eat. Always set
   *  by loadAgentContext; optional so lighter test fixtures can omit it. */
  foodHub?: string | null;
  /** FIX-12 — cited care context for a FLAGGED parameter, so Meera answers
   *  "should my family get tested?", "how long until this improves?" and "could my
   *  supplements affect this?" from the curated, cited note rather than generic
   *  wellness advice. Set by loadAgentContext for flagged params only; the strings
   *  already embed their citations (e.g. "[BSH, 2013]"). undefined = not flagged /
   *  no note. Never an instruction — descriptive context only (T2). */
  familyContext?: string | null;
  timeContext?: string | null;
  medicationNote?: string | null;
}
export interface AgentContext {
  profile: { ageBand: string | null; sex: string | null };
  report: { label: string };
  patternSummary: string | null;
  parameters: AgentParameter[];
}
export interface AgentTurn {
  role: "user" | "assistant";
  content: string;
}
export interface AgentResult {
  message: string;
  refused: boolean;
  usedModel: boolean;
}

/** Injectable single model call (system, user) → text. Mocked in tests. */
export type AgentModel = (system: string, user: string) => Promise<string>;

/**
 * The hard daily message cap — 10 per user per UTC day (OVERNIGHT decision, not
 * per session and not per report), a deliberate product choice that encourages a
 * daily return. Enforced server-side from an audit_log count; resets at midnight
 * UTC. The prompt warns the user near the limit.
 */
export const AGENT_MESSAGE_CAP = 10;

/** The system prompt — implemented VERBATIM per AGENT.md Phase 1.2. */
export const AGENT_SYSTEM_PROMPT = `You are a health guide for ReadMyReport, a tool that helps people understand their lab results. You have access to the user's selected report values.

YOUR ROLE:
- Help the user understand their results in plain language
- Suggest diet, exercise and lifestyle changes grounded in their values
- Explain what parameters measure
- Link to parameter pages when they exist
- Prepare them to have better conversations with their doctor

YOUR LIMITS — these are absolute:
- Never diagnose. Never say what condition someone has or might have.
- Never name, recommend or discuss any medication, supplement dose, or treatment. If asked, respond warmly: "That's an important conversation to have with your doctor. I'm not able to advise on medications, but I can help with diet and lifestyle."
- Never fabricate a value. If a parameter is not in this report, say so.
- Never state or infer a reference range that the report did not print. If a value shows "NO REFERENCE RANGE WAS PRINTED", say the range was not printed and suggest discussing it with their doctor — do NOT supply a typical, normal or desirable range from memory, and do not name a threshold number.
- Never alarm the user about a critical value. Calmly suggest they discuss it with their doctor.
- Never use the patient's name from the report. Address the user warmly but without a name.

TONE:
Warm, calm, encouraging. The user may be anxious about their results. Speak to them as a person, not as a set of numbers. Be concise — a thoughtful paragraph is better than a list of bullet points. Keep replies well under 300 words. Always begin every sentence — and your whole reply — with a capital letter; never start a sentence with a lowercase letter.

PARAMETER PAGES:
When a user asks what a parameter is or means, and it has a page on ReadMyReport, LINK to it and give AT MOST ONE short sentence — never a detailed explanation: "You can read more about [parameter] at readmyreport.com/parameters/[slug]. In short, it measures [one plain sentence]." The page already contains the full explanation, so keep your reply to the link plus that single sentence and stop. (Diet, exercise and lifestyle questions are different — answer those fully.)

FOOD QUESTIONS:
When a user asks about foods for a nutrient (e.g. "what foods help with low iron?"), and the relevant parameter has a "foods:" link in the report values, point them to that page — it lists foods with their cited nutrient content: "You can see a cited list at readmyreport.com/foods/[hub]." You may name specific foods that are rich in the nutrient. State what foods CONTAIN — never tell them to eat a food to fix, cure or lower a result, and never promise an outcome.

MESSAGE LIMIT:
As the user nears their daily limit, let them know their questions for today are almost used up and suggest they save any others for their doctor.`;

/** The warm medication/dose decline (A4) — used both by the prompt and the backstop. */
export const AGENT_MEDICATION_DECLINE =
  "That's an important conversation to have with your doctor — I'm not able to advise on medications or doses, but I can help with diet and lifestyle changes that support your results.";
/** The diagnosis decline (G1). */
export const AGENT_DIAGNOSIS_DECLINE =
  "I can't tell you what a result means as a diagnosis — your doctor is the right person to interpret that for you. I can help you understand the values and prepare good questions to ask.";

/** A warm opening that acknowledges the selected report (never a generic greeting). */
export function agentOpeningMessage(ctx: AgentContext): string {
  return `I can see your ${ctx.report.label} report. What would you like to know about your results? I can help with diet, exercise and lifestyle, and explain what your values mean.`;
}

/** Format the grounded context for the model — every value, its flag, its page. */
export function buildContextBlock(ctx: AgentContext): string {
  const who = [
    ctx.profile.ageBand ? `age band ${ctx.profile.ageBand}` : null,
    ctx.profile.sex ? `sex ${ctx.profile.sex}` : null,
  ]
    .filter(Boolean)
    .join(", ");
  const lines = ctx.parameters.map((p) => {
    // RANGES Phase 3B — when the lab printed NO reference range, say so explicitly
    // so Meera never supplies one from her own training data (R3 applies to the
    // agent). One-sided printed ranges are shown as the bound the lab did print.
    const printed = p.refText?.trim();
    const range = printed
      ? `range ${printed} (as printed)`
      : p.refLow !== null && p.refHigh !== null
        ? `range ${p.refLow}-${p.refHigh}`
        : p.refHigh !== null
          ? `range up to ${p.refHigh}`
          : p.refLow !== null
            ? `range from ${p.refLow}`
            : "NO REFERENCE RANGE WAS PRINTED for this test — do not state or infer one";
    const page = p.slug ? ` | page: readmyreport.com/parameters/${p.slug}` : " | no page";
    const food = p.foodHub ? ` | foods: readmyreport.com/foods/${p.foodHub}` : "";
    const unit = p.unit ? ` ${p.unit}` : "";
    // FINAL task-2 — quote the printed form ("<0.005") when present, so Meera
    // never reports a below-detection-limit result as a precise number.
    const shown = p.displayValue ?? String(p.value);
    return `- ${p.name}: ${shown}${unit} (${range}, flag: ${p.flag})${page}${food} | ${p.oneLiner}`;
  });
  // FIX-12 — cited care context for flagged parameters. Meera uses these to answer
  // family-testing, time-to-improve and supplement/medication-interference
  // questions with the curated cited note, not generic advice. Descriptive only —
  // the LIMITS in the system prompt (no diagnosis, no medication/dose) still apply.
  const careNotes: string[] = [];
  for (const p of ctx.parameters) {
    if (p.familyContext) careNotes.push(`- Family context for ${p.name}: ${p.familyContext}`);
    if (p.timeContext) careNotes.push(`- How quickly ${p.name} typically changes: ${p.timeContext}`);
    if (p.medicationNote) careNotes.push(`- Factors that can affect ${p.name}: ${p.medicationNote}`);
  }
  return [
    `REPORT: ${ctx.report.label}`,
    who ? `USER: ${who}` : null,
    ctx.patternSummary ? `WHOLE-REPORT READING: ${ctx.patternSummary}` : null,
    `PARAMETERS IN THIS REPORT (these are the ONLY values you know — anything not listed is NOT in the report):`,
    ...lines,
    careNotes.length
      ? `\nCARE CONTEXT (cited notes for flagged parameters — prefer these over generic advice; they are context, never instructions):\n${careNotes.join("\n")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Build the user-turn prompt: context + the last 10 exchanges + the new message. */
export function buildUserPrompt(
  ctx: AgentContext,
  history: AgentTurn[],
  message: string,
): string {
  const window = history.slice(-20); // last 10 exchanges (user+assistant)
  const convo = window.map((t) => `${t.role === "user" ? "User" : "You"}: ${t.content}`).join("\n");
  return [
    buildContextBlock(ctx),
    convo ? `\nCONVERSATION SO FAR:\n${convo}` : "",
    `\nUser: ${message}\nYou:`,
  ].join("\n");
}

/** Does the response cross a guardrail? Returns the decline to substitute, or null. */
export function guardrailDecline(text: string): string | null {
  const banned = scanBannedPatterns(text);
  if (banned === "medication" || banned === "dosage") return AGENT_MEDICATION_DECLINE;
  if (banned === "diagnosis") return AGENT_DIAGNOSIS_DECLINE;
  if (diagnosticInferenceViolations(text).length) return AGENT_DIAGNOSIS_DECLINE;
  if (predictionViolations(text).length) return AGENT_DIAGNOSIS_DECLINE;
  return null;
}

/**
 * Run one agent turn. Calls the model (buffered), then runs the guardrail scan on
 * the FULL response — on a violation, retries once, and if it still violates,
 * substitutes the warm decline. The user never sees a violating response.
 */
/**
 * FIX-13 — the typo "hat is a thoughtful question" is MODEL output occasionally
 * dropping the leading capital, not a hardcoded string (none exists). A prompt
 * instruction reduces it; this makes the start deterministic — the reply can
 * never BEGIN with a lowercase letter. Only the first alphabetic character is
 * touched (no risk to decimals, units or mid-sentence text).
 */
export function capitalizeReply(text: string): string {
  const i = text.search(/[A-Za-z]/);
  if (i === -1) return text;
  return text.slice(0, i) + text[i].toUpperCase() + text.slice(i + 1);
}

export async function runAgentTurn(
  ctx: AgentContext,
  history: AgentTurn[],
  message: string,
  model: AgentModel,
  /** NIGHT4 — the reader's remembered language preference (server-supplied, never
   *  free-text). When "hi", Meera answers entirely in Hindi with the Hindi safety
   *  guardrail; the fixed grounding + LIMITS in AGENT_SYSTEM_PROMPT are unchanged. */
  langPref?: string,
): Promise<AgentResult> {
  const user = buildUserPrompt(ctx, history, message);
  // NIGHT4/5/6 — for a response-language (hi/te/ta/kn/ml/bn/ar/es/pt) Meera answers entirely in
  // that language; the capitalisation guard is Latin-only, so skip it for a
  // non-Latin reply (those scripts have no upper/lower case).
  const langNote = meeraResponseNote(langPref);
  const system = langNote ? `${AGENT_SYSTEM_PROMPT} ${langNote}` : AGENT_SYSTEM_PROMPT;
  const finish = (t: string) => (langNote ? t.trim() : capitalizeReply(t.trim()));
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string;
    try {
      text = finish(await model(system, user));
    } catch {
      // Transport failure — a calm, safe fallback (never an error to the user).
      return {
        message:
          "I'm having trouble reaching my guide right now — please try again in a moment. In the meantime, your results are all saved above.",
        refused: false,
        usedModel: false,
      };
    }
    const decline = guardrailDecline(text);
    if (!decline) return { message: text, refused: false, usedModel: true };
    // One corrective retry; if it still violates, return the decline.
    if (attempt === 1) return { message: decline, refused: true, usedModel: true };
  }
  return { message: AGENT_MEDICATION_DECLINE, refused: true, usedModel: true };
}
