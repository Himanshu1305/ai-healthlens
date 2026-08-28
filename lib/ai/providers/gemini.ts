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

export interface GeminiResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

/**
 * Analysis call: STATIC systemInstruction (cache-eligible) + dynamic user
 * prompt. Returns the text plus token usage for cost accounting. Never logs the
 * key, the prompt, or the response.
 */
export async function callGeminiWithSystem(
  system: string,
  user: string,
  model: "flash" | "pro",
): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("Gemini not configured — add GEMINI_API_KEY to .dev.vars");
  }

  const genAI = new GoogleGenerativeAI(key);
  const client = genAI.getGenerativeModel({
    model: MODEL_IDS[model],
    systemInstruction: system,
    generationConfig: { responseMimeType: "application/json" },
  });

  let lastErr: unknown;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const result = await client.generateContent(user);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        tokensOut: usage?.candidatesTokenCount ?? 0,
      };
    } catch (err) {
      lastErr = err;
      const msg = (err as Error)?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        console.warn(`[gemini] retry ${attempt + 1} for model=${model}`);
        await sleep(BACKOFF_MS[attempt]);
        continue;
      }
      break;
    }
  }
  throw new Error(
    `gemini-${model} failed: ${(lastErr as Error)?.message ?? "unknown error"}`,
  );
}

export interface VisionResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

/**
 * Vision call — used ONLY to TRANSCRIBE the numbers off a photographed report
 * (never to interpret them). Sends the image inline with a transcription-only
 * system instruction and forces a JSON response. Uses the SAME GEMINI_API_KEY and
 * the SAME model aliases as the analysis path, and fails over flash → pro exactly
 * as the analysis router does. Never logs the key, the image, or the response.
 *
 * IMPORTANT: this is the ONE call that legitimately receives PII (the image can
 * contain a name/phone/doctor). Its output is a structured transcription; the
 * downstream analysis call (call 2) never sees the image or the name.
 */
export async function callGeminiVision(
  system: string,
  imageBytes: Uint8Array,
  mimeType: string,
  model: "flash" | "pro",
): Promise<VisionResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("Gemini not configured — add GEMINI_API_KEY to .dev.vars");
  }

  const genAI = new GoogleGenerativeAI(key);
  const client = genAI.getGenerativeModel({
    model: MODEL_IDS[model],
    systemInstruction: system,
    generationConfig: { responseMimeType: "application/json" },
  });

  // Base64 the image. Buffer exists in Node natively and is polyfilled under Deno
  // (see process-report/index.ts). Never logged.
  const base64 = Buffer.from(imageBytes).toString("base64");
  const parts = [
    { inlineData: { data: base64, mimeType } },
    { text: "Transcribe this lab report as JSON per your instructions." },
  ];

  let lastErr: unknown;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const result = await client.generateContent(parts);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        tokensOut: usage?.candidatesTokenCount ?? 0,
      };
    } catch (err) {
      lastErr = err;
      const msg = (err as Error)?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        console.warn(`[gemini] vision retry ${attempt + 1} for model=${model}`);
        await sleep(BACKOFF_MS[attempt]);
        continue;
      }
      break;
    }
  }
  throw new Error(
    `gemini-${model} vision failed: ${(lastErr as Error)?.message ?? "unknown error"}`,
  );
}

/**
 * Plain-text call (no JSON constraint) used by the bounded assistant, which
 * returns prose, not structured analysis. Single attempt; never logs content.
 */
export async function callGeminiText(system: string, user: string): Promise<string> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("Gemini not configured");
  const genAI = new GoogleGenerativeAI(key);
  const client = genAI.getGenerativeModel({
    model: MODEL_IDS.flash,
    systemInstruction: system,
  });
  const result = await client.generateContent(user);
  return result.response.text();
}
