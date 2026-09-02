/**
 * tests/agent-route.test.ts — AGENT Phase 1: the route gates. 401 unauthenticated,
 * 403 free user (A6), 403 not-owner, 400 bad body, the server-side rate cap, and a
 * positive Pro turn. Deps are mocked so no live model is called.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

let mockUser: { id: string } | null = { id: "u1" };
let mockAssistant = true;
let mockCount = 0;
let mockCtx: { ok: boolean; status?: number; context: unknown } = {
  ok: true,
  context: { profile: { ageBand: null, sex: null }, report: { label: "MedPlus · 1 Jan" }, patternSummary: null, parameters: [] },
};

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: mockUser } }) } }),
  createServiceClient: () => ({
    from: () => ({
      // The daily cap counts per user + UTC-day across ALL reports (no per-report
      // filter): select → eq(user) → eq(action) → gte(created_at).
      select: () => ({ eq: () => ({ eq: () => ({ gte: async () => ({ count: mockCount }) }) }) }),
      insert: async () => ({ error: null }),
    }),
  }),
}));
vi.mock("@/lib/plans/current", () => ({
  getUserEntitlements: async () => ({ assistant: mockAssistant }),
}));
vi.mock("@/lib/ai/agent-context", () => ({
  loadAgentContext: async () => mockCtx,
}));
vi.mock("@/lib/ai/providers/gemini", () => ({
  callGeminiChat: async () => ({ text: "Oats can help your HDL.", tokensIn: 100, tokensOut: 40, keyUsed: "primary" }),
}));

import { POST } from "@/app/api/agent/route";

function req(body: unknown): Request {
  return new Request("http://localhost/api/agent", { method: "POST", body: JSON.stringify(body) });
}

beforeEach(() => {
  mockUser = { id: "u1" };
  mockAssistant = true;
  mockCount = 0;
  mockCtx = { ok: true, context: { profile: { ageBand: null, sex: null }, report: { label: "MedPlus · 1 Jan" }, patternSummary: null, parameters: [] } };
});

describe("AGENT route — gates", () => {
  it("401 when unauthenticated", async () => {
    mockUser = null;
    expect((await POST(req({ reportId: "r1", message: "hi" }))).status).toBe(401);
  });
  it("403 for a FREE user (A6) — before any model call", async () => {
    mockAssistant = false;
    const res = await POST(req({ reportId: "r1", message: "hi" }));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("pro_required");
  });
  it("400 with no reportId or no message", async () => {
    expect((await POST(req({ message: "hi" }))).status).toBe(400);
    expect((await POST(req({ reportId: "r1", message: "   " }))).status).toBe(400);
  });
  it("403 for a report the user does not own", async () => {
    mockCtx = { ok: false, status: 403, context: null };
    expect((await POST(req({ reportId: "r1", message: "hi" }))).status).toBe(403);
  });
  it("404 for a missing report", async () => {
    mockCtx = { ok: false, status: 404, context: null };
    expect((await POST(req({ reportId: "gone", message: "hi" }))).status).toBe(404);
  });
});

describe("AGENT route — rate cap (A5 / 5.2)", () => {
  it("the 11th message (count already 10) is capped, not answered by the model", async () => {
    mockCount = 10;
    const res = await POST(req({ reportId: "r1", message: "another question" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.capped).toBe(true);
    expect(body.remaining).toBe(0);
    expect(body.message).toMatch(/today|save/i);
  });
  it("under the cap, the turn is answered and remaining decrements", async () => {
    mockCount = 4;
    const body = await (await POST(req({ reportId: "r1", message: "what helps HDL?" }))).json();
    expect(body.message).toContain("Oats");
    expect(body.remaining).toBe(10 - 4 - 1);
  });
});

describe("AGENT route — positive", () => {
  it("a Pro user with a report gets a non-empty response", async () => {
    const body = await (await POST(req({ reportId: "r1", message: "hi", history: [{ role: "user", content: "prev" }] }))).json();
    expect(typeof body.message).toBe("string");
    expect(body.message.length).toBeGreaterThan(0);
    expect(body.refused).toBe(false);
  });
});
