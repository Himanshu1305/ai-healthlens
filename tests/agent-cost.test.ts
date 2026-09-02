/**
 * tests/agent-cost.test.ts — AGENT Phase 5: cost + rate controls.
 *
 * Measured cost (worst case: 40 parameters + 10 exchanges): 2712 tokens in / 98
 * out on gemini-flash → ~$0.00023 per message, ~$0.0047 per 20-message session —
 * far below the ₹199 subscription, and far under flash's 1M-token input limit.
 * These tests lock the cap, the length guards, the sliding window, and that the
 * cap is enforced from a SERVER count (not client-controlled history).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildUserPrompt, AGENT_MESSAGE_CAP, AGENT_SYSTEM_PROMPT, type AgentContext, type AgentTurn } from "@/lib/ai/agent";

const root = fileURLToPath(new URL("..", import.meta.url));
const route = readFileSync(join(root, "app/api/agent/route.ts"), "utf8");

const bigCtx: AgentContext = {
  profile: { ageBand: "35-44", sex: "M" },
  report: { label: "MedPlus · 27 Aug 2026" },
  patternSummary: "Most results within range; a few need attention.",
  parameters: Array.from({ length: 40 }, (_, i) => ({
    name: `Parameter ${i}`, value: i + 1, unit: "mg/dL", refLow: 1, refHigh: 100,
    flag: i % 3 ? "normal" : "high", oneLiner: "A lab value reflecting some aspect of health.", slug: i % 2 ? `slug-${i}` : null,
  })),
};

describe("AGENT cost — the rate cap (A5)", () => {
  it("the cap is 10 messages per day (OVERNIGHT decision — not per session/report)", () => {
    expect(AGENT_MESSAGE_CAP).toBe(10);
  });
  it("the cap is enforced from a SERVER count in audit_log, not client history", () => {
    expect(route).toMatch(/from\("audit_log"\)[\s\S]*?action", "agent_message"/);
    expect(route).toMatch(/if \(used >= AGENT_MESSAGE_CAP\)/);
    // The count is scoped per user + UTC-day (across all reports, bypass-proof).
    expect(route).toMatch(/gte\("created_at", startOfUtcDayISO\(\)\)/);
  });
  it("gemini FLASH is used (not pro) and the token cost is logged per request (5.3/5.4)", () => {
    const gem = readFileSync(join(root, "lib/ai/providers/gemini.ts"), "utf8");
    expect(gem).toMatch(/callGeminiChat[\s\S]*?MODEL_IDS\.flash/);
    expect(route).toMatch(/\[agent\] tokens in=/);
  });
});

describe("AGENT cost — context-size management (5.2)", () => {
  it("the sliding window keeps only the last 10 exchanges; older chat is dropped", () => {
    const history: AgentTurn[] = Array.from({ length: 40 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as AgentTurn["role"], content: `turn ${i}`,
    }));
    const prompt = buildUserPrompt(bigCtx, history, "now");
    expect(prompt).not.toContain("turn 0");
    expect(prompt).not.toContain("turn 19");
    expect(prompt).toContain("turn 39");
  });
  it("the FULL report grounding is ALWAYS included, regardless of history length", () => {
    // Even with a huge history, every parameter (the grounding) stays in the prompt.
    const history: AgentTurn[] = Array.from({ length: 100 }, (_, i) => ({ role: "user" as const, content: `t${i}` }));
    const prompt = buildUserPrompt(bigCtx, history, "now");
    expect(prompt).toContain("Parameter 0");
    expect(prompt).toContain("Parameter 39");
  });
  it("a 40-parameter context + 10 turns stays comfortably within the model limit", () => {
    const history: AgentTurn[] = Array.from({ length: 20 }, (_, i) => ({ role: (i % 2 ? "assistant" : "user") as AgentTurn["role"], content: "a typical exchange of conversation content" }));
    const prompt = buildUserPrompt(bigCtx, history, "what should I eat?");
    // ~4 chars/token; measured real usage was 2712 tokens — assert a wide margin.
    expect(prompt.length / 4).toBeLessThan(100_000);
    // The system prompt is separate and always present (never dropped by the window).
    expect(AGENT_SYSTEM_PROMPT).toContain("YOUR LIMITS");
  });
});

describe("AGENT cost — negative (no runaway input)", () => {
  it("the route caps the user message length (800 chars) so it can't bloat context", () => {
    expect(route).toMatch(/String\(body\.message \?\? ""\)\.slice\(0, 800\)/);
  });
  it("the route trims client-supplied history before use", () => {
    expect(route).toMatch(/\.slice\(-20\)/);
  });
});
