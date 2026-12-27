/**
 * lib/parameters/generate-fallback.ts — NIGHT23 Task 5. Tier-2 fallback: given a
 * canonicalized parameter name with no content page, ask Gemini Flash for exactly
 * ONE descriptive sentence, gated hard through the T2 checkers.
 *
 * It NEVER references the patient's value, never uses indicates/suggests/means/
 * diagnoses/predicts, never implies the patient has a condition, never returns
 * more than one sentence. On any doubt it returns null and the caller shows Tier 3.
 */
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const SYSTEM = `You write ONE factual sentence describing what a lab parameter measures, for a patient-education library. You never interpret a value.

Use EXACTLY this template:
"[Parameter name] is a measure of [what it measures], used by labs to assess [what system or function]."

Examples:
- "Total Leukocyte Count (TLC) is a measure of white blood cells in your blood, used by labs to assess immune system activity and infection response."
- "Packed Cell Volume (PCV) is a measure of the proportion of red blood cells in your blood, used by labs to assess for anaemia and hydration status."
- "Serum Albumin is a measure of the main protein in your blood, used by labs to assess liver and kidney function and nutrition."

Rules: output ONE sentence only. Never reference a patient's value or result. Never use the words indicates, suggests, means, diagnoses, or predicts. Never imply anyone has a condition. No preamble, no list — just the sentence.`;

/** Injectable model call — defaults to Gemini Flash; mocked in tests. */
export type FallbackModelCall = (system: string, user: string) => Promise<string>;

/** Keep only the first sentence (the model is told to return one, but enforce it). */
export function firstSentence(text: string): string {
  // The Gemini helper runs in JSON mode, so the reply can arrive as
  // {"sentence": "..."}: unwrap the first string value before anything else.
  let body = text.trim();
  if (body.startsWith("{") || body.startsWith("[")) {
    try {
      const v: unknown = JSON.parse(body);
      const first = (x: unknown): string | null =>
        typeof x === "string"
          ? x
          : Array.isArray(x)
            ? x.map(first).find(Boolean) ?? null
            : x && typeof x === "object"
              ? Object.values(x as Record<string, unknown>).map(first).find(Boolean) ?? null
              : null;
      body = first(v) ?? "";
    } catch {
      return "";
    }
  }
  const t = body.trim().replace(/^["'\s]+/, "");
  const m = t.match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : t).trim();
}

// gemini-flash-latest takes ~9–11s in production (Dec 2026); at 3s and then 10s almost every call timed out and
// the card fell to Tier 3 ("we don't recognise this test"). Answers are cached.
const TIMEOUT_MS = 25000; // measured: the live call takes ~9–11s; the card updates when it lands

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve) => {
    let done = false;
    const timer = setTimeout(() => {
      if (!done) resolve(null);
    }, ms);
    p.then((v) => {
      done = true;
      clearTimeout(timer);
      resolve(v);
    }).catch(() => {
      done = true;
      clearTimeout(timer);
      resolve(null);
    });
  });
}

/**
 * Generate a one-sentence fallback description, or null (nonsense input, T2
 * failure, timeout, or model error). Pure aside from the injected model call.
 */
export async function generateParameterFallback(
  parameterName: string,
  call?: FallbackModelCall,
): Promise<string | null> {
  const name = (parameterName ?? "").trim();
  if (!name || name.length > 120) return null;

  const caller: FallbackModelCall =
    call ??
    (async (system, user) => {
      const { callGeminiWithSystem } = await import("@/lib/ai/providers/gemini");
      const r = await callGeminiWithSystem(system, user, "flash");
      return r.text;
    });

  const raw = await withTimeout(caller(SYSTEM, `Parameter name: ${name}`), TIMEOUT_MS);
  if (raw === null) return null;

  const sentence = firstSentence(raw);
  if (!sentence || sentence.length < 10) return null;

  // Hard T2 gate — any violation → null (caller falls to Tier 3).
  if (diagnosticInferenceViolations(sentence).length > 0) return null;
  if (predictionViolations(sentence).length > 0) return null;
  // Belt-and-braces: the banned interpretive verbs must not appear.
  if (/\b(indicates?|suggests?|means|diagnos|predicts?)\b/i.test(sentence)) return null;

  return sentence;
}
