/**
 * tests/night4-meera-hindi.test.ts — NIGHT4 Group B. When the reader's language
 * preference is Hindi (rmr_lang_pref = "hi"), Meera responds in Hindi — across both
 * surfaces: the grounded results assistant (withLangNote) and the Pro health agent
 * (runAgentTurn). English / unset / unsupported preferences fall back to English
 * with zero change from prior behaviour. The Hindi instruction carries a
 * Hindi-specific safety guardrail and is itself T2-clean.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { withLangNote, HINDI_MEERA_NOTE } from "@/lib/ai/assistant";
import { runAgentTurn, AGENT_SYSTEM_PROMPT, type AgentContext } from "@/lib/ai/agent";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const DEVANAGARI = /[ऀ-ॿ]/;

const ctx: AgentContext = {
  profile: { ageBand: "35-44", sex: "F" },
  report: { label: "Apollo · 2 Sep 2026" },
  patternSummary: "Most of your results are within range.",
  parameters: [
    { name: "TSH", value: 6.2, unit: "µIU/mL", refLow: 0.4, refHigh: 4.0, flag: "high", oneLiner: "A pituitary signal to the thyroid.", slug: "tsh" },
  ],
};

describe("NIGHT4 Group B — the assistant's Hindi language note (withLangNote)", () => {
  const base = "You re-explain ONE lab result.";

  it("POSITIVE: hi → appends the Hindi response instruction (Devanagari present)", () => {
    const hi = withLangNote(base, "hi");
    expect(hi).toContain(HINDI_MEERA_NOTE);
    expect(hi).toContain("Respond entirely in Hindi");
    expect(DEVANAGARI.test(hi)).toBe(true);
    // The mandatory Hindi safety guardrail is present.
    expect(hi).toContain("Never state a diagnosis in any");
    expect(hi).toContain("इसका मतलब है कि आपको");
    expect(hi).toContain("इस सवाल का जवाब अभी हिंदी में उपलब्ध नहीं है।");
  });

  it("POSITIVE: the Hindi note is itself T2-clean (no inference/prediction phrasing)", () => {
    expect(diagnosticInferenceViolations(HINDI_MEERA_NOTE)).toHaveLength(0);
    expect(predictionViolations(HINDI_MEERA_NOTE)).toHaveLength(0);
    expect(diagnosticInferenceViolations(withLangNote(base, "hi"))).toHaveLength(0);
    expect(predictionViolations(withLangNote(base, "hi"))).toHaveLength(0);
  });

  it("NIGHT6 — Bengali became a response language: full Bengali response, not a nudge", () => {
    // Superseded by NIGHT6 Task 4 (Meera responds in all 9 languages). The Hindi
    // note stays Hindi-specific: Bengali gets its own note, never the Hindi one.
    const bn = withLangNote(base, "bn");
    expect(bn).toContain("Respond entirely in Bengali");
    expect(bn).not.toContain("Hindi");
  });

  it("NEGATIVE: en / unset → base prompt unchanged (English path untouched)", () => {
    expect(withLangNote(base, "en")).toBe(base);
    expect(withLangNote(base, undefined)).toBe(base);
  });

  it("EDGE: an unsupported language → base prompt unchanged, no throw", () => {
    expect(withLangNote(base, "zz")).toBe(base);
  });
});

describe("NIGHT4 Group B — the agent (Ask Meera) responds in Hindi on preference", () => {
  it("POSITIVE: langPref hi → the model is called with the Hindi note; a Hindi reply passes through", async () => {
    let sawSystem = "";
    const hindiReply = "आपका TSH आपकी लैब की छपी रेंज से थोड़ा ऊपर है। इसे अपने डॉक्टर के साथ देखें।";
    const model = async (system: string) => { sawSystem = system; return hindiReply; };
    const r = await runAgentTurn(ctx, [], "मेरा TSH क्या दर्शाता है?", model, "hi");
    expect(sawSystem).toContain(HINDI_MEERA_NOTE);
    expect(sawSystem).toContain("Never diagnose"); // the fixed LIMITS are still present
    expect(r.refused).toBe(false);
    expect(DEVANAGARI.test(r.message)).toBe(true);
    expect(r.message).toContain("TSH");
  });

  it("NEGATIVE: no langPref → English system prompt, capitalisation guard still applied", async () => {
    let sawSystem = "";
    const model = async (system: string) => { sawSystem = system; return "oats and olive oil can support healthy cholesterol."; };
    const r = await runAgentTurn(ctx, [], "what helps HDL?", model);
    expect(sawSystem).toBe(AGENT_SYSTEM_PROMPT);
    expect(sawSystem).not.toContain(HINDI_MEERA_NOTE);
    // Latin reply is still capitalised (leading letter upper-cased).
    expect(r.message.startsWith("O")).toBe(true);
  });

  it("EDGE: an unsupported langPref falls back to the English prompt without crashing", async () => {
    let sawSystem = "";
    const model = async (system: string) => { sawSystem = system; return "A calm English answer."; };
    const r = await runAgentTurn(ctx, [], "hello", model, "zz");
    // Only "hi" swaps in the Hindi note; anything else uses the base prompt.
    expect(sawSystem).toBe(AGENT_SYSTEM_PROMPT);
    expect(r.refused).toBe(false);
  });
});
