/**
 * tests/night6-lang-accordion.test.ts — NIGHT6 Task 2. The 9 /[lang]/parameters
 * index pages render the SAME two-level panel accordion as English /parameters
 * (ParametersBrowser), native labels, Arabic RTL, banner above the accordion,
 * and English /parameters unchanged. (Vitest here cannot transform TSX — tsconfig
 * jsx: preserve — so component behaviour is asserted on source; the rendered DOM
 * is covered by e2e/night6-lang-accordion.spec.ts.)
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { LANG_CODES } from "@/content/i18n/config";
import { langIndexItems, LANG_INDEX_META } from "@/content/i18n/index-meta";
import {
  LANG_ACCORDION_LABELS,
  LANG_PANEL_NAMES,
  PANEL_ORDER,
  formatPanelCount,
} from "@/content/i18n/panel-names";
import { PANELS } from "@/content/parameters/types";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const ALL_LANGS = ["hi", ...LANG_CODES];
const SCRIPT: Record<string, RegExp> = {
  hi: /[ऀ-ॿ]/, te: /[ఀ-౿]/, kn: /[ಀ-೯]/, ml: /[ഀ-ൿ]/, ta: /[஀-௿]/,
  bn: /[ঀ-৿]/, ar: /[؀-ۿ]/, es: /[a-záéíóúñ]/i, pt: /[a-zãõáéíóúç]/i,
};
const browser = read("components/ParametersBrowser.tsx");
const langIndex = read("components/LangParameterIndex.tsx");

describe("NIGHT6 Task 2 — POSITIVE", () => {
  it("every language item (all 9 langs) resolves to at least one English panel", () => {
    for (const lang of ALL_LANGS) {
      for (const it of langIndexItems(lang)) {
        expect(it.panels.length, `${lang}/${it.slug}`).toBeGreaterThan(0);
      }
    }
  });

  it("legacy slugs resolve via the fallback (sgpt-alt → liver, thyroid-profile → thyroid)", () => {
    const te = langIndexItems("te");
    expect(te.find((i) => i.slug === "sgpt-alt")?.panels).toEqual(["liver"]);
    expect(te.find((i) => i.slug === "thyroid-profile")?.panels).toEqual(["thyroid"]);
  });

  it("native panel names + accordion labels exist for all 9 langs, every panel, native script", () => {
    expect(PANEL_ORDER).toEqual(PANELS.map((p) => p.key));
    for (const lang of ALL_LANGS) {
      const labels = LANG_ACCORDION_LABELS[lang];
      expect(labels, lang).toBeTruthy();
      expect(SCRIPT[lang].test(labels.expandAll), `${lang} expandAll`).toBe(true);
      expect(SCRIPT[lang].test(labels.collapseAll), `${lang} collapseAll`).toBe(true);
      expect(formatPanelCount(labels, 7)).toContain("7");
      expect(formatPanelCount(labels, 1)).toContain("1");
      for (const key of PANEL_ORDER) {
        const name = LANG_PANEL_NAMES[lang][key];
        expect(name, `${lang}.${key}`).toBeTruthy();
        expect(SCRIPT[lang].test(name), `${lang}.${key} script`).toBe(true);
      }
    }
  });

  it("LangParameterIndex renders ParametersBrowser (the English accordion) with native labels", () => {
    expect(langIndex).toContain("<ParametersBrowser");
    expect(langIndex).toContain('filterTestId: "lang-index-search"');
    expect(langIndex).toContain('itemTestId: "param-card"');
    expect(langIndex).toContain('itemNameTestId: "param-card-native"');
    expect(langIndex).toContain("LANG_PANEL_NAMES");
    expect(langIndex).toContain("hrefFor");
    // No flat list left behind.
    expect(langIndex).not.toMatch(/filtered\.map/);
  });

  it("the filter is still client-side and matches native H1 + English test name + slug", () => {
    expect(langIndex).toMatch(/it\.h1\.toLowerCase\(\)\.includes\(q\)/);
    expect(langIndex).toMatch(/it\.testName\.toLowerCase\(\)\.includes\(q\)/);
    expect(langIndex).toMatch(/it\.slug\.toLowerCase\(\)\.includes\(q\)/);
    expect(browser).toMatch(/matches\s*\?\s*matches\(p, query\)/);
    // A panel with a match is force-open while filtering (auto-expand) — shared.
    expect(browser).toMatch(/const open = filtering \? matched\.length > 0 : openKeys\.has\(g\.key\)/);
  });

  it("the language banner stays ABOVE the accordion on every language page", () => {
    expect(langIndex.indexOf("<LanguageAvailabilityBanner")).toBeGreaterThan(0);
    expect(langIndex.indexOf("<LanguageAvailabilityBanner")).toBeLessThan(langIndex.indexOf("<ParametersBrowser"));
    for (const l of ALL_LANGS) {
      expect(read(`app/${l}/parameters/page.tsx`)).toContain("bannerText={meta.bannerText}");
    }
  });
});

describe("NIGHT6 Task 2 — RTL (Arabic)", () => {
  it("Arabic meta is rtl; the accordion carries dir + right-aligned filter and cards", () => {
    expect(LANG_INDEX_META.ar.dir).toBe("rtl");
    expect(langIndex).toMatch(/locale=\{\{\s*dir,/);
    expect(browser).toContain('const rtl = locale?.dir === "rtl"');
    expect(browser).toMatch(/rtl \? " text-right" : ""/);
    expect(browser).toMatch(/rtl \? "text-right" : "text-left"/);
    expect(browser).toMatch(/rtl \? "border-r-2" : "border-l-2"/);
  });

  it("EDGE: the chevron is ChevronDown (vertical, direction-neutral) — never Left/Right", () => {
    expect(browser).toContain("<ChevronDown");
    expect(browser).not.toMatch(/ChevronLeft|ChevronRight/);
  });
});

describe("NIGHT6 Task 2 — NEGATIVE (English /parameters unchanged)", () => {
  it("English page still renders <ParametersBrowser groups={groups} /> with no locale", () => {
    expect(read("app/parameters/page.tsx")).toContain("<ParametersBrowser groups={groups} />");
  });

  it("every override defaults to the previous English literal", () => {
    expect(browser).toContain('locale?.filterTestId ?? "parameters-filter"');
    expect(browser).toContain('locale?.noMatchTestId ?? "parameters-nomatch"');
    expect(browser).toContain('locale?.collapseAll ?? "Collapse all"');
    expect(browser).toContain('locale?.expandAll ?? "Expand all"');
    expect(browser).toContain("locale?.hrefFor ?? ((p: BrowserParam) => `/parameters/${p.slug}`)");
    expect(browser).toContain("locale?.showPillarLinks ?? true");
    expect(browser).toContain('`${count} ${count === 1 ? "parameter" : "parameters"}`');
    // English gets no dir attr, no item test ids, no chevron test id.
    expect(browser).toContain("...(locale?.dir ? { dir: locale.dir } : {})");
    expect(browser).toContain('...(locale ? { "data-testid": "panel-chevron" } : {})');
  });
});

describe("NIGHT6 Task 2 — T2 gate on new strings", () => {
  it("every new label passes both checkers (9 langs × 20 strings)", () => {
    let checked = 0;
    for (const lang of ALL_LANGS) {
      const strings = [
        ...Object.values(LANG_ACCORDION_LABELS[lang]),
        ...Object.values(LANG_PANEL_NAMES[lang]),
      ];
      for (const s of strings) {
        expect(diagnosticInferenceViolations(s), s).toEqual([]);
        expect(predictionViolations(s), s).toEqual([]);
        checked++;
      }
    }
    expect(checked).toBe(9 * (4 + 16));
  });
});
