/**
 * lib/ai/providers/openai.ts — OpenAI fallback provider (fetch-based; no SDK).
 * NEVER logs the API key.
 * TODO: add OPENAI_API_KEY to .dev.vars when available.
 */
const MODEL = "gpt-4o-mini";
const RETRIABLE = new Set([429, 500, 503]);
const BACKOFF_MS = [1000, 2000];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function callOpenAI(prompt: string): Promise<string> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    // Expected during development — warn (not error) and throw so the router
    // can fall through.
    console.warn("[openai] OPENAI_API_KEY not set — provider unavailable");
    throw new Error(
      "OpenAI not configured — add OPENAI_API_KEY to .dev.vars",
    );
  }

  let lastErr: unknown;
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      if (!res.ok) {
        if (attempt < BACKOFF_MS.length && RETRIABLE.has(res.status)) {
          console.warn(`[openai] retry ${attempt + 1} (status ${res.status})`);
          await sleep(BACKOFF_MS[attempt]);
          continue;
        }
        throw new Error(`openai-mini failed: status ${res.status}`);
      }
      const data = await res.json();
      return data.choices?.[0]?.message?.content ?? "";
    } catch (err) {
      lastErr = err;
      if (attempt >= BACKOFF_MS.length) break;
      await sleep(BACKOFF_MS[attempt]);
    }
  }
  throw new Error(
    `openai-mini failed: ${(lastErr as Error)?.message ?? "unknown error"}`,
  );
}
