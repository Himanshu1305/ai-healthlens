/**
 * lib/ai/providers/gemini.ts — Gemini provider (primary + fallback key failover).
 * NEVER logs the API key or any health data.
 *
 * KEY FAILOVER (infra1). Two Gemini keys exist on SEPARATE GCP projects with
 * SEPARATE billing: `GEMINI_API_KEY` (primary) and `GEMINI_API_KEY_FALLBACK`.
 * Every call tries the primary first. If the primary fails with a TRANSPORT
 * failure — quota exhaustion, an authentication/permission failure, a 5xx from
 * the API, or a timeout/network drop — the call retries ONCE against the fallback
 * key (a working project a revoked/rate-limited/outaged primary cannot reach).
 *
 * A transport failure is one a DIFFERENT KEY could plausibly fix. A malformed
 * request (400) is NOT a transport failure — the same request to another key
 * would fail identically, so we do not fail over (and never mask a real bug).
 * CONTENT/validation failures never reach this layer: the model responded, so
 * there is no exception here; retrying valid-transport-but-wrong-output against a
 * second key would only double the cost. That distinction is enforced upstream in
 * lib/ai/index.ts (the analysis validator) and lib/ai/assistant.ts.
 */
import { GoogleGenerativeAI } from "@google/generative-ai";

// NOTE: the spec's "gemini-1.5-*-latest" ids 404 on the current v1beta API
// (retired). Using the version-agnostic stable aliases instead.
const MODEL_IDS = {
  flash: "gemini-flash-latest",
  pro: "gemini-pro-latest",
} as const;

/** Same-key transient errors — retried in place with backoff before failover. */
const RETRIABLE = /\b(429|500|503)\b|overloaded|unavailable|rate.?limit|quota/i;
/**
 * Cross-key TRANSPORT failures — a different API key on a different project could
 * plausibly succeed: quota exhaustion, auth/permission failure, a 5xx, or a
 * timeout/network drop. Deliberately does NOT match a plain 400 (bad request) or
 * other 4xx that a second key would fail identically.
 */
const TRANSPORT_FAILURE =
  /\b(401|403|408|409|429|500|502|503|504)\b|quota|rate.?limit|exhaust|resource.?exhausted|unauthenticated|unauthorized|permission.?denied|forbidden|invalid.?api.?key|api.?key.?not.?valid|expired|overloaded|unavailable|service.?unavailable|internal error|timeout|timed.?out|deadline|network|fetch failed|socket|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN/i;

const BACKOFF_MS = [1000, 2000];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Which key served a request — recorded so a founder can see failover firing. */
export type GeminiKeyUsed = "primary" | "fallback";

/**
 * Read an env var. `process.env` first (Node/vitest, and the keys the Edge
 * Function's index.ts bridges from Deno.env). Falls back to `Deno.env` directly
 * so a key NOT in that bridge allowlist (e.g. GEMINI_API_KEY_FALLBACK) still
 * resolves inside the Deno runtime WITHOUT editing the edge wrapper.
 */
function readEnv(name: string): string | undefined {
  const fromProcess =
    typeof process !== "undefined" && process.env ? process.env[name] : undefined;
  if (fromProcess) return fromProcess;
  const deno = (
    globalThis as { Deno?: { env?: { get?: (k: string) => string | undefined } } }
  ).Deno;
  try {
    return deno?.env?.get?.(name) ?? undefined;
  } catch {
    return undefined; // Deno.env.get can throw without --allow-env
  }
}

/** Is this error one a DIFFERENT key could plausibly fix? (quota/auth/5xx/timeout) */
export function isTransportFailure(err: unknown): boolean {
  const msg =
    err instanceof Error ? err.message : typeof err === "string" ? err : String(err ?? "");
  return TRANSPORT_FAILURE.test(msg);
}

/** The recognisable log prefix for failover events (grep in wrangler tail / fn logs). */
export const FAILOVER_PREFIX = "[gemini][FAILOVER]";

/**
 * Run one attempt per key: primary, then — ONLY on a transport failure and only
 * if a fallback key is configured — exactly one attempt on the fallback. A
 * non-transport error (e.g. a 400) or a fallback-less deployment propagates the
 * primary error unchanged. Returns which key served the request.
 *
 * The fallback is tried AT MOST once (no indefinite retry); if it also fails, the
 * fallback error propagates so the caller marks the report failed at `analyzing`.
 */
