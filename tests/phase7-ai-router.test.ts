import { describe, it, expect, vi } from "vitest";
import { routeModel } from "@/lib/ai/router";
import { callOpenAI } from "@/lib/ai/providers/openai";
import { callGemini } from "@/lib/ai/providers/gemini";

// Guard: CI dummy key ("AIza-test-…") must not trigger live Gemini calls.
const isRealKey = (k: string | undefined) => !!k && !k.startsWith("AIza-test-");
const hasGemini = isRealKey(process.env.GEMINI_API_KEY);

describe("routeModel — positive", () => {
  it("high confidence → gemini-flash", () => {
    expect(routeModel(0.9, []).model).toBe("gemini-flash");
  });
  it("0.7 is not below threshold → gemini-flash", () => {
    expect(routeModel(0.7, []).model).toBe("gemini-flash");
  });
  it("low confidence → gemini-pro", () => {
    expect(routeModel(0.5, []).model).toBe("gemini-pro");
  });
  it("flash failed → gemini-pro", () => {
    expect(routeModel(0.9, ["gemini-flash"]).model).toBe("gemini-pro");
  });
  it("both gemini failed → openai-mini", () => {
    expect(routeModel(0.9, ["gemini-flash", "gemini-pro"]).model).toBe("openai-mini");
  });
});

describe("routeModel — negative", () => {
  it("all three failed → throws all-models-exhausted", () => {
    expect(() => routeModel(0.9, ["gemini-flash", "gemini-pro", "openai-mini"])).toThrow(
      "all-models-exhausted",
    );
  });
  it("OpenAI provider with missing key throws (not silent)", async () => {
    const saved = process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(callOpenAI("hi")).rejects.toThrow(/not configured/i);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
    if (saved) process.env.OPENAI_API_KEY = saved;
  });
});

describe("routeModel — edge", () => {
  it("NaN / negative / zero treated as low confidence → gemini-pro", () => {
    expect(routeModel(Number.NaN, []).model).toBe("gemini-pro");
    expect(routeModel(-1, []).model).toBe("gemini-pro");
    expect(routeModel(0, []).model).toBe("gemini-pro");
  });
  it("1 → gemini-flash", () => {
    expect(routeModel(1, []).model).toBe("gemini-flash");
  });
  it("just below threshold → gemini-pro; just above → gemini-flash", () => {
    expect(routeModel(0.6999, []).model).toBe("gemini-pro");
    expect(routeModel(0.7001, []).model).toBe("gemini-flash");
  });
});

describe.runIf(hasGemini)("Gemini connectivity (live)", () => {
  it("returns READY and never logs the API key", async () => {
    const logs: string[] = [];
    const spies = (["log", "warn", "error", "info"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation((...a: unknown[]) => {
        logs.push(a.map(String).join(" "));
      }),
    );
    try {
      const res = await callGemini("Respond with only the word READY", "flash");
      expect(res.toUpperCase()).toContain("READY");
    } finally {
      spies.forEach((s) => s.mockRestore());
    }
    const key = process.env.GEMINI_API_KEY!;
    expect(logs.some((l) => l.includes(key))).toBe(false);
  });
});
