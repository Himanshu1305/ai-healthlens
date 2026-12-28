/**
 * tests/native-homepages.test.ts — Dec 2026: /hi /bn /te /ta /kn /ml /es /pt /ar.
 * Dictionaries are complete, stay educational, every link is real, each route has
 * the right language + direction + SEO, and "/" redirects only with the cookie.
 */
import { describe, it, expect, vi } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { NextRequest, NextResponse } from "next/server";

vi.mock("@/lib/supabase/middleware", () => ({
  updateSession: vi.fn(async () => ({ response: NextResponse.next(), user: null, plan: null, consentComplete: false })),
}));

import { middleware } from "@/middleware";
import sitemap from "@/app/sitemap";
import { HOME_DICTS } from "@/content/home/i18n";
import { HOME_LANGS, htmlLangFor, homeLangFromPath, homeHref } from "@/lib/i18n/home-lang";
import { homeAlternates, homeMetadata } from "@/lib/i18n/home-seo";
import { homeGuides } from "@/lib/i18n/home-guides";
import { guideHref } from "@/lib/i18n/home-format";
import { localeDir } from "@/lib/i18n";
import { PARAMETER_PAGES } from "@/content/parameters/data";
import { BANNED_DRUG_NAMES } from "@/lib/content/citations";
import { DOSAGE_RE, DRUG_RE, SELF_DIAGNOSIS_RE } from "@/lib/content/plain-language";

const read = (p: string) => readFileSync(p, "utf8");

/** Every leaf string as [path, value]. */
function leaves(v: unknown, path = ""): [string, string][] {
  if (typeof v === "string") return [[path, v]];
  return Object.entries(v as object).flatMap(([k, x]) => leaves(x, path ? `${path}.${k}` : k));
}
/** Keys the English page fills from elsewhere, so they are empty there. */
const EMPTY_IN_ENGLISH = new Set(["hero.guides", "questions.sub"]);

describe("home dictionaries", () => {
  const enKeys = leaves(HOME_DICTS.en).map(([k]) => k);

  it.each(HOME_LANGS)("%s has every English key, none empty", (lang) => {
    const entries = leaves(HOME_DICTS[lang]);
    const keys = new Set(entries.map(([k]) => k));
    // library.blog holds short titles for blog links; English uses the article titles.
    expect(enKeys.filter((k) => !keys.has(k))).toEqual([]);
    expect([...keys].filter((k) => !enKeys.includes(k) && !k.startsWith("library.blog."))).toEqual([]);
    // "" is the "no tag" value on a tool card.
    const empty = entries.filter(([k, v]) => !v.trim() && !/^more\.items\.\d+\.tag$/.test(k));
    expect(empty).toEqual([]);
  });

  it("English is only empty where the page supplies the words", () => {
    const empty = leaves(HOME_DICTS.en).filter(([k, v]) => !v.trim() && !/^more\.items\.\d+\.tag$/.test(k));
    expect(empty.every(([k]) => EMPTY_IN_ENGLISH.has(k))).toBe(true);
  });

  it.each(["hi", "bn", "te", "ta", "kn", "ml", "ar"] as const)("%s has no English sentences left", (lang) => {
    // Test names, units and brand stay in Latin letters; four words in a row is a sentence.
    const english = leaves(HOME_DICTS[lang]).filter(([, v]) => /(?:\b[a-z]{2,}\b[ ,]+){3}\b[a-z]{2,}\b/i.test(v));
    expect(english).toEqual([]);
  });

  it("the English copy never diagnoses, doses or names a medicine (T2)", () => {
    const bad = leaves(HOME_DICTS.en).filter(
      ([, v]) =>
        SELF_DIAGNOSIS_RE.test(v) ||
        DOSAGE_RE.test(v) ||
        DRUG_RE.test(v) ||
        BANNED_DRUG_NAMES.some((d) => new RegExp(`\\b${d}\\b`, "i").test(v)) ||
        /\byou have (a |an )?(disease|diabetes|anaemia|anemia)|\byour (result|value)s? (indicates?|suggests?|means?|proves?)\b/i.test(v),
    );
    expect(bad).toEqual([]);
  });
});

describe("placeholders", () => {
  /** "{n}", "{price}", or the argument of an ICU "{count, plural, …}". */
  const slots = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]))].sort();
  const strings = (dict: unknown, upload: unknown) => new Map([...leaves(dict, "home"), ...leaves(upload, "upload")]);
  const uploadOf = (lang: string) => JSON.parse(read(`locales/${lang}.json`)).upload;

  it.each(HOME_LANGS)("%s keeps exactly the English {placeholders}", (lang) => {
    const en = strings(HOME_DICTS.en, uploadOf("en"));
    const loc = strings(HOME_DICTS[lang], uploadOf(lang));
    const wrong = [...new Set([...en.keys(), ...loc.keys()])]
      .map((k) => ({ key: k, en: slots(en.get(k) ?? ""), [lang]: slots(loc.get(k) ?? "") }))
      .filter((r) => r.en.join() !== (r[lang] as string[]).join());
    expect(wrong).toEqual([]);
  });
});

