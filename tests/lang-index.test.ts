/**
 * tests/lang-index.test.ts — LANG_INDEX Task 1. The /[lang]/parameters index
 * pages: one per language, native heading + native search placeholder, item list
 * matching langPagesAll, client-side search (no API), and no cross-language leak.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { LANG_CODES } from "@/content/i18n/config";
import { langPagesAll } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { LANG_INDEX_META, langIndexItems } from "@/content/i18n/index-meta";

const root = fileURLToPath(new URL("..", import.meta.url));
const component = readFileSync(join(root, "components/LangParameterIndex.tsx"), "utf8");
const ALL_LANGS = ["hi", ...LANG_CODES];

const SCRIPT: Record<string, RegExp> = {
  hi: /[ऀ-ॿ]/, te: /[ఀ-౿]/, kn: /[ಀ-೯]/, ml: /[ഀ-ൿ]/, ta: /[஀-௿]/,
  bn: /[ঀ-৿]/, ar: /[؀-ۿ]/, es: /[A-Za-zÁÉÍÓÚÑáéíóúñ]/, pt: /[A-Za-zÃÕÁÉÍÓÚÇãõáéíóúç]/,
};

describe("LANG_INDEX Task 1 — positive", () => {
  it("all 9 languages have index metadata + a route file", () => {
    expect(ALL_LANGS.length).toBe(9);
    for (const lang of ALL_LANGS) {
      expect(LANG_INDEX_META[lang], `${lang} meta`).toBeTruthy();
      const route = readFileSync(join(root, `app/${lang}/parameters/page.tsx`), "utf8");
      expect(route).toMatch(new RegExp(`const LANG = "${lang}"`));
    }
  });

  it("index item count matches langPagesAll for the 8 staging langs, HINDI_PARAMETERS for hi", () => {
    for (const lang of LANG_CODES) {
      expect(langIndexItems(lang).length, lang).toBe(langPagesAll(lang).length);
      expect(langIndexItems(lang).length, lang).toBeGreaterThanOrEqual(44);
    }
    // NIGHT4 — Hindi expanded beyond 44; count follows HINDI_PARAMETERS length.
    expect(langIndexItems("hi").length).toBe(HINDI_PARAMETERS.length);
  });

  it("each heading + search placeholder is in the correct native script", () => {
    for (const lang of ALL_LANGS) {
      const m = LANG_INDEX_META[lang];
      expect(SCRIPT[lang].test(m.heading), `${lang} heading script`).toBe(true);
      expect(SCRIPT[lang].test(m.searchPlaceholder), `${lang} placeholder script`).toBe(true);
      expect(m.noResults.trim().length, `${lang} noResults`).toBeGreaterThan(0);
    }
  });

  it("Arabic index is RTL; the rest are LTR", () => {
    expect(LANG_INDEX_META.ar.dir).toBe("rtl");
    for (const lang of ALL_LANGS.filter((l) => l !== "ar")) {
      expect(LANG_INDEX_META[lang].dir, lang).toBe("ltr");
    }
  });
});

describe("LANG_INDEX Task 1 — negative (critical)", () => {
  it("an index never leaks another language's parameters", () => {
    const te = new Set(langIndexItems("te").map((i) => i.h1));
    const es = new Set(langIndexItems("es").map((i) => i.h1));
    for (const h1 of te) expect(es.has(h1), "te h1 leaked into es").toBe(false);
  });

  it("the search filters CLIENT-SIDE — no fetch/API call in the component", () => {
    expect(component).toMatch(/"use client"/);
    expect(component).toMatch(/useState|useMemo/);
    expect(component).not.toMatch(/\bfetch\(/);
    expect(component).not.toMatch(/supabase|generativelanguage|gemini|\/api\//i);
  });

  it("the component filters on native H1 AND English test name, case-insensitive", () => {
    expect(component).toMatch(/toLowerCase\(\)/);
    expect(component).toMatch(/it\.h1\.toLowerCase\(\)\.includes\(q\)/);
    expect(component).toMatch(/it\.testName\.toLowerCase\(\)\.includes\(q\)/);
  });
});

/** A pure re-implementation of the component filter, to exercise search cases. */
function filter(items: { h1: string; testName: string; slug: string }[], q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return items;
  return items.filter(
    (it) =>
      it.h1.toLowerCase().includes(s) ||
      it.testName.toLowerCase().includes(s) ||
      it.slug.toLowerCase().includes(s),
  );
}

describe("LANG_INDEX Task 1 — edge (search behaviour)", () => {
  const te = langIndexItems("te");

  it('"hem" finds Haemoglobin; "TSH" finds TSH', () => {
    expect(filter(te, "hem").some((i) => i.slug === "hemoglobin")).toBe(true);
    expect(filter(te, "TSH").some((i) => i.slug === "tsh")).toBe(true);
  });

  it("a native-script term finds the parameter", () => {
    const hb = te.find((i) => i.slug === "hemoglobin")!;
    const nativeWord = hb.h1.split(/\s+/).find((w) => /[ఀ-౿]/.test(w))!;
    expect(filter(te, nativeWord).some((i) => i.slug === "hemoglobin")).toBe(true);
  });

  it('"zzz" returns nothing; empty shows every page', () => {
    expect(filter(te, "zzz").length).toBe(0);
    expect(filter(te, "").length).toBe(te.length);
  });

  it("Arabic search on testName works (TSH)", () => {
    const ar = langIndexItems("ar");
    expect(filter(ar, "tsh").some((i) => i.slug === "tsh")).toBe(true);
  });
});
