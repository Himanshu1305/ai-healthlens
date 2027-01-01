/**
 * tests/night6-results-i18n.test.ts — NIGHT6 Task 5. Results-page i18n extends to
 * Malayalam, Bengali, Arabic, Spanish and Portuguese: full locale files with the
 * same 261 keys as English (results/compare/gating/parameters/common/nav),
 * placeholders + ICU plurals preserved (every string PARSES and FORMATS under its
 * own locale), Western digits only, priority keys in-script, T2-clean. Arabic
 * renders the results page right-to-left.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE. The T2 checkers are English-pattern, so a
 * manual native scan for "this means you have …" phrasing runs alongside.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { IntlMessageFormat } from "intl-messageformat";
import en from "@/locales/en.json";
import ml from "@/locales/ml.json";
import bn from "@/locales/bn.json";
import ar from "@/locales/ar.json";
import es from "@/locales/es.json";
import pt from "@/locales/pt.json";
import { MESSAGE_LOCALES, RTL_LOCALES, localeDir, locales } from "@/lib/i18n";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

type Msgs = Record<string, Record<string, string>>;
const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const NS = ["results", "compare", "gating", "parameters", "common", "nav"] as const;
const VAR = /\{[a-zA-Z][a-zA-Z0-9]*\}/g;
const setOf = (s: string) => [...(s.match(VAR) || [])].sort().join("|");
const EN = en as unknown as Msgs;

const LOCALES = {
  ml: { m: ml as unknown as Msgs, script: /[ഀ-ൿ]/, digit: /[൦-൯]/, diag: /നിങ്ങൾക്ക്\s*\S+\s*ഉണ്ടെന്ന്/ },
  bn: { m: bn as unknown as Msgs, script: /[ঀ-৿]/, digit: /[০-৯]/, diag: /আপনার\s*\S+\s*আছে\s*মানে/ },
  ar: { m: ar as unknown as Msgs, script: /[؀-ۿ]/, digit: /[٠-٩۰-۹]/, diag: /(أنت|إنك)\s*مصاب/ },
  es: { m: es as unknown as Msgs, script: /[a-záéíóúñ]/i, digit: /$^/, diag: /significa que (usted )?tiene/i },
  pt: { m: pt as unknown as Msgs, script: /[a-zãõáéíóúç]/i, digit: /$^/, diag: /significa que (você )?tem/i },
} as const;
type Code = keyof typeof LOCALES;
const CODES = Object.keys(LOCALES) as Code[];

const PRIORITY = [
  "triageAllClear", "triageRoutine", "triageTimely",
  "summaryStandOut", "summaryReadTogether", "summaryCannotTell",
  "status_high", "status_low", "status_normal",
  "systemGroupOut", "systemGroupWithin", "systemGroupNotTested",
];
const COMPARE_PRIORITY = ["new", "persistent", "resolved", "improved", "worsened"];

/** Sample values for every placeholder used in the files (so format() exercises them). */
const SAMPLE: Record<string, string | number> = {
  name: "TSH", nutrient: "Iron", total: 12, count: 3, normal: 9, outside: 3, low: 0.4, high: 4, unit: "mIU/L",
  date: "1 Oct", panel: "Thyroid", other: "Free T4", value: 6.2, values: "6.2", out: 2, tested: 5, n: 4, band: "Average risk", expected: "Absent",
};

