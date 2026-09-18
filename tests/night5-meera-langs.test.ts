/**
 * tests/night5-meera-langs.test.ts — NIGHT5 Task 23. Meera responds in Telugu,
 * Tamil and Kannada (extending the Night-4 Hindi pattern), on both surfaces
 * (assistant withLangNote + agent runAgentTurn). Unsupported languages fall back to
 * English. Since the T2 checkers are English-pattern-based, the native fallback
 * lines are checked manually to carry no diagnosis.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { withLangNote, meeraResponseNote } from "@/lib/ai/assistant";
import { runAgentTurn, AGENT_SYSTEM_PROMPT, type AgentContext } from "@/lib/ai/agent";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const SCRIPTS = {
  te: /[ఀ-౿]/, // Telugu
  ta: /[஀-௿]/, // Tamil
  kn: /[ಀ-೿]/, // Kannada
} as const;

const ctx: AgentContext = {
  profile: { ageBand: "35-44", sex: "F" },
  report: { label: "Apollo · 2 Sep 2026" },
  patternSummary: "Most results are within range.",
  parameters: [{ name: "TSH", value: 6.2, unit: "µIU/mL", refLow: 0.4, refHigh: 4.0, flag: "high", oneLiner: "A pituitary signal.", slug: "tsh" }],
};

describe("NIGHT5 Task 23 — Meera in Telugu / Tamil / Kannada", () => {
  it("POSITIVE: withLangNote instructs a full response in each language, in-script", () => {
    for (const [code, re] of Object.entries(SCRIPTS)) {
      const note = withLangNote("You re-explain ONE lab result.", code);
      const label = { te: "Telugu", ta: "Tamil", kn: "Kannada" }[code]!;
      expect(note, code).toContain(`Respond entirely in ${label}`);
      expect(re.test(note), `${code} native fallback present`).toBe(true);
    }
  });

  it("POSITIVE: the agent is called with the response-language note; an in-script reply passes through", async () => {
    let sawSystem = "";
    const reply = "మీ TSH మీ ల్యాబ్ పరిధి కంటే కొంచెం ఎక్కువగా ఉంది. దయచేసి మీ వైద్యుడిని సంప్రదించండి.";
    const r = await runAgentTurn(ctx, [], "నా TSH అంటే ఏమిటి?", async (system) => { sawSystem = system; return reply; }, "te");
    expect(sawSystem).toContain("Respond entirely in Telugu");
    expect(sawSystem).toContain("Never diagnose"); // fixed LIMITS remain
    expect(r.refused).toBe(false);
    expect(SCRIPTS.te.test(r.message)).toBe(true);
  });

  it("EDGE: an unsupported language falls back to English (no response-note, no crash)", async () => {
    // NIGHT6 — Malayalam became a response language; French stays unsupported.
    expect(meeraResponseNote("fr")).toBeNull();
    expect(meeraResponseNote("zz")).toBeNull();
    let sawSystem = "";
    const r = await runAgentTurn(ctx, [], "hello", async (system) => { sawSystem = system; return "A calm English answer."; }, "fr");
    expect(sawSystem).toBe(AGENT_SYSTEM_PROMPT);
    expect(r.refused).toBe(false);
  });

  it("NEGATIVE (T2): each response note is diagnostic- and prediction-clean (English regex + manual native scan)", () => {
    for (const code of ["te", "ta", "kn"]) {
      const note = meeraResponseNote(code)!;
      expect(diagnosticInferenceViolations(note), code).toHaveLength(0);
      expect(predictionViolations(note), code).toHaveLength(0);
      // Manual: the native fallback lines are "not available" sentences — no verdict.
      expect(note).toContain("Never state a diagnosis in any");
    }
  });
});
