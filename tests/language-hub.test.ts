/**
 * tests/language-hub.test.ts — the per-parameter language hub (Language Hub session,
 * Task 1). Validates the shared discovery helper (content/i18n/hub.ts) and the hub
 * route source: English is always live, only PUBLISHED languages show, no flag
 * emoji, no invented language, x-default points to the hub, and a slug with zero
 * native versions redirects to English.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import {
  liveLanguagesFor,
  languageCountFor,
  parametersWithLanguages,
  COMING_SOON,
  LANG_NAMES,
} from "@/content/i18n/hub";
import { publishedLangPages, LANG_CODES } from "@/content/i18n/data";
import { publishedParameterPages } from "@/content/parameters/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const hubRoute = readFileSync(
  join(root, "app/parameters/[slug]/languages/page.tsx"),
  "utf8",
);
const helper = readFileSync(join(root, "content/i18n/hub.ts"), "utf8");

// A flag emoji is a Regional-Indicator pair (U+1F1E6–U+1F1FF).
const FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;
const NATIVE_SCRIPT = {
  hi: /[ऀ-ॿ]/, // Devanagari
  te: /[ఀ-౿]/, // Telugu
  kn: /[ಀ-೿]/, // Kannada
  ml: /[ഀ-ൿ]/, // Malayalam
  ta: /[஀-௿]/, // Tamil
};

describe("Language Hub Task 1 — positive", () => {
  it("hemoglobin shows English + all 5 Indian languages, English first", () => {
    const live = liveLanguagesFor("hemoglobin");
    const codes = live.map((l) => l.code);
    expect(codes[0]).toBe("en");
    for (const c of ["en", "hi", "te", "kn", "ml", "ta"]) expect(codes).toContain(c);
    expect(languageCountFor("hemoglobin")).toBe(6);
  });

  it("each live language has a correct href", () => {
    const byCode = Object.fromEntries(liveLanguagesFor("hemoglobin").map((l) => [l.code, l.href]));
    expect(byCode.en).toBe("/parameters/hemoglobin");
    expect(byCode.hi).toBe("/hi/parameters/hemoglobin");
    expect(byCode.te).toBe("/te/parameters/hemoglobin");
    expect(byCode.ta).toBe("/ta/parameters/hemoglobin");
  });

  it("each live Indic language name is in its native script", () => {
    const live = liveLanguagesFor("hemoglobin");
    for (const [code, re] of Object.entries(NATIVE_SCRIPT)) {
      const l = live.find((x) => x.code === code)!;
      expect(re.test(l.native), `${code} native "${l.native}"`).toBe(true);
    }
  });

  it("the hub route sets x-default to the hub URL, not English", () => {
    expect(hubRoute).toMatch(/languages\["x-default"\]\s*=\s*hub/);
    // canonical is the hub itself.
    expect(hubRoute).toMatch(/canonical:\s*hub/);
  });

  it("coming-soon is Spanish + Portuguese (native names, no check needed)", () => {
    expect(COMING_SOON.map((l) => l.code).sort()).toEqual(["es", "pt"]);
    expect(COMING_SOON.find((l) => l.code === "es")!.native).toBe("Español");
    expect(COMING_SOON.find((l) => l.code === "pt")!.native).toBe("Português");
  });

  it("the hub renders a back link to the English parameter page", () => {
    expect(hubRoute).toMatch(/hub-back-link/);
    expect(hubRoute).toMatch(/href=\{`\/parameters\/\$\{slug\}`\}/);
  });
});

describe("Language Hub Task 1 — negative (critical)", () => {
  it("a language NOT published for a slug does not appear as live", () => {
    // Pick a real parameter that has NO native language version.
    const noLang = publishedParameterPages().find((p) => languageCountFor(p.slug) === 1);
    expect(noLang, "expected at least one English-only parameter").toBeTruthy();
    expect(liveLanguagesFor(noLang!.slug).map((l) => l.code)).toEqual(["en"]);
  });

  it("no flag emoji anywhere in the hub route or helper", () => {
    expect(FLAG_RE.test(hubRoute)).toBe(false);
    expect(FLAG_RE.test(helper)).toBe(false);
  });

  it("no invented language — every code is en, hi, a LANG_CODE, or coming-soon", () => {
    const allowed = new Set(["en", "hi", ...LANG_CODES, ...COMING_SOON.map((l) => l.code)]);
    for (const code of Object.keys(LANG_NAMES)) expect(allowed.has(code)).toBe(true);
    // And the live set for a real slug never contains an unknown code.
    for (const l of liveLanguagesFor("hemoglobin")) expect(allowed.has(l.code)).toBe(true);
  });

  it("a slug with zero native versions redirects to the English page", () => {
    // The route imports redirect and calls it when live.length <= 1.
    expect(hubRoute).toMatch(/redirect\(`\/parameters\/\$\{slug\}`\)/);
    expect(hubRoute).toMatch(/live\.length\s*<=\s*1/);
  });

  it("live-language matching honours published state for te/kn/ml/ta", () => {
    // Sanity: helper's live set for a slug matches publishedLangPages membership.
    for (const code of LANG_CODES) {
      const has = publishedLangPages(code).some((p) => p.slug === "hemoglobin" || p.enSlug === "hemoglobin");
      const inLive = liveLanguagesFor("hemoglobin").some((l) => l.code === code);
      expect(inLive).toBe(has);
    }
  });
});

describe("Language Hub Task 1 — edge", () => {
  it("chip row lists other multi-language parameters (40+ safe, no dupes)", () => {
    const chips = parametersWithLanguages();
    expect(chips.length).toBeGreaterThan(1);
    expect(new Set(chips).size).toBe(chips.length); // no duplicates
    expect(chips).toContain("hemoglobin");
  });

  it("hub uses wrap-friendly layout (break-words + flex-wrap chip row)", () => {
    expect(hubRoute).toMatch(/break-words/); // long native names wrap
    expect(hubRoute).toMatch(/flex-wrap/); // chip row wraps at 390px
  });

  it("coming-soon cards carry no href (not clickable)", () => {
    // The coming-soon block renders <li> with a span, never a Link/href.
    const block = hubRoute.slice(
      hubRoute.indexOf('data-testid="hub-coming-soon"'),
      hubRoute.indexOf('data-testid="other-params"'),
    );
    expect(block).not.toMatch(/href/);
  });
});