describe("NIGHT6 Task 5 — POSITIVE", () => {
  it("all 9 reading languages are switchable message locales (+ in `locales`)", () => {
    for (const l of ["hi", "te", "ta", "kn", ...CODES]) {
      expect(MESSAGE_LOCALES.has(l), l).toBe(true);
      expect((locales as readonly string[]).includes(l), l).toBe(true);
    }
  });

  for (const code of CODES) {
    const cfg = LOCALES[code];

    it(`${code}: full 263-key parity, placeholders preserved, no extra keys, Western digits only`, () => {
      let n = 0;
      for (const ns of NS) {
        expect(Object.keys(cfg.m[ns]).sort(), `${code}.${ns} keys`).toEqual(Object.keys(EN[ns]).sort());
        for (const k of Object.keys(EN[ns])) {
          const v = cfg.m[ns][k];
          expect(typeof v, `${code}.${ns}.${k}`).toBe("string");
          expect(setOf(v), `${code}.${ns}.${k} vars`).toBe(setOf(EN[ns][k]));
          expect(cfg.digit.test(v), `${code}.${ns}.${k} native digit`).toBe(false);
          n++;
        }
      }
      expect(n).toBe(271); // 1 Jan 2027: + results.status_wordMatch, status_wordDiffers. 31 Dec 2026: + results.printedNameLabel, rangeFromTableNote, pageOfReport, status_inBand. 30 Dec 2026: + results.status_calculated, + results.labNoteLabel. Dec 2026: + results.foodsRichIn, + 4 nav keys, + gating.proStripHeading, + parameters.qCutoff
    });

    it(`${code}: every string parses + formats as ICU under the '${code}' locale (plurals 1 and 5)`, () => {
      for (const ns of NS) {
        for (const [k, v] of Object.entries(cfg.m[ns])) {
          const fmt = new IntlMessageFormat(v, code);
          for (const count of [1, 5]) {
            const out = String(fmt.format({ ...SAMPLE, count }));
            expect(out.length, `${code}.${ns}.${k}`).toBeGreaterThan(0);
            expect(out, `${code}.${ns}.${k} leaked ICU`).not.toMatch(/\{\s*count\s*,/);
          }
        }
      }
    });

    it(`${code}: priority results + comparison keys are in-script`, () => {
      for (const k of PRIORITY) expect(cfg.script.test(cfg.m.results[k]), `${code}.results.${k}`).toBe(true);
      for (const k of COMPARE_PRIORITY) expect(cfg.script.test(cfg.m.compare[k]), `${code}.compare.${k}`).toBe(true);
      expect(cfg.script.test(cfg.m.gating.pdfCta), `${code}.gating.pdfCta (doctor PDF button)`).toBe(true);
      // Part A / Part B headings + cannot-tell heading differ from English.
      for (const k of ["summaryStandOut", "summaryReadTogether", "summaryCannotTell", "triageTimely"]) {
        expect(cfg.m.results[k], `${code}.${k} translated`).not.toBe(EN.results[k]);
      }
    });
  }

  it("Arabic is the (only) RTL locale; the results page sets dir from the locale", () => {
    expect([...RTL_LOCALES]).toEqual(["ar"]);
    expect(localeDir("ar")).toBe("rtl");
    const page = read("app/(app)/results/[id]/page.tsx");
    expect(page).toContain("dir={localeDir(locale)}");
    expect(page).toContain("MESSAGE_LOCALES.has(localePref)");
  });

  it("Arabic 'forward' arrows point left (RTL)", () => {
    expect(LOCALES.ar.m.results.learnMoreArrow).toContain("←");
    expect(LOCALES.ar.m.results.learnMoreArrow).not.toContain("→");
  });
});

describe("NIGHT6 Task 5 — NEGATIVE", () => {
  it("English is unchanged: en → ltr, not a message locale (no cookie switch), untouched file keys", () => {
    expect(localeDir("en")).toBe("ltr");
    expect(MESSAGE_LOCALES.has("en")).toBe(false);
    for (const l of ["hi", "te", "ta", "kn", "ml", "bn", "es", "pt"]) expect(localeDir(l), l).toBe("ltr");
    expect(EN.results.triageTimely).toMatch(/^One or more results are significantly outside/);
  });

  it("T2: every string (5 langs × 263) passes both checkers + a native 'you have X' scan", () => {
    let checked = 0;
    for (const code of CODES) {
      const cfg = LOCALES[code];
      for (const ns of NS) {
        for (const [k, v] of Object.entries(cfg.m[ns])) {
          expect(diagnosticInferenceViolations(v), `${code}.${ns}.${k}`).toHaveLength(0);
          expect(predictionViolations(v), `${code}.${ns}.${k}`).toHaveLength(0);
          expect(cfg.diag.test(v), `${code}.${ns}.${k} native diagnosis phrasing`).toBe(false);
          checked++;
        }
      }
    }
    expect(checked).toBe(5 * 271);
  });

  it("brand + product names are never translated", () => {
    for (const code of CODES) {
      const m = LOCALES[code].m;
      expect(m.results.tabMeera, code).toContain("Meera");
      expect(m.nav.proTag, code).toContain("Pro");
    }
  });
});

describe("NIGHT6 Task 5 — EDGE", () => {
  it("the doctor-PDF cookie path is unaffected: these 5 locales are message locales, not PDF locales", async () => {
    const { PDF_LOCALES } = await import("@/lib/pdf/doctor-summary");
    for (const code of CODES) expect(PDF_LOCALES.has(code), code).toBe(false);
  });

  it("the i18n loader can import every new locale file (dynamic import path)", async () => {
    for (const code of CODES) {
      const mod = (await import(`../locales/${code}.json`)).default as Msgs;
      // Dec 2026: + glance (At a glance box), localize (report in the reader's language),
      // and the namespaces the native upload, waiting and footer surfaces need;
      // + scale (the "Your result" / "Scale" captions on result cards, Dec 2026),
      // + urgent (the "Get help now" box heading on acute-marker guides, Dec 2026);
      // + the 27 Dec features: reading sidebar, share card, voice, manual entry, documents;
      // + the Friends & Family beta (29 Dec): feedback, beta;
      // + 30 Dec: dashboard and consent follow the reader's language.
      const added = [
        "glance", "localize", "upload", "processing", "review", "footer", "disclaimer", "chrome", "scale", "urgent",
        "readingSidebar", "shareCard", "voice", "manual", "documents", "feedback", "beta", "dashboard", "consent", "assistant",
      ];
      expect(Object.keys(mod).sort()).toEqual([...NS, ...added].sort());
    }
  });
});
