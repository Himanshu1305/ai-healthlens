/**
 * 30 Dec 2026 — beta feedback round 2 (report bb356e77): one-sided ranges, band
 * dot position, doctor-section duplicates, localized bands / range notes,
 * consent at first upload, dashboard + consent translations, lab notes.
 */
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { buildResultsView, isCalculatedName, type DbReportParameter } from "@/lib/results/build";
import { computeMarkerPercent } from "@/lib/results/value-line";
import { positionInBand } from "@/components/BandedScale";
import { buildAppointmentGuide, checkFamily } from "@/lib/results/appointment-guide";
import { generateReportQuestions } from "@/lib/questions/generate";
import { bandLabel, bandText } from "@/lib/i18n/band-labels";
import { parseDisplayBands, bandIndexForValue } from "@/lib/results/bands";
import { RANGE_CONTEXT_TEXT, nativeRangeContext } from "@/content/i18n/range-context-text";
import { RANGE_CONTEXT } from "@/content/parameters/range-context";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { consentGateTarget } from "@/lib/auth/consent-gate";
import { decideCallbackRedirect } from "@/lib/auth/callback";
import { uiLangFor } from "@/lib/i18n/home-lang";
import { cleanLabNote, toCandidateRow } from "@/lib/pipeline/structured-candidates";
import { EXTRACTION_SCHEMA } from "@/lib/pipeline/extraction-schema";

const LANGS = ["hi", "bn", "te", "ta", "kn", "ml", "es", "pt", "ar"] as const;
const locale = (l: string) => JSON.parse(readFileSync(`locales/${l}.json`, "utf8"));

function row(over: Partial<DbReportParameter>): DbReportParameter {
  return {
    parameter_id: "x",
    raw_name: "Cholesterol - HDL",
    value: 25,
    canonical_value: 25,
    unit: "mg/dL",
    ref_low: 40,
    ref_high: null,
    ref_source: "printed_range",
    flag: "low",
    parameters: { display_name: "HDL Cholesterol", canonical_unit: "mg/dL" },
    ...over,
  } as DbReportParameter;
}

describe("one-sided ranges keep a missing bound as null (no '40 – 0')", () => {
  it("HDL ≥40 → refHigh null, and 25 is drawn below the low edge", () => {
    const [p] = buildResultsView([row({})], null).params;
    expect(p.refLow).toBe(40);
    expect(p.refHigh).toBeNull();
    expect(computeMarkerPercent(25, p.refLow, p.refHigh)).toBeLessThan(28);
  });
  it("LDL <100 → refLow null", () => {
    const [p] = buildResultsView(
      [row({ raw_name: "LDL", value: 117, canonical_value: 117, ref_low: null, ref_high: 100, flag: "high", parameters: { display_name: "LDL Cholesterol" } })],
      null,
    ).params;
    expect(p.refLow).toBeNull();
    expect(p.refHigh).toBe(100);
  });
});

describe("calculated scores with no printed range", () => {
  it("recognises eAG, eGFR, %B, %S and ratios", () => {
    for (const n of ["Estimated average glucose (eAG)", "eGFR", "Beta Cell Function (%B)", "Insulin Sensitivity (%S)", "SGOT/SGPT"]) {
      expect(isCalculatedName(n)).toBe(true);
    }
    expect(isCalculatedName("Haemoglobin")).toBe(false);
  });
});

describe("band dot sits inside the band at the value's position", () => {
  it("6.0 in 5.7–6.4 is left of centre, not at the 6.5+ edge", () => {
    expect(positionInBand("5.7–6.4", 6.0)).toBeCloseTo(0.43, 1);
  });
  it("one-sided bands centre the dot", () => {
    expect(positionInBand("under 40", 25)).toBe(0.5);
  });
});

