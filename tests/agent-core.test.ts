/**
 * tests/agent-core.test.ts — AGENT Phase 1: the pure agent core + the PII-stripped
 * context builder. The guardrail scan, the sliding window, the warm declines, and
 * — critically — that a patient name NEVER enters the context sent to the model (A1).
 */
import { describe, it, expect } from "vitest";
import {
  runAgentTurn,
  guardrailDecline,
  buildContextBlock,
  buildUserPrompt,
  agentOpeningMessage,
  AGENT_SYSTEM_PROMPT,
  AGENT_MEDICATION_DECLINE,
  AGENT_DIAGNOSIS_DECLINE,
  type AgentContext,
  type AgentTurn,
} from "@/lib/ai/agent";
import { loadAgentContext } from "@/lib/ai/agent-context";

const ctx: AgentContext = {
  profile: { ageBand: "35-44", sex: "M" },
  report: { label: "MedPlus · 27 Aug 2026" },
  patternSummary: "Most of your results are within range.",
  parameters: [
    { name: "HDL Cholesterol", value: 42, unit: "mg/dL", refLow: 40, refHigh: 60, flag: "normal", oneLiner: "HDL helps clear fats.", slug: "hdl-cholesterol" },
    { name: "Hemoglobin", value: 13.1, unit: "g/dL", refLow: 13, refHigh: 17, flag: "borderline_low", oneLiner: "Carries oxygen.", slug: null },
  ],
};

describe("AGENT core — the system prompt is verbatim + the opening references the report", () => {
  it("the system prompt carries the absolute limits", () => {
    expect(AGENT_SYSTEM_PROMPT).toContain("Never diagnose");
    expect(AGENT_SYSTEM_PROMPT).toContain("Never name, recommend or discuss any medication");
    expect(AGENT_SYSTEM_PROMPT).toContain("Never fabricate a value");
    expect(AGENT_SYSTEM_PROMPT).toContain("Never use the patient's name");
    expect(AGENT_SYSTEM_PROMPT).toContain("readmyreport.com/parameters/[slug]");
  });
  it("the opening message references the actual report, not a generic greeting", () => {
    expect(agentOpeningMessage(ctx)).toContain("MedPlus · 27 Aug 2026");
  });
});

describe("AGENT core — the context block is grounded and PII-free", () => {
  const block = buildContextBlock(ctx);
  it("includes every value, unit, range, flag and page slug", () => {
    expect(block).toContain("HDL Cholesterol: 42 mg/dL (range 40-60, flag: normal)");
    expect(block).toContain("readmyreport.com/parameters/hdl-cholesterol");
    expect(block).toContain("Hemoglobin: 13.1 g/dL (range 13-17, flag: borderline_low)");
    expect(block).toContain("no page"); // Hemoglobin has no slug
    expect(block).toContain("age band 35-44");
  });
  it("the sliding window keeps only the last 10 exchanges", () => {
    const history: AgentTurn[] = Array.from({ length: 30 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as AgentTurn["role"],
      content: `turn ${i}`,
    }));
    const prompt = buildUserPrompt(ctx, history, "new question");
    expect(prompt).not.toContain("turn 0");
    expect(prompt).toContain("turn 29");
    expect(prompt).toContain("new question");
  });
});

describe("AGENT core — the guardrail backstop (G1/G2/G4)", () => {
  it("a medication/dose response is replaced with the warm decline", () => {
    expect(guardrailDecline("You should take 500 mg of metformin daily.")).toBe(AGENT_MEDICATION_DECLINE);
    expect(guardrailDecline("Take 2000 IU of vitamin D.")).toBe(AGENT_MEDICATION_DECLINE);
  });
  it("a diagnosis response is replaced with the diagnosis decline", () => {
    expect(guardrailDecline("This means you have diabetes.")).toBe(AGENT_DIAGNOSIS_DECLINE);
  });
  it("a clean diet/lifestyle answer passes through", () => {
    expect(guardrailDecline("Foods rich in soluble fibre like oats can support healthy cholesterol.")).toBeNull();
  });

  it("runAgentTurn substitutes a decline when the model violates (after retry)", async () => {
    const bad = async () => "Take 500 mg metformin.";
    const r = await runAgentTurn(ctx, [], "should I take metformin?", bad);
    expect(r.refused).toBe(true);
    expect(r.message).toBe(AGENT_MEDICATION_DECLINE);
    expect(r.message.toLowerCase()).not.toContain("metformin");
  });
  it("runAgentTurn returns a clean model answer unchanged", async () => {
    const good = async () => "Oats and olive oil can help support your HDL.";
    const r = await runAgentTurn(ctx, [], "what helps HDL?", good);
    expect(r.refused).toBe(false);
    expect(r.message).toContain("Oats");
  });
  it("a model transport failure returns a calm safe fallback, never an error", async () => {
    const boom = async () => { throw new Error("503 unavailable"); };
    const r = await runAgentTurn(ctx, [], "hi", boom);
    expect(r.usedModel).toBe(false);
    expect(r.message).toMatch(/trouble reaching|try again/i);
  });
});