export async function callWithKeyFailover<T>(
  attempt: (key: string, which: GeminiKeyUsed) => Promise<T>,
  label: string,
): Promise<{ value: T; keyUsed: GeminiKeyUsed }> {
  const primary = readEnv("GEMINI_API_KEY");
  const fallback = readEnv("GEMINI_API_KEY_FALLBACK");
  if (!primary) {
    throw new Error("Gemini not configured — add GEMINI_API_KEY to .dev.vars");
  }

  try {
    return { value: await attempt(primary, "primary"), keyUsed: "primary" };
  } catch (err) {
    // A genuine content/validation problem never throws here; only transport
    // errors do. Fail over ONLY for a transport error, and ONLY if we have a key.
    if (!fallback || !isTransportFailure(err)) throw err;
    console.error(
      `${FAILOVER_PREFIX} ${label}: primary key hit a transport failure; retrying once on the fallback key. cause=${(err as Error)?.message ?? "unknown"}`,
    );
    try {
      const value = await attempt(fallback, "fallback");
      console.error(
        `${FAILOVER_PREFIX} ${label}: fallback key SERVED the request — the primary GEMINI_API_KEY project may be revoked, rate-limited, or down.`,
      );
      return { value, keyUsed: "fallback" };
    } catch (err2) {
      // BOTH keys failed — a real outage signal, not one bad request.
      console.error(
        `${FAILOVER_PREFIX} ${label}: BOTH keys failed. primary=${(err as Error)?.message ?? "unknown"} | fallback=${(err2 as Error)?.message ?? "unknown"}`,
      );
      throw err2;
    }
  }
}

/** Same-key transient backoff loop for ONE key/model. Throws on final failure. */
async function generateWithBackoff(
  key: string,
  model: "flash" | "pro",
  build: (client: ReturnType<GoogleGenerativeAI["getGenerativeModel"]>) => Promise<string>,
  logLabel: string,
): Promise<string> {
  const genAI = new GoogleGenerativeAI(key);
  let lastErr: unknown;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const client = genAI.getGenerativeModel({ model: MODEL_IDS[model] });
      return await build(client);
    } catch (err) {
      lastErr = err;
      const msg = (err as Error)?.message ?? "";
      if (attempt < BACKOFF_MS.length && RETRIABLE.test(msg)) {
        console.warn(`[gemini] retry ${attempt + 1} for ${logLabel} model=${model}`);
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

export async function callGemini(
  prompt: string,
  model: "flash" | "pro",
): Promise<string> {
  const { value } = await callWithKeyFailover(
    (key) =>
      generateWithBackoff(
        key,
        model,
        async (client) => (await client.generateContent(prompt)).response.text(),
        "plain",
      ),
    `plain:${model}`,
  );
  return value;
}

export interface GeminiResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  /** The concrete model that served the call (the alias resolves server-side). */
  modelVersion?: string;
}

/** The concrete model id the API reports for a response, when it reports one. */
export function responseModelVersion(response: unknown): string | undefined {
  const v = (response as { modelVersion?: unknown } | null)?.modelVersion;
  return typeof v === "string" && v ? v.slice(0, 80) : undefined;
}

/** One system-prompt invocation against ONE key. Injectable so tests never call
 *  the live API. Includes the same-key transient backoff loop. */
export interface SystemCallOptions {
  /** 30 Dec 2026 — "minimal" asks the model to think as little as possible:
   *  right for rewriting/translating, where thinking only added time (a 43-test
   *  Hindi report took ~110 s). If the model rejects the setting, the call is
   *  retried once without it, so this can never break a request. */
  thinking?: "minimal" | "low";
}

export type SystemInvoke = (
  key: string,
  system: string,
  user: string,
  model: "flash" | "pro",
  opts?: SystemCallOptions,
) => Promise<GeminiResult>;

const realSystemInvoke: SystemInvoke = async (key, system, user, model, opts) => {
  const genAI = new GoogleGenerativeAI(key);
  let lastErr: unknown;
  let thinkingRejected = false;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const client = genAI.getGenerativeModel({
        model: MODEL_IDS[model],
        systemInstruction: system,
        generationConfig: {
          responseMimeType: "application/json",
          // Not in this SDK's types yet; the REST API accepts it as-is.
          ...(opts?.thinking && !thinkingRejected
            ? ({ thinkingConfig: { thinkingLevel: opts.thinking } } as Record<string, unknown>)
            : {}),
        },
      });
      const result = await client.generateContent(user);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        // Thinking tokens are billed as output, so count them too.
        tokensOut: (usage?.candidatesTokenCount ?? 0) + ((usage as { thoughtsTokenCount?: number } | undefined)?.thoughtsTokenCount ?? 0),
        modelVersion: responseModelVersion(result.response),
      };
    } catch (err) {
      lastErr = err;
      const msg = (err as Error)?.message ?? "";
      if (opts?.thinking && !thinkingRejected && /thinking/i.test(msg)) {
        // The model does not accept this thinking setting: go on without it.
        thinkingRejected = true;
        console.warn(`[gemini] thinking setting rejected for model=${model}; retrying without it`);
        attempt--;
        continue;
      }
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
};

