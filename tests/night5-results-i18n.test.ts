/**
 * tests/night5-results-i18n.test.ts — NIGHT5 Task 24. The results-page i18n extends
 * to Telugu, Tamil and Kannada: full locale files with the same 250 keys as English,
 * placeholders/ICU preserved, Western digits only, priority keys in-script, T2-clean.
 * The results/compare pages + LangCookieSync switch on any MESSAGE_LOCALES pref.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import en from "@/locales/en.json";
import te from "@/locales/te.json";
import ta from "@/locales/ta.json";
import kn from "@/locales/kn.json";
import { MESSAGE_LOCALES } from "@/lib/i18n";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const NS = ["results", "compare", "gating", "parameters", "common", "nav"] as const;
const VAR = /\{[a-zA-Z][a-zA-Z0-9]*\}/g;
const setOf = (s: string) => [...(s.match(VAR) || [])].sort().join("|");
const LOCALES = { te: { m: te, script: /[ఀ-౿]/, digit: /[౦-౯]/ }, ta: { m: ta, script: /[஀-௿]/, digit: /[௦-௯]/ }, kn: { m: kn, script: /[ಀ-೯]/, digit: /[೦-೯]/ } };

const PRIORITY = ["triageAllClear", "triageRoutine", "triageTimely", "summaryStandOut", "summaryReadTogether", "summaryCannotTell", "status_high", "status_low", "systemGroupOut", "systemGroupNotTested"];

describe("NIGHT5 Task 24 — results page i18n: Telugu, Tamil, Kannada", () => {
  it("POSITIVE: hi/te/ta/kn are all switchable message locales", () => {
    for (const l of ["hi", "te", "ta", "kn"]) expect(MESSAGE_LOCALES.has(l)).toBe(true);
    expect(MESSAGE_LOCALES.has("en")).toBe(false);
  });

  for (const [code, cfg] of Object.entries(LOCALES)) {
    it(`${code}: full key parity, placeholders preserved, Western digits only`, () => {
      const m = cfg.m as Record<string, Record<string, string>>;
      for (const ns of NS) {
        const e = (en as Record<string, Record<string, string>>)[ns];
        for (const k of Object.keys(e)) {
          expect(typeof m[ns]?.[k], `${code}.${ns}.${k}`).toBe("string");
          expect(setOf(e[k]), `${code}.${ns}.${k} vars`).toBe(setOf(m[ns][k]));
          expect(cfg.digit.test(m[ns][k]), `${code}.${ns}.${k} native digit`).toBe(false);
        }
      }
    });

    it(`${code}: priority results keys are in-script and T2-clean`, () => {
      const r = (cfg.m as Record<string, Record<string, string>>).results;
      for (const k of PRIORITY) {
        expect(cfg.script.test(r[k]), `${code}.results.${k} script`).toBe(true);
      }
      for (const ns of NS) {
        const obj = (cfg.m as Record<string, Record<string, string>>)[ns];
        for (const v of Object.values(obj)) {
          expect(diagnosticInferenceViolations(v)).toHaveLength(0);
          expect(predictionViolations(v)).toHaveLength(0);
        }
      }
    });
  }

  it("EDGE: results, compare and LangCookieSync switch on MESSAGE_LOCALES (not hardcoded hi)", () => {
    expect(read("app/(app)/results/[id]/page.tsx")).toContain("MESSAGE_LOCALES.has(localePref)");
    expect(read("app/(app)/dashboard/compare/page.tsx")).toContain("MESSAGE_LOCALES.has(localePref)");
    expect(read("components/LangCookieSync.tsx")).toContain("MESSAGE_LOCALES.has(lang)");
  });
});