describe("doctor section: no duplicate lipid lines", () => {
  const lipids = [
    { canonical: "LDL Cholesterol", flag: "high" },
    { canonical: "HDL Cholesterol", flag: "low" },
    { canonical: "Non-HDL Cholesterol", flag: "high" },
    { canonical: "Total Cholesterol", flag: "high" },
    { canonical: "Triglycerides", flag: "high" },
    { canonical: "TC/HDL Ratio", flag: "high" },
  ];
  it("one 'what your doctor may check' line per family", () => {
    const g = buildAppointmentGuide({ params: lipids, questions: [] });
    const lipidLines = g.nextChecks.filter((l) => checkFamily(l) === "lipid");
    expect(lipidLines.length).toBeLessThanOrEqual(1);
  });
  it("one 'flagged together' question per family", () => {
    const groups = generateReportQuestions(
      lipids.map((p) => ({ ...p, value: 1, unit: "mg/dL", refLow: null, refHigh: 1 })),
    );
    const together = groups.flatMap((g) => g.questions).filter((q) => q.includes("flagged together —"));
    expect(together.length).toBe(1);
  });
});

describe("lab-printed band names and bounds are localized", () => {
  const bands = parseDisplayBands("High risk <40mg/dL Low risk>=40mg/dL");
  it("labels and bounds read natively, active band from the English bounds", () => {
    expect(bands.map((b) => bandLabel(b.label, "hi"))).toEqual(["ज़्यादा रिस्क", "कम रिस्क"]);
    expect(bandText(bands[0].text, "hi")).toBe("40 से कम");
    expect(bandText("40 and above", "hi")).toBe("40 या ज़्यादा");
    expect(bandIndexForValue(bands, 25)).toBe(0);
  });
  it("case-insensitive, English untouched", () => {
    expect(bandLabel("high RISK", "es")).toBe("Riesgo alto");
    expect(bandLabel("High risk", "en")).toBe("High risk");
  });
});

describe("range-context notes are native in all 9 languages", () => {
  it("every note, every language, same citations, no avoided words", () => {
    for (const lang of LANGS) {
      for (const [canonical, ctx] of Object.entries(RANGE_CONTEXT)) {
        const native = nativeRangeContext(lang, canonical);
        expect(native, `${lang} ${canonical}`).toBeTruthy();
        const cites = (s: string) => (s.match(/\[[^\]]+\]/g) ?? []).join("|");
        expect(cites(native!)).toBe(cites(ctx.note));
        for (const w of AVOID_WORDS[lang] ?? []) expect(native!.includes(w), `${lang} ${canonical} ${w}`).toBe(false);
      }
    }
    expect(nativeRangeContext("en", "HbA1c")).toBeNull();
    expect(Object.keys(RANGE_CONTEXT_TEXT)).toHaveLength(9);
  });
});

describe("consent is asked at the first upload, not after confirm", () => {
  it("dashboard and settings are not gated; upload is", () => {
    expect(consentGateTarget("/dashboard", true, false)).toBeNull();
    expect(consentGateTarget("/upload", true, false)).toBe("/consent?next=%2Fupload");
    expect(consentGateTarget("/upload", true, true)).toBeNull();
  });
  it("the confirm link lands on the dashboard welcome", () => {
    expect(
      decideCallbackRedirect({ code: "c", next: "/dashboard", exchangeOk: true, profileExists: true, consentComplete: false }),
    ).toBe("/dashboard");
  });
  it("the consent form shows Required and the storage safety line", () => {
    const form = readFileSync("components/ConsentForm.tsx", "utf8");
    expect(form).toContain('tag={t("requiredTag")}');
    expect(form).toContain('note={t("c2Safety")}');
    expect(locale("en").consent.c2Safety).toContain("SOC 2 Type 2");
  });
});