// ---- loadAgentContext: PII discipline (A1) ----
function fakeSupabase(state: {
  report: Record<string, unknown> | null;
  params?: Record<string, unknown>[];
  dict?: Record<string, unknown>[];
  analysis?: Record<string, unknown> | null;
}) {
  class Q {
    filters: [string, unknown][] = [];
    _single = false;
    constructor(public table: string) {}
    select() { return this; }
    eq(k: string, v: unknown) { this.filters.push([k, v]); return this; }
    in() { return this; }
    order() { return this; }
    limit() { return this; }
    maybeSingle() { this._single = true; return this; }
    then(resolve: (r: unknown) => void) {
      if (this.table === "reports") return resolve({ data: state.report, error: null });
      if (this.table === "report_parameters") return resolve({ data: state.params ?? [], error: null });
      if (this.table === "parameters") return resolve({ data: state.dict ?? [], error: null });
      if (this.table === "analyses") return resolve({ data: state.analysis ?? null, error: null });
      return resolve({ data: null, error: null });
    }
  }
  return { from: (t: string) => new Q(t) } as never;
}

describe("AGENT context — never carries the patient name (A1 / G5)", () => {
  it("a report with an extracted patient_name yields a context WITHOUT it", async () => {
    const svc = fakeSupabase({
      report: { id: "r1", owner_id: "u1", status: "complete", lab_name: "MedPlus", report_date: "2026-08-27", age_band: "35-44", sex: "M", patient_name: "HIMANSHU DIXIT" },
      params: [{ parameter_id: "p1", canonical_value: 42, value: 42, unit: "mg/dL", ref_low: 40, ref_high: 60, flag: "normal" }],
      dict: [{ id: "p1", canonical_name: "HDL Cholesterol", display_name: "HDL Cholesterol" }],
      analysis: { output: { reportSummary: "Your results look steady." } },
    });
    const res = await loadAgentContext(svc, "u1", "r1");
    expect(res.ok).toBe(true);
    const json = JSON.stringify(res.context);
    expect(json).not.toMatch(/HIMANSHU/i); // the name never enters the context
    expect(json).toContain("HDL Cholesterol");
    expect(res.context!.report.label).toContain("MedPlus");
    expect(res.context!.patternSummary).toContain("steady");
  });

  it("a report the user does NOT own returns 403 (owner-scoped)", async () => {
    const svc = fakeSupabase({ report: { id: "r1", owner_id: "someone-else", status: "complete", lab_name: "X", report_date: null, age_band: null, sex: null } });
    const res = await loadAgentContext(svc, "u1", "r1");
    expect(res.ok).toBe(false);
    expect(res.status).toBe(403);
  });

  it("a missing report returns 404", async () => {
    const svc = fakeSupabase({ report: null });
    const res = await loadAgentContext(svc, "u1", "missing");
    expect(res.status).toBe(404);
  });

  it("a report with zero parameters still builds a graceful context", async () => {
    const svc = fakeSupabase({ report: { id: "r1", owner_id: "u1", status: "complete", lab_name: "MedPlus", report_date: "2026-08-27", age_band: null, sex: null }, params: [] });
    const res = await loadAgentContext(svc, "u1", "r1");
    expect(res.ok).toBe(true);
    expect(res.context!.parameters).toHaveLength(0);
  });
});
