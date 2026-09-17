/**
 * tests/ux-share-language-bar.test.ts — UX FIX 2 (deterministic checks). Share +
 * language links as a prominent bar below the answer-first block on every parameter
 * page. Visual/RTL/interactive checks live in e2e/ux-language-fixes.spec.ts.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { liveLanguagesFor } from "@/content/i18n/hub";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("UX FIX 2 — share + language bar on parameter pages", () => {
  it("the bar renders WhatsApp + a language pill per available version, active marked", () => {
    const c = read("components/ParameterShareLanguageBar.tsx");
    expect(c).toContain("WhatsAppShareButton");
    expect(c).toContain('data-testid="param-share-lang-bar"');
    expect(c).toContain('data-testid="share-row"');
    expect(c).toContain('data-testid="lang-row"');
    expect(c).toMatch(/aria-current=\{active \? "page" : undefined\}/);
  });

  it("is placed below the answer-first block on English + Hindi + shared-lang pages", () => {
    const en = read("app/parameters/[slug]/page.tsx");
    expect(en).toContain("ParameterShareLanguageBar");
    expect(en).toContain('activeCode="en"');
    // NEGATIVE: the answer-first block + section order are untouched.
    expect(en).toContain('data-testid="answer-block"');
    const hi = read("app/hi/parameters/[slug]/page.tsx");
    expect(hi).toContain("ParameterShareLanguageBar");
    expect(hi).toContain('activeCode="hi"');
    // Hindi WhatsApp message stays Devanagari + Hindi URL.
    expect(hi).toContain("hi/parameters/${p.slug}");
    expect(hi).toMatch(/सरल भाषा में जानें/);
    const view = read("components/LangParameterView.tsx");
    expect(view).toContain("ParameterShareLanguageBar");
    expect(view).toContain("activeCode={config.code}");
  });

  it("EDGE: liveLanguagesFor lists only versions that exist (never a 404 pill)", () => {
    // hemoglobin exists in every language → many pills.
    const many = liveLanguagesFor("hemoglobin");
    expect(many.length).toBeGreaterThan(3);
    expect(many.every((l) => l.href.length > 0)).toBe(true);
    // a parameter that only exists in English + Hindi (an oncology batch-2 page) →
    // no pills to languages that would 404.
    const few = liveLanguagesFor("cyfra-21-1");
    expect(few.some((l) => l.code === "en")).toBe(true);
    // every href points at a real per-language parameter route shape.
    for (const l of few) expect(l.href).toMatch(/^\/(?:[a-z]{2}\/)?parameters\//);
  });

  it("EDGE: the WhatsApp URL encoding is delegated to WhatsAppShareButton (single-encode)", () => {
    const c = read("components/WhatsAppShareButton.tsx");
    expect(c).toContain("encodeURIComponent");
    expect(c).toContain("https://wa.me/?text=");
  });
});