describe("dashboard, consent and long-wait copy exist in every language", () => {
  it("same keys as English, same placeholders", () => {
    const en = locale("en");
    for (const lang of LANGS) {
      const l = locale(lang);
      for (const ns of ["dashboard", "consent"]) {
        for (const k of Object.keys(en[ns])) {
          expect(l[ns]?.[k], `${lang}.${ns}.${k}`).toBeTruthy();
          const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
          expect(ph(l[ns][k])).toBe(ph(en[ns][k]));
        }
      }
      expect(l.processing.longWait).toBeTruthy();
      expect(l.localize.apptCopy).toBeTruthy();
      expect(l.results.labNoteLabel).toBeTruthy();
    }
  });
  it("dashboard and consent follow the saved language", () => {
    expect(uiLangFor("/dashboard", "hi")).toBe("saved:hi");
    expect(uiLangFor("/consent", "ta")).toBe("saved:ta");
  });
});

describe("lab's printed note per test", () => {
  it("is in the extraction schema and cleaned", () => {
    const props = EXTRACTION_SCHEMA.properties.parameters.items.properties as Record<string, unknown>;
    expect(props.labNote).toBeTruthy();
    expect(cleanLabNote("  ok ")).toBeNull();
    expect(cleanLabNote("HOMA-IR above 2.5 suggests insulin resistance.")).toBe("HOMA-IR above 2.5 suggests insulin resistance.");
    expect(cleanLabNote("x".repeat(900))!.length).toBe(698);
  });
  it("flows from the extracted row to the candidate", () => {
    const c = toCandidateRow(
      {
        name: "HOMA IR", sourceText: "HOMA IR 7.14 <2.5", resultType: "numeric", value: 7.14, valueText: null,
        valueOperator: "none", unit: null, refLow: null, refHigh: 2.5, refText: "<2.5",
        labNote: "Values above 2.5 indicate insulin resistance.", confidence: "high",
      },
      0,
    );
    expect(c.labNote).toBe("Values above 2.5 indicate insulin resistance.");
  });
  it("is stored and shown, labelled as the lab's words", () => {
    expect(readFileSync("lib/pipeline/store.ts", "utf8")).toContain("lab_note: m.labNote ?? null");
    expect(readFileSync("components/ParameterCard.tsx", "utf8")).toContain('data-testid="param-lab-note"');
    expect(readFileSync("supabase/migrations/0038_report_parameter_lab_note.sql", "utf8")).toContain("add column if not exists lab_note");
  });
});

describe("round 3 — dashboard cards, delete, assistant, native script", () => {
  it("card, delete and assistant strings exist in every language with the same placeholders", () => {
    const en = locale("en");
    const keys = (ns: string) => Object.keys(en[ns]).filter((k) => en[ns][k] !== "");
    for (const lang of LANGS) {
      const l = locale(lang);
      for (const ns of ["dashboard", "assistant"]) {
        for (const k of keys(ns)) {
          expect(l[ns]?.[k], `${lang}.${ns}.${k}`).toBeTruthy();
          const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
          expect(ph(l[ns][k])).toBe(ph(en[ns][k]));
        }
      }
    }
  });
  it("the dashboard card uses the translated words", () => {
    const page = readFileSync("app/(app)/dashboard/page.tsx", "utf8");
    expect(page).toContain('t("cardFlagged", { count: vm.flags.count })');
    expect(page).toContain("labels={deleteLabels}");
    expect(page).toContain("text={cardText}");
  });
  it("the Hindi writer is told to keep everyday words in Devanagari", async () => {
    const { buildLocalizeSystem } = await import("@/lib/ai/localize-analysis");
    expect(buildLocalizeSystem("hi")).toContain("never in Latin letters");
    expect(buildLocalizeSystem("es")).not.toContain("never in Latin letters");
  });
  it("card dates read natively with Western digits", async () => {
    const { localDate } = await import("@/lib/dashboard/report-card");
    expect(localDate("2026-12-27", "27 Dec 2026", "en")).toBe("27 Dec 2026");
    const bn = localDate("2026-12-27", "27 Dec 2026", "bn");
    expect(bn).toMatch(/27/);
    expect(bn).toMatch(/2026/);
  });
});