/**
 * Analysis call: STATIC systemInstruction (cache-eligible) + dynamic user
 * prompt. Returns the text, token usage for cost accounting, AND which key served
 * the request (primary/fallback). Fails over to the fallback key on a transport
 * failure. Never logs the key, the prompt, or the response.
 *
 * `invoke` is injectable ONLY for tests (default hits the live SDK).
 */
export async function callGeminiWithSystem(
  system: string,
  user: string,
  model: "flash" | "pro",
  invoke: SystemInvoke = realSystemInvoke,
  opts?: SystemCallOptions,
): Promise<GeminiResult & { keyUsed: GeminiKeyUsed }> {
  const { value, keyUsed } = await callWithKeyFailover(
    (key) => (opts ? invoke(key, system, user, model, opts) : invoke(key, system, user, model)),
    `analysis:${model}`,
  );
  return { ...value, keyUsed };
}

export interface VisionResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

/** One vision invocation against ONE key. Injectable so tests never call the
 *  live API. Includes the same-key transient backoff loop. */
export type VisionInvoke = (
  key: string,
  system: string,
  imageBytes: Uint8Array,
  mimeType: string,
  model: "flash" | "pro",
) => Promise<VisionResult>;

const realVisionInvoke: VisionInvoke = async (key, system, imageBytes, mimeType, model) => {
  const genAI = new GoogleGenerativeAI(key);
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
      const client = genAI.getGenerativeModel({
        model: MODEL_IDS[model],
        systemInstruction: system,
        generationConfig: { responseMimeType: "application/json" },
      });
      const result = await client.generateContent(parts);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        // Thinking tokens are billed as output, so count them too.
        tokensOut: (usage?.candidatesTokenCount ?? 0) + ((usage as { thoughtsTokenCount?: number } | undefined)?.thoughtsTokenCount ?? 0),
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
};

/**
 * Vision call — used ONLY to TRANSCRIBE the numbers off a photographed report
 * (never to interpret them). Sends the image inline with a transcription-only
 * system instruction and forces a JSON response. Uses the SAME key pair and the
 * SAME model aliases as the analysis path, and fails over to the fallback key on
 * a transport failure (in addition to the caller's flash → pro model failover).
 * Never logs the key, the image, or the response.
 *
 * IMPORTANT: this is the ONE call that legitimately receives PII (the image can
 * contain a name/phone/doctor). Its output is a structured transcription; the
 * downstream analysis call (call 2) never sees the image or the name.
 *
 * `invoke` is injectable ONLY for tests (default hits the live SDK).
 */
export async function callGeminiVision(
  system: string,
  imageBytes: Uint8Array,
  mimeType: string,
  model: "flash" | "pro",
  invoke: VisionInvoke = realVisionInvoke,
): Promise<VisionResult> {
  const { value } = await callWithKeyFailover(
    (key) => invoke(key, system, imageBytes, mimeType, model),
    `vision:${model}`,
  );
  return value;
}

/**
 * Prose chat call WITH token usage (the health AGENT). Like callGeminiText — flash,
 * no JSON constraint, key failover — but returns usageMetadata so the route can
 * log per-message token cost (AGENT 5.4). `invoke` is injectable for tests.
 */
export async function callGeminiChat(
  system: string,
  user: string,
  invoke?: (key: string, system: string, user: string) => Promise<GeminiResult>,
): Promise<GeminiResult & { keyUsed: GeminiKeyUsed }> {
  const runner =
    invoke ??
    (async (key: string, sys: string, usr: string): Promise<GeminiResult> => {
      const genAI = new GoogleGenerativeAI(key);
      const client = genAI.getGenerativeModel({ model: MODEL_IDS.flash, systemInstruction: sys });
      const result = await client.generateContent(usr);
      const usage = result.response.usageMetadata;
      return {
        text: result.response.text(),
        tokensIn: usage?.promptTokenCount ?? 0,
        // Thinking tokens are billed as output, so count them too.
        tokensOut: (usage?.candidatesTokenCount ?? 0) + ((usage as { thoughtsTokenCount?: number } | undefined)?.thoughtsTokenCount ?? 0),
      };
    });
  const { value, keyUsed } = await callWithKeyFailover(
    (key) => runner(key, system, user),
    "agent:flash",
  );
  return { ...value, keyUsed };
}

/**
 * Plain-text call (no JSON constraint) used by the bounded assistant, which
 * returns prose, not structured analysis. Single attempt per key; fails over to
 * the fallback key on a transport failure. Never logs content.
 */
export async function callGeminiText(system: string, user: string): Promise<string> {
  const { value } = await callWithKeyFailover(async (key) => {
    const genAI = new GoogleGenerativeAI(key);
    const client = genAI.getGenerativeModel({
      model: MODEL_IDS.flash,
      systemInstruction: system,
    });
    const result = await client.generateContent(user);
    return result.response.text();
  }, "assistant:flash");
  return value;
}