describe("native routes", () => {
  it.each(HOME_LANGS)("/%s is a page with its own language, direction and SEO", (lang) => {
    const file = `app/${lang}/page.tsx`;
    expect(existsSync(file)).toBe(true);
    expect(read(file)).toContain(`<NativeHome lang="${lang}" />`);
    expect(localeDir(lang)).toBe(lang === "ar" ? "rtl" : "ltr");
    const meta = homeMetadata(lang);
    expect(meta.title).toBe(HOME_DICTS[lang].meta.title);
    expect(meta.title).not.toBe(HOME_DICTS.en.meta.title);
    expect(meta.alternates?.canonical).toBe(`https://readmyreport.com/${lang}`);
    expect(meta.alternates?.languages).toEqual(homeAlternates());
  });

  it("NativeHome sets lang + dir and builds its own header, body and footer", () => {
    const src = read("components/home/native/NativeHome.tsx");
    expect(src).toContain("<div lang={htmlLang} dir={dir}");
    for (const part of ["<NativeHeader", "<HomeView lang={lang} />", "<SiteFooter lang={lang} />"]) expect(src).toContain(part);
  });

  it("hreflang lists all 10 languages plus x-default → /", () => {
    const alt = homeAlternates();
    expect(Object.keys(alt).sort()).toEqual(["en", ...HOME_LANGS.map(htmlLangFor), "x-default"].sort());
    expect(alt["x-default"]).toBe("https://readmyreport.com/");
    expect(read("app/(marketing)/page.tsx")).toContain("languages: homeAlternates()");
  });

  it("all nine homepages are in the sitemap", () => {
    const paths = sitemap().map((e) => new URL(e.url).pathname);
    for (const lang of HOME_LANGS) expect(paths).toContain(`/${lang}`);
  });

  it("path helpers only match the homepages", () => {
    expect(homeLangFromPath("/ta")).toBe("ta");
    expect(homeLangFromPath("/ta/parameters")).toBeNull();
    expect(homeLangFromPath("/")).toBeNull();
    expect(homeHref("en")).toBe("/");
  });
});

describe("native links resolve", () => {
  const slugs = new Set(PARAMETER_PAGES.map((p) => p.slug));

  it.each(HOME_LANGS)("%s test links go to a real guide (native if published, else English)", (lang) => {
    const guides = homeGuides(lang);
    for (const slug of slugs) {
      const href = guideHref(guides, slug);
      if (guides[slug]) expect(href.startsWith(`/${lang}/parameters/`), href).toBe(true);
      else expect(href).toBe(`/parameters/${slug}`);
    }
    expect(existsSync(`app/${lang}/parameters/page.tsx`)).toBe(true);
    expect(existsSync(`app/${lang}/parameters/[slug]/page.tsx`)).toBe(true);
  });
});

describe("saved-language redirect", () => {
  const call = (url: string, cookie?: string) =>
    middleware(new NextRequest(url, { headers: cookie ? { cookie } : {} }));

  it("sends a returning reader from / to their language, never cached", async () => {
    const res = await call("http://localhost/?ref=x", "rmr_lang_pref=ta");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("http://localhost/ta?ref=x");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("does nothing without the cookie (crawlers), for English, junk, or other pages", async () => {
    for (const [url, cookie] of [
      ["http://localhost/", undefined],
      ["http://localhost/", "rmr_lang_pref=en"],
      ["http://localhost/", "rmr_lang_pref=xx"],
      ["http://localhost/pricing", "rmr_lang_pref=ta"],
      ["http://localhost/hi", "rmr_lang_pref=ta"],
    ] as const) {
      const res = await call(url, cookie);
      expect(res.headers.get("location"), `${url} ${cookie}`).toBeNull();
    }
  });

  it("the choice is saved to localStorage and the cookie together, and English clears it", () => {
    const hook = read("hooks/useLanguagePreference.ts");
    expect(hook).toMatch(/localStorage\.setItem\(KEY, code\)[\s\S]*writeLangCookie\(code\)/);
    expect(read("lib/i18n/lang-cookie.ts")).toMatch(/max-age=0/);
    expect(read("components/LanguageSelector.tsx")).toContain("window.location.assign(homeHref(code))");
  });
});

describe("upload and waiting screens use the saved language", () => {
  it.each(HOME_LANGS)("%s has its own upload, processing and review words", (lang) => {
    const en = JSON.parse(read("locales/en.json"));
    const loc = JSON.parse(read(`locales/${lang}.json`));
    for (const ns of ["upload", "processing", "review", "footer", "disclaimer", "chrome"]) {
      expect(leaves(en[ns]).map(([k]) => k).filter((k) => !leaves(loc[ns] ?? {}).some(([x]) => x === k)), ns).toEqual([]);
    }
  });

  it("the pages read the cookie", () => {
    expect(read("app/(app)/upload/page.tsx")).toContain("savedLocale()");
    expect(read("app/(app)/results/[id]/page.tsx")).toContain('namespaces={["processing"]}');
  });
});