describe("release A — cost, timings, Hindi wait", () => {
  it("the reading call's usage is reported and added to the report cost", async () => {
    const { structuredExtract } = await import("@/lib/pipeline/structured-extract");
    const seen: number[] = [];
    await structuredExtract(
      "Haemoglobin 13.2 g/dL 13-17",
      async () => ({ text: '{"parameters":[]}', tokensIn: 100, tokensOut: 50, modelVersion: "gemini-x" }),
      "flash",
      (u) => seen.push(u.tokensIn, u.tokensOut),
    ).catch(() => null);
    expect(seen.slice(0, 2)).toEqual([100, 50]);
    const pipe = readFileSync("supabase/functions/_shared/pipeline.ts", "utf8");
    expect(pipe).toContain("analysis.meta.cost_usd + visionCost + readingCost");
    expect(pipe).toContain("stage_ms:");
  });
  it("other-language cost counts toward the daily cap and the daily email", () => {
    expect(readFileSync("lib/ai/budget.ts", "utf8")).toContain('from("analysis_localizations")');
    expect(readFileSync("app/api/cron/daily-report/route.ts", "utf8")).toContain("languageSpendUsd");
    expect(readFileSync("app/api/reports/[id]/localize/route.ts", "utf8")).toContain("cost_usd: estimateCost(");
  });
  it("the daily email counts 'complete' reports as done, not stuck", async () => {
    const { summarise } = await import("@/lib/feedback/daily-report");
    const old = new Date(Date.now() - 2 * 3600_000).toISOString();
    const s = summarise({
      reports: [{ id: "x", status: "complete", failure_stage: null, input_kind: "pdf", cost_usd: 0.1, created_at: old, owner_id: null }],
      feedback: [],
      signups: 0,
      budgetUsd: 5,
      languageSpendUsd: 0.05,
    } as never);
    expect(s.completed).toBe(1);
    expect(s.stuck).toHaveLength(0);
    expect(s.spend).toBeCloseTo(0.15);
  });
  it("Hindi writing uses 'low' thinking, at most 6 calls at once, and times each batch", async () => {
    const src = readFileSync("lib/ai/localize-analysis.ts", "utf8");
    expect(src).toContain('{ thinking: "low" }');
    expect(src).toContain("const PARALLEL = 6;");
    const { localizeStrings } = await import("@/lib/ai/localize-analysis");
    const call = async (_s: string, user: string) => {
      const items = JSON.parse(user).items as Record<string, string>;
      const out = Object.fromEntries(Object.keys(items).map((k) => [k, _s.includes("plain English") ? items[k] : "यह एक टेस्ट है"]));
      return { text: JSON.stringify({ items: out }), tokensIn: 10, tokensOut: 5, modelVersion: "m1" };
    };
    const r = await localizeStrings(["This is a test."], "hi", call);
    expect(r?.batches?.[0].attempts).toBe(1);
    expect(r?.modelVersion).toBe("m1");
    expect(typeof r?.durationMs).toBe("number");
  });
});

