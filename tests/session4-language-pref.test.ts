/**
 * tests/session4-language-pref.test.ts — Session 4 Task 2. The language-preference
 * banner logic (which language version exists for a slug), the Meera system-prompt
 * note, and the picker wiring — all without a DOM (logic + source checks).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { liveLanguagesFor } from "@/content/i18n/hub";
import { withLangNote } from "@/lib/ai/assistant";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Task 2 — language preference", () => {
  it("haemoglobin has non-English live versions the banner can offer", () => {
    const versions = liveLanguagesFor("hemoglobin").filter((l) => l.code !== "en");
    expect(versions.length).toBeGreaterThan(0);
    for (const v of versions) {
      expect(v.native.trim().length, v.code).toBeGreaterThan(0);
      expect(v.href).toMatch(new RegExp(`^/${v.code}/parameters/`));
    }
  });

  it("Meera system note mentions the preferred language, and is T2-clean", () => {
    const base = "You re-explain ONE lab result.";
    const te = withLangNote(base, "te");
    expect(te).toContain("Telugu");
    expect(te).toContain("available in Telugu");
    expect(diagnosticInferenceViolations(te)).toHaveLength(0);
    expect(predictionViolations(te)).toHaveLength(0);
    // English / unset → no note appended.
    expect(withLangNote(base, "en")).toBe(base);
    expect(withLangNote(base, undefined)).toBe(base);
    expect(withLangNote(base, "zz")).toBe(base);
  });

  it("the hook is SSR-safe (starts null/ready:false) and keyed on rmr_lang_pref", () => {
    const src = readFileSync(join(root, "hooks/useLanguagePreference.ts"), "utf8");
    expect(src).toContain('"rmr_lang_pref"');
    expect(src).toMatch(/ready: false/);
    expect(src).toContain('lang: "en"'); // fallback
  });

  it("the banner never auto-redirects — the switch is a user click", () => {
    const src = readFileSync(join(root, "components/LanguagePreferenceBanner.tsx"), "utf8");
    // No effect-driven navigation; router.push only inside the onSwitch handler.
    expect(src).toContain("const onSwitch");
    expect(src).toMatch(/onClick=\{onSwitch\}/);
    // router.push appears exactly once, and inside onSwitch (never in an effect).
    expect((src.match(/router\.push/g) ?? []).length).toBe(1);
    const onSwitchBody = src.slice(src.indexOf("const onSwitch"), src.indexOf("const onSwitch") + 200);
    expect(onSwitchBody).toContain("router.push");
    const firstEffect = src.slice(src.indexOf("useEffect(() =>"), src.indexOf("}, ["));
    expect(firstEffect).not.toMatch(/router\.push/);
    // English preference / no match → renders null.
    expect(src).toMatch(/lang === "en" \|\| !match/);
  });

  it("the index picker offers every supported language and saves the choice", () => {
    const src = readFileSync(join(root, "components/LangParameterIndex.tsx"), "utf8");
    expect(src).toContain('data-testid="lang-picker"');
    expect(src).toContain("setLang(code)");
    expect(src).toMatch(/\["en", "hi", \.\.\.LANG_CODES\]/);
  });
});
