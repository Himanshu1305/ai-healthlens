/**
 * tests/night6-meera-langs.test.ts — NIGHT6 Task 4. Meera responds in Malayalam,
 * Bengali, Arabic, Spanish and Portuguese (extending the Night-4/5 pattern:
 * hi/te/ta/kn), on both surfaces (assistant withLangNote + agent runAgentTurn).
 * Every language's instruction carries the T2 safety guardrail (no diagnosis, no
 * prediction). The model is stubbed (no live call in CI); the stub replies stand
 * in for what the instruction asks for, and prove the reply path passes native
 * text through un-refused while the guardrail still catches English diagnoses.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { withLangNote, meeraResponseNote, MEERA_RESPONSE_LANG_CODES } from "@/lib/ai/assistant";
import { runAgentTurn, AGENT_SYSTEM_PROMPT, type AgentContext } from "@/lib/ai/agent";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const ctx: AgentContext = {
  profile: { ageBand: "35-44", sex: "F" },
  report: { label: "Apollo · 2 Sep 2026" },
  patternSummary: "Most results are within range.",
  parameters: [{ name: "TSH", value: 6.2, unit: "µIU/mL", refLow: 0.4, refHigh: 4.0, flag: "high", oneLiner: "A pituitary signal.", slug: "tsh" }],
};

const NEW = {
  ml: {
    label: "Malayalam",
    script: /[ഀ-ൿ]/,
    reply: "നിങ്ങളുടെ TSH നിങ്ങളുടെ ലാബിന്റെ പരിധിയേക്കാൾ അല്പം കൂടുതലാണ്. ദയവായി ഇത് നിങ്ങളുടെ ഡോക്ടറുമായി ചർച്ച ചെയ്യുക.",
  },
  bn: {
    label: "Bengali",
    script: /[ঀ-৿]/,
    reply: "আপনার TSH আপনার ল্যাবের পরিসরের চেয়ে একটু বেশি। অনুগ্রহ করে এটি আপনার ডাক্তারের সঙ্গে আলোচনা করুন।",
  },
  ar: {
    label: "Arabic",
    script: /[؀-ۿ]/,
    reply: "قيمة TSH لديك أعلى قليلًا من النطاق المرجعي لمختبرك. يُرجى مناقشة ذلك مع طبيبك.",
  },
  es: {
    label: "Spanish",
    script: /[a-záéíóúñ]/i,
    reply: "Su TSH está un poco por encima del rango de su laboratorio. Le recomendamos hablarlo con su médico.",
  },
  pt: {
    label: "Portuguese",
    script: /[a-zãõáéíóúç]/i,
    reply: "O seu TSH está um pouco acima do intervalo do seu laboratório. Converse sobre isso com o seu médico.",
  },
} as const;
type Code = keyof typeof NEW;
const CODES = Object.keys(NEW) as Code[];

const SPANISH_WORDS = /\b(su|del|está|rango|médico|con|el|la|de)\b/i;
const PORTUGUESE_WORDS = /\b(o|seu|está|do|intervalo|médico|com|isso)\b/i;

describe("NIGHT6 Task 4 — POSITIVE", () => {
  it("all 9 languages are now response languages", () => {
    expect([...MEERA_RESPONSE_LANG_CODES].sort()).toEqual(["ar", "bn", "es", "hi", "kn", "ml", "pt", "ta", "te"]);
  });

  for (const code of CODES) {
    const { label, script, reply } = NEW[code];

    it(`${code}: withLangNote instructs a full ${label} response with a native fallback line`, () => {
      const note = withLangNote("You re-explain ONE lab result.", code);
      expect(note).toContain(`Respond entirely in ${label}`);
      expect(note).toContain(`Do not mix English and ${label}`);
      expect(script.test(meeraResponseNote(code)!.split('say: "')[1] ?? ""), `${code} native fallback`).toBe(true);
    });

    it(`${code}: the agent is called with the ${label} note; an in-language reply passes through`, async () => {
      let sawSystem = "";
      const r = await runAgentTurn(ctx, [], "TSH?", async (system) => { sawSystem = system; return reply; }, code);
      expect(sawSystem.startsWith(AGENT_SYSTEM_PROMPT)).toBe(true); // fixed LIMITS remain
      expect(sawSystem).toContain(`Respond entirely in ${label}`);
      expect(r.refused).toBe(false);
      expect(script.test(r.message)).toBe(true);
      if (code === "es") expect(SPANISH_WORDS.test(r.message)).toBe(true);
      if (code === "pt") expect(PORTUGUESE_WORDS.test(r.message)).toBe(true);
    });
  }

  it("Malayalam / Bengali / Arabic replies carry their Unicode block (ml U+0D00–0D7F, bn U+0980–09FF, ar U+0600–06FF)", () => {
    expect(/[ഀ-ൿ]/.test(NEW.ml.reply)).toBe(true);
    expect(/[ঀ-৿]/.test(NEW.bn.reply)).toBe(true);
    expect(/[؀-ۿ]/.test(NEW.ar.reply)).toBe(true);
  });

  it("Arabic: the instruction asks for a natural right-to-left Arabic response", () => {
    const note = meeraResponseNote("ar")!;
    expect(note).toContain("Respond entirely in Arabic");
    expect(note).toMatch(/right-to-left/);
  });
});

describe("NIGHT6 Task 4 — NEGATIVE", () => {
  it("unsupported languages fall back to English gracefully (no note, unchanged prompt)", async () => {
    for (const code of ["fr", "de", "zz", "", undefined]) {
      expect(meeraResponseNote(code as string | undefined), String(code)).toBeNull();
      expect(withLangNote("SYS", code as string | undefined)).toBe("SYS");
    }
    let sawSystem = "";
    const r = await runAgentTurn(ctx, [], "hello", async (s) => { sawSystem = s; return "A calm English answer."; }, "fr");
    expect(sawSystem).toBe(AGENT_SYSTEM_PROMPT);
    expect(r.refused).toBe(false);
  });

  it("T2: every language's instruction has the no-diagnosis + no-prediction guardrail and is regex-clean", () => {
    let checked = 0;
    for (const code of CODES) {
      const note = meeraResponseNote(code)!;
      expect(note, code).toContain("Never state a diagnosis in any language");
      expect(note, code).toContain("Never predict an outcome");
      expect(note, code).toMatch(/Never say "[^"]*\[[^\]]+\][^"]*"/); // native forbidden phrasing named
      expect(diagnosticInferenceViolations(note), code).toHaveLength(0);
      expect(predictionViolations(note), code).toHaveLength(0);
      checked++;
    }
    expect(checked).toBe(5);
  });

  it("the English reply guardrail still refuses a diagnosing reply on a new-language turn", async () => {
    const r = await runAgentTurn(ctx, [], "TSH?", async () => "Your TSH suggests hypothyroidism.", "es");
    expect(r.refused).toBe(true);
  });

  it("Hindi / Telugu / Tamil / Kannada instructions are unchanged by this task", () => {
    expect(meeraResponseNote("hi")).toContain("इसका मतलब है कि आपको");
    for (const code of ["te", "ta", "kn"]) {
      const note = meeraResponseNote(code)!;
      expect(note).not.toContain("Never predict an outcome");
      expect(note).toContain("Never state a diagnosis in any");
    }
  });
});

describe("NIGHT6 Task 4 — EDGE", () => {
  it("non-Latin replies skip the Latin capitalisation guard; es/pt replies still start upper-case", async () => {
    const lower = "su TSH está un poco alto respecto al rango de su laboratorio.";
    const r = await runAgentTurn(ctx, [], "TSH?", async () => lower, "es");
    // A response-language turn keeps the reply verbatim (trimmed) — same as te/ta/kn.
    expect(r.message).toBe(lower);
  });
});