describe("release B — slim explanation, shown-only language text, translation memory", () => {
  it("the slim prompt keeps every safety rule and drops only unshown fields", async () => {
    const { ANALYSIS_SYSTEM_PROMPT, ANALYSIS_SYSTEM_PROMPT_SLIM } = await import("@/prompts/analysis-v3");
    for (const rule of ["THE LINE YOU NEVER CROSS", "Never recommend a medication", "Never invent a reference range", "CRITICAL: urgentCare", "DOCTOR QUESTIONS"]) {
      expect(ANALYSIS_SYSTEM_PROMPT_SLIM).toContain(rule);
      expect(ANALYSIS_SYSTEM_PROMPT).toContain(rule);
    }
    const schema = ANALYSIS_SYSTEM_PROMPT_SLIM.slice(ANALYSIS_SYSTEM_PROMPT_SLIM.indexOf("OUTPUT:"));
    expect(schema).toContain('"whatYourValueMeans"');
    expect(schema).not.toMatch(/inPlainWords|whatItMeasures|lifestyle|overallLifestyle/);
  });
  it("the validator accepts slim output without inPlainWords but still checks a present one", async () => {
    const { validateAnalysisV3 } = await import("@/lib/ai/validate");
    const input = {
      expectedNames: ["HDL Cholesterol"],
      expectUrgent: false,
      flagByName: { "HDL Cholesterol": "low" },
      directionByName: { "HDL Cholesterol": "higher_is_better" },
      providedQuestions: ["Is my HDL Cholesterol of 25 mg/dL worth rechecking?"],
      allowedSummaryNumbers: ["25", "40"],
    };
    const out = (p: Record<string, unknown>) =>
      JSON.stringify({
        summary: "One result is below the range your lab printed.",
        reportSummary: "Your HDL Cholesterol of 25 mg/dL is below your lab's range.",
        urgentCare: false,
        parameters: [{ canonicalName: "HDL Cholesterol", whatYourValueMeans: "Your value is below the range your lab printed.", direction: "higher_is_better", ...p }],
        questionGroups: [{ group: "about_this_result", questions: ["Is my HDL Cholesterol of 25 mg/dL worth rechecking?"] }],
      });
    expect(validateAnalysisV3(out({}), { ...input, slim: true }).ok).toBe(true);
    expect(validateAnalysisV3(out({}), input).ok).toBe(false);
    expect(validateAnalysisV3(out({ inPlainWords: "It has 2 jobs (sometimes)." }), { ...input, slim: true }).ok).toBe(false);
  });
  it("shown-only collection leaves out the AI's unshown fields and marks library text", async () => {
    const { collectReportStrings } = await import("@/lib/results/report-prose");
    const parts = {
      params: [],
      analysis: { summary: "A hidden summary sentence.", urgentCare: false, parameters: [], language: "en" } as never,
      analysisByName: {},
      fallbackByCanonical: new Map(),
      reportSummary: { partA: [], partB: [], reassuring: [], partC: "", cannotDetermine: [] } as never,
      questionGroups: [],
      guide: { whatToBring: ["Your lab report (the original)"], whatToTell: [], questions: [], nextChecks: [] } as never,
      glance: { systems: [], foodTips: [], retest: { systemName: "" } } as never,
    };
    const library = new Set<string>();
    expect(collectReportStrings(parts as never)).toContain("A hidden summary sentence.");
    const shown = collectReportStrings(parts as never, { shownOnly: true, library });
    expect(shown).not.toContain("A hidden summary sentence.");
    expect(library.has("Your lab report (the original)")).toBe(true);
  });
  it("a sentence kept in English is marked in the reader's language", async () => {
    const { translator } = await import("@/lib/results/report-prose");
    const tr = translator({ strings: { Hello: "नमस्ते" }, rejected: ["Kept"] }, "अभी हिंदी में नहीं")!;
    expect(tr("Hello")).toBe("नमस्ते");
    expect(tr("Kept")).toBe("Kept (अभी हिंदी में नहीं)");
    expect(tr("Other")).toBe("Other");
  });
  it("translation memory keys on the exact English text", async () => {
    const { sourceHash, memoryLookup } = await import("@/lib/ai/translation-memory");
    expect(await sourceHash("a")).not.toBe(await sourceHash("a "));
    const rows = [{ source_hash: await sourceHash("Liver"), source: "Liver", target: "लिवर" }];
    const fake = { from: () => ({ select: () => ({ eq: () => ({ in: async () => ({ data: rows, error: null }) }) }) }) };
    const got = await memoryLookup(fake as never, "hi", ["Liver", "Kidney"]);
    expect(got.get("Liver")).toBe("लिवर");
    expect(got.has("Kidney")).toBe(false);
  });
  it("every switch exists and defaults on", () => {
    const sql = readFileSync("supabase/migrations/0040_feature_flags_translation_memory.sql", "utf8");
    for (const k of ["slim_analysis", "lang_shown_only", "lang_memory", "lang_english_note"]) expect(sql).toContain(`('${k}', true`);
    for (const lang of ["en", ...LANGS]) expect(locale(lang).localize.englishOnly).toBeTruthy();
  });
});

