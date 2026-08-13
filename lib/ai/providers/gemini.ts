/**
 * lib/ai/providers/gemini.ts — Gemini provider (primary).
 * NEVER logs the API key or any health data.
 */
import { GoogleGenerativeAI } from "@google/generative-ai";

// NOTE: the spec's "gemini-1.5-*-latest" ids 404 on the current v1beta API
// (retired). Using the version-agnostic stable aliases instead.
const MODEL_IDS = {
  flash: "gemini-flash-latest",
  pro: "gemini-pro-latest",
} as const;

const RETRIABLE = /\b(429|500|503)\b|overloaded|unavailable|rate.?limit|quota/i;
const BACKOFF_MS = [1000, 2000];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function callGemini(
  prompt: string,
  model: "flash" | "pro",
): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("Gemini not configured — add GEMINI_API_KEY to .dev.vars");
  }

  const genAI = new GoogleGenerativeAI(key);
  const client = genAI.getGenerativeModel({ model: MODEL_IDS[model] });

  let lastErr: unknown;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const result = await client.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      lastErr = err;
      const msg = (err as Error)?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        // Log the attempt only — never the key or prompt.
        console.warn(`[gemini] retry ${attempt + 1} for model=${model}`);
        await sleep(BACKOFF_MS[attempt]);
        continue;
      }
      break;
    }
  }
  // Include the model name so the router knows which model failed.
  throw new Error(
    `gemini-${model} failed: ${(lastErr as Error)?.message ?? "unknown error"}`,
  );
}

// TODO: wire real analysis prompt in Day 3.
export async function analyzePlaceholder(): Promise<string> {
  return "PLACEHOLDER_ANALYSIS";
}
