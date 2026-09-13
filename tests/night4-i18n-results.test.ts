/**
 * tests/night4-i18n-results.test.ts — NIGHT4 Group C. The results-page components
 * are wired to next-intl and a Hindi message file exists. This locks:
 *  - POSITIVE: locales/hi.json translates every results/compare/gating/parameters/
 *    common/nav key (parity), in Devanagari, with placeholders + ICU preserved.
 *  - NEGATIVE: the English message values are unchanged (byte-identical guarantee) —
 *    anchored to the shared TRIAGE_TEXT / BORDERLINE_CONTEXT constants.
 *  - T2: every Hindi string is diagnostic-/prediction-clean.
 *  - wiring: the four components read their copy from props/getTranslations, not
 *    hardcoded English.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import { TRIAGE_TEXT } from "@/lib/results/synthesis";
import { BORDERLINE_CONTEXT } from "@/lib/results/borderline";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const DEV = /[ऀ-ॿ]/;
const DEVDIGIT = /[०-९]/;
const VAR = /\{[a-zA-Z][a-zA-Z0-9]*\}/g;
const ICU = /\{[a-zA-Z]+,\s*plural,/g;
const setOf = (s: string, re: RegExp) => [...(s.match(re) || [])].sort().join("|");

const NS = ["results", "compare", "gating", "parameters", "common", "nav"] as const;
type EN = typeof en;

describe("NIGHT4 Group C — hi.json parity, ICU + T2 safety", () => {
  it("POSITIVE: hi.json translates every key in the wired namespaces (parity)", () => {
    for (const ns of NS) {
      const e = (en as Record<string, Record<string, string>>)[ns];
      const h = (hi as Record<string, Record<string, string>>)[ns];
      expect(h, ns).toBeTruthy();
      for (const k of Object.keys(e)) {
        expect(typeof h[k], `${ns}.${k} present`).toBe("string");
      }
    }
  });

  it("POSITIVE: hi.json preserves every placeholder + ICU plural skeleton, Western digits only", () => {
    for (const ns of NS) {
      const e = (en as Record<string, Record<string, string>>)[ns];
      const h = (hi as Record<string, Record<string, string>>)[ns];
      for (const k of Object.keys(e)) {
        expect(setOf(e[k], VAR), `${ns}.${k} vars`).toBe(setOf(h[k], VAR));
        expect(setOf(e[k], ICU), `${ns}.${k} ICU`).toBe(setOf(h[k], ICU));
        expect((e[k].match(/#/g) || []).length, `${ns}.${k} #`).toBe((h[k].match(/#/g) || []).length);
        expect(DEVDIGIT.test(h[k]), `${ns}.${k} no Devanagari digits`).toBe(false);
      }
    }
  });

  it("POSITIVE: the key results strings are actually in Devanagari", () => {
    for (const k of ["triageAllClear", "triageRoutine", "triageTimely", "summaryStandOut", "summaryReadTogether", "summaryReassuring", "summaryCannotTell", "status_high", "status_low", "systemHeading", "systemGroupNotTested", "borderlineContext"]) {
      expect(DEV.test((hi as Record<string, Record<string, string>>).results[k]), k).toBe(true);
    }
    for (const k of ["new", "persistent", "resolved", "improved", "worsened", "readTogether"]) {
      expect(DEV.test((hi as Record<string, Record<string, string>>).compare[k]), `compare.${k}`).toBe(true);
    }
  });

  it("T2: every Hindi string is diagnostic- and prediction-clean", () => {
    let checked = 0;
    for (const ns of NS) {
      const h = (hi as Record<string, Record<string, string>>)[ns];
      for (const k of Object.keys(h)) {
        checked++;
        expect(diagnosticInferenceViolations(h[k]), `${ns}.${k}`).toHaveLength(0);
        expect(predictionViolations(h[k]), `${ns}.${k}`).toHaveLength(0);
        expect(h[k].includes("इसका मतलब है कि आपको"), `${ns}.${k} banned`).toBe(false);
      }
    }
    expect(checked).toBeGreaterThan(200);
  });
});

describe("NIGHT4 Group C — English values unchanged (byte-identical guarantee)", () => {
  it("NEGATIVE: the new triage/borderline keys equal the shared source constants", () => {
    expect(en.results.triageAllClear).toBe(TRIAGE_TEXT["all-clear"]);
    expect(en.results.triageRoutine).toBe(TRIAGE_TEXT.routine);
    expect(en.results.triageTimely).toBe(TRIAGE_TEXT.timely);
    expect((en.results as Record<string, string>).borderlineContext).toBe(BORDERLINE_CONTEXT);
  });

  it("NEGATIVE: existing English anchors are untouched", () => {
    expect(en.results.summaryStandOut).toBe("What stands out");
    expect(en.results.status_high).toBe("Above your lab's range");
    expect((en.results as Record<string, string>).systemHeading).toBe("Your results by body system");
    expect((en.results as Record<string, string>).learnMoreArrow).toBe("Learn more →");
    expect((en as Record<string, Record<string, string>>).compare.worsened).toBe("Worsened");
  });
});

describe("NIGHT4 Group C — components read copy from i18n, not hardcoded English", () => {
  it("wiring: SystemResults, ReportSummary, ParameterCard, CompareSummary use labels/getTranslations", () => {
    const sys = read("components/SystemResults.tsx");
    expect(sys).toContain("labels.heading");
    expect(sys).toContain("labels.groupNotTested");
    expect(sys).not.toMatch(/>Your results by body system</);

    const card = read("components/ParameterCard.tsx");
    expect(card).toContain('namespace: "results"');
    expect(card).toContain("methodLabel");
    expect(card).not.toMatch(/Method: <span/);

    const rs = read("components/ReportSummary.tsx");
    expect(rs).toContain("labels.triageText");
    expect(rs).toContain("labels.partAMore");

    const cs = read("components/CompareSummary.tsx");
    expect(cs).toContain("changeLabels");
    expect(cs).toContain("readTogetherLabel");
  });

  it("wiring: the results page resolves locale from rmr_lang_pref and threads it", () => {
    const page = read("app/(app)/results/[id]/page.tsx");
    expect(page).toContain("rmr_lang_pref");
    expect(page).toMatch(/getTranslations\(\{ locale, namespace: "results" \}\)/);
    expect(page).toContain("locale={locale}");
    expect(page).toContain("LangCookieSync");
  });

  it("EDGE: request config deep-merges a translated locale over English (fallback)", () => {
    const req = read("i18n/request.ts");
    expect(req).toContain("deepMerge");
    expect(req).toContain("requestLocale");
    // English default returns the untouched English messages.
    expect(req).toMatch(/locale === defaultLocale/);
  });
});