describe("round 3b — library pre-fill, low-thinking reading (test-only), values while waiting", () => {
  it("low thinking on reading runs only for benchmark PDFs unless switched on for all", () => {
    const pipe = readFileSync("supabase/functions/_shared/pipeline.ts", "utf8");
    expect(pipe).toContain('flagOn(supabase, "reading_low_thinking", false)');
    expect(pipe).toContain("scrubbed.includes(BENCH_LOW_THINKING_MARKER)");
    const sql = readFileSync("supabase/migrations/0041_report_preview.sql", "utf8");
    expect(sql).toContain("('reading_low_thinking', false");
    expect(sql).toContain("('early_values', false");
  });
  it("the reading call passes the thinking option through", async () => {
    const { structuredExtract } = await import("@/lib/pipeline/structured-extract");
    let seen: unknown;
    await structuredExtract(
      "Haemoglobin 13.2 g/dL 13-17",
      async (_k, _s, _d, _m, opts) => {
        seen = opts;
        return { text: '{"parameters":[]}', tokensIn: 1, tokensOut: 1 };
      },
      "flash",
      undefined,
      { thinking: "low" },
    );
    expect(seen).toEqual({ thinking: "low" });
  });
  it("the wait-screen preview is the values as read, with no interpretation", async () => {
    const { buildPreview } = await import("@/supabase/functions/_shared/pipeline");
    const rows = buildPreview([
      { rawName: "HDL", rawValue: "38", unit: "mg/dL", canonicalName: "HDL Cholesterol", refLow: 40, refHigh: null, flag: "low" } as never,
      { rawName: "TSH", rawValue: "5.4", unit: "uIU/mL", canonicalName: "TSH", refLow: 0.4, refHigh: 4.2, flag: "high", printedRangeText: "0.4 - 4.2" } as never,
    ]);
    expect(rows[0]).toEqual({ name: "HDL Cholesterol", value: "38", unit: "mg/dL", range: "> 40", flag: "low" });
    expect(rows[1].range).toBe("0.4 - 4.2");
    const pipe = readFileSync("supabase/functions/_shared/pipeline.ts", "utf8");
    expect(pipe).toContain("preview: null,");
    expect(readFileSync("app/api/reports/[id]/route.ts", "utf8")).toContain('report.status === "analyzing"');
    for (const lang of ["en", ...LANGS]) expect(locale(lang).processing.previewTitle).toBeTruthy();
  });
  it("the pre-fill route is admin-only and stores only library text", () => {
    const route = readFileSync("app/api/admin/prefill-translations/route.ts", "utf8");
    expect(route).toContain("canAccessAdmin(await getUserPlan(supabase, user.id))");
    expect(route).toContain("loadLibraryStrings(service, lang, scope)");
  });
  it("library strings never include report values", async () => {
    const { loadLibraryStrings } = await import("@/lib/results/report-prose");
    const tables: Record<string, unknown[]> = {
      parameters: [{ display_name: "HDL Cholesterol", category: "lipid" }, { display_name: "TSH", category: "thyroid" }],
      parameter_fallbacks: [],
    };
    const q = (t: string) => {
      const res = { data: tables[t] ?? [], error: null };
      const chain: Record<string, unknown> = {};
      for (const m of ["select", "not", "limit", "in", "eq"]) chain[m] = () => chain;
      (chain as { then: unknown }).then = (r: (v: unknown) => unknown) => r(res);
      return chain;
    };
    const lib = await loadLibraryStrings({ from: q } as never, "hi", "all");
    expect(lib.length).toBeGreaterThan(2);
    expect(lib.some((s) => /\b1\b/.test(s) && /Your/.test(s))).toBe(false);
  });
});
