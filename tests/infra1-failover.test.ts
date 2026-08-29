import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  isTransportFailure,
  callWithKeyFailover,
  callGeminiWithSystem,
  type SystemInvoke,
  type GeminiKeyUsed,
} from "@/lib/ai/providers/gemini";
import { directionFor } from "@/content/parameters/directions";
import {
  analyzeReport,
  AnalysisFailedError,
  type CallModel,
} from "@/lib/ai/index";
import type { ParameterMatch, Flag } from "@/lib/types";
import type { SanitizeInput } from "@/lib/pipeline/pii-strip";

// ── env: both keys present on separate (simulated) projects ──────────────────
const PRIMARY = "primary-key-xxx";
const FALLBACK = "fallback-key-yyy";
let savedPrimary: string | undefined;
let savedFallback: string | undefined;

beforeEach(() => {
  savedPrimary = process.env.GEMINI_API_KEY;
  savedFallback = process.env.GEMINI_API_KEY_FALLBACK;
  process.env.GEMINI_API_KEY = PRIMARY;
  process.env.GEMINI_API_KEY_FALLBACK = FALLBACK;
});
afterEach(() => {
  if (savedPrimary === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = savedPrimary;
  if (savedFallback === undefined) delete process.env.GEMINI_API_KEY_FALLBACK;
  else process.env.GEMINI_API_KEY_FALLBACK = savedFallback;
  vi.restoreAllMocks();
});

// A transport error (quota) on the primary, success on the fallback.
const quotaError = new Error("[429] Resource has been exhausted (quota).");

// ─────────────────────────────────────────────────────────────────────────────
describe("isTransportFailure — a DIFFERENT key could plausibly fix it", () => {
  it("classifies quota / auth / 5xx / timeout as transport failures", () => {
    for (const m of [
      "[429] Resource has been exhausted (quota).",
      "429 rate limit exceeded",
      "[401] API key not valid. Please pass a valid API key.",
      "403 PERMISSION_DENIED",
      "[500] Internal error encountered.",
      "503 Service Unavailable",
      "The model is overloaded. Please try again later.",
      "request timed out after 60000ms",
      "deadline exceeded",
      "fetch failed: ECONNRESET",
    ]) {
      expect(isTransportFailure(new Error(m)), m).toBe(true);
    }
  });

  it("does NOT classify a malformed-request or content problem as transport (no failover)", () => {
    for (const m of [
      "[400] Invalid JSON payload received.",
      "validation failed: invented_parameter:MadeUpMarker",
      "banned_diagnosis",
      "urgent_mismatch",
      "sentence_too_long",
    ]) {
      expect(isTransportFailure(new Error(m)), m).toBe(false);
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("callWithKeyFailover — primary→fallback on transport failure only", () => {
  it("POSITIVE: a quota error on the primary triggers exactly ONE retry on the fallback", async () => {
    const seen: GeminiKeyUsed[] = [];
    const attempt = vi.fn(async (key: string, which: GeminiKeyUsed) => {
      seen.push(which);
      if (which === "primary") throw quotaError;
      return `served-by-${key}`;
    });
    const { value, keyUsed } = await callWithKeyFailover(attempt, "test");
    expect(keyUsed).toBe("fallback");
    expect(value).toBe(`served-by-${FALLBACK}`);
    expect(attempt).toHaveBeenCalledTimes(2);
    // The fallback is NEVER tried before the primary.
    expect(seen).toEqual(["primary", "fallback"]);
  });

  it("POSITIVE: primary success does not touch the fallback", async () => {
    const attempt = vi.fn(async (key: string) => `served-by-${key}`);
    const { value, keyUsed } = await callWithKeyFailover(attempt, "test");
    expect(keyUsed).toBe("primary");
    expect(value).toBe(`served-by-${PRIMARY}`);
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it("NEGATIVE: a validation-style (non-transport) primary error does NOT fail over — one call", async () => {
    const attempt = vi.fn(async (_key: string, which: GeminiKeyUsed) => {
      if (which === "primary") throw new Error("banned_diagnosis"); // model responded, output wrong
      return "should-not-run";
    });
    await expect(callWithKeyFailover(attempt, "test")).rejects.toThrow(/banned_diagnosis/);
    expect(attempt).toHaveBeenCalledTimes(1); // fallback never attempted
  });

  it("NEGATIVE: a transport-OK success is a single call (the model responded; no failover)", async () => {
    // Models "the model responded (transport ok); output later judged invalid
    // upstream" — the failover layer itself makes exactly ONE call.
    const attempt = vi.fn(async (key: string) => ({ text: "bad-output", key }));
    const { keyUsed } = await callWithKeyFailover(attempt, "test");
    expect(keyUsed).toBe("primary");
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it("EDGE: a primary TIMEOUT is treated as transport and triggers failover", async () => {
    const attempt = vi.fn(async (key: string, which: GeminiKeyUsed) => {
      if (which === "primary") throw new Error("request timed out (deadline exceeded)");
      return `served-by-${key}`;
    });
    const { keyUsed } = await callWithKeyFailover(attempt, "test");
    expect(keyUsed).toBe("fallback");
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it("EDGE: BOTH keys failing propagates the error with EXACTLY one fallback attempt (no infinite retry)", async () => {
    const attempt = vi.fn(async (_key: string, which: GeminiKeyUsed) => {
      throw new Error(which === "primary" ? "429 quota" : "503 fallback down too");
    });
    await expect(callWithKeyFailover(attempt, "test")).rejects.toThrow(/fallback down too/);
    expect(attempt).toHaveBeenCalledTimes(2); // primary once, fallback once, then STOP
  });

  it("EDGE: with NO fallback key configured, the primary transport error propagates (no failover)", async () => {
    delete process.env.GEMINI_API_KEY_FALLBACK;
    const attempt = vi.fn(async () => {
      throw quotaError;
    });
    await expect(callWithKeyFailover(attempt, "test")).rejects.toThrow(/quota/);
    expect(attempt).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
describe("callGeminiWithSystem — records which key served the request", () => {
  it("POSITIVE: a quota error on the primary key fails over to the fallback and reports keyUsed", async () => {
    const invoke: SystemInvoke = vi.fn(async (key) => {
      if (key === PRIMARY) throw quotaError;
      return { text: '{"ok":true}', tokensIn: 10, tokensOut: 5 };
    });
    const r = await callGeminiWithSystem("sys", "user", "flash", invoke);
    expect(r.keyUsed).toBe("fallback");
    expect(r.text).toBe('{"ok":true}');
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("POSITIVE: a healthy primary reports keyUsed 'primary' and never calls the fallback", async () => {
    const invoke: SystemInvoke = vi.fn(async () => ({ text: "{}", tokensIn: 1, tokensOut: 1 }));
    const r = await callGeminiWithSystem("sys", "user", "flash", invoke);
    expect(r.keyUsed).toBe("primary");
    expect(invoke).toHaveBeenCalledTimes(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// analyzeReport surfaces gemini_key_used, and a both-keys/all-models failure
// falls into the EXISTING failed path — not a new status.
const CTX: SanitizeInput = { reportType: "blood", sex: "male", yearOfBirth: 1990, referenceYear: 2026 };

function match(canonicalName: string, flag: Flag): ParameterMatch {
  return {
    rawName: canonicalName,
    rawValue: "14",
    unit: "g/dL",
    printedRangeLow: 0,
    printedRangeHigh: 100,
    confidence: 0.9,
    sourceLocation: "t",
    qualityFlags: [],
    parameterId: "p-" + canonicalName,
    canonicalName,
    category: null,
    canonicalUnit: "g/dL",
    conversionFactor: null,
    canonicalValue: 14,
    refLow: 13,
    refHigh: 17,
    criticalLow: null,
    criticalHigh: null,
    refSource: "printed_range",
    flag,
    matchMethod: "exact",
  };
}

function validResponse(names: string[]): string {
  return JSON.stringify({
    summary: "Your results look mostly reassuring. A couple are worth a calm chat with your doctor.",
    reportSummary: "Here is a calm reading of your report, in plain words.",
    urgentCare: false,
    parameters: names.map((n) => ({
      canonicalName: n,
      inPlainWords: "This is a simple measure of something in your blood.",
      whatItMeasures: "It reflects something measured in your blood.",
      whatYourValueMeans: "Your value sits in a reasonable band given the printed range.",
      direction: directionFor(n),
      lifestyle: { diet: ["balanced meals"], exercise: ["daily walk"], sleep: ["7-8 hours"], other: [] },
    })),
    overallLifestyle: { diet: ["more vegetables"], exercise: ["30 minutes"], sleep: ["a consistent schedule"] },
    questionGroups: [
      { group: "about_this_result", questions: ["What do these results mean for me specifically?"] },
      { group: "what_to_do_next", questions: ["Is there anything you would suggest I change?"] },
    ],
  });
}

describe("analyzeReport — gemini_key_used is recorded", () => {
  const matches = [match("Hemoglobin", "normal")];

  it("POSITIVE: a fallback-served call is recorded as gemini_key_used='fallback'", async () => {
    const callModel: CallModel = vi.fn(async () => ({
      text: validResponse(["Hemoglobin"]),
      tokensIn: 120,
      tokensOut: 60,
      keyUsed: "fallback" as const,
    }));
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel });
    expect(res.meta.gemini_key_used).toBe("fallback");
  });

  it("a primary-served call is recorded as gemini_key_used='primary'", async () => {
    const callModel: CallModel = vi.fn(async () => ({
      text: validResponse(["Hemoglobin"]),
      tokensIn: 120,
      tokensOut: 60,
      keyUsed: "primary" as const,
    }));
    const res = await analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel });
    expect(res.meta.gemini_key_used).toBe("primary");
  });

  it("NEGATIVE: a failure on both keys / all models yields the EXISTING failed path (AnalysisFailedError), not a new status", async () => {
    const callModel: CallModel = vi.fn(async () => {
      throw new Error("gemini-flash failed: 429 quota (both keys down)");
    });
    await expect(
      analyzeReport(matches, CTX, 0.9, "GLOBAL", { callModel }),
    ).rejects.toBeInstanceOf(AnalysisFailedError);
    // flash → pro → openai are each attempted once (existing escalation), then fail.
    expect(callModel).toHaveBeenCalledTimes(3);
  });
});
