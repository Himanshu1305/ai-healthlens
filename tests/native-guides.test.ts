/**
 * The native guide pages (content/i18n). Strict rules (scripts/native-lib.ts)
 * apply to new and rewritten pages; older ones are only checked for shape.
 */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  LANGS, ROOT, checkLanguage, checkPage, loadPages, nativeShare, numbersIn, prioritySlugs,
  rangeFactFor, sidecarPath, type NativePage, type Sidecar,
} from "@/scripts/native-lib";
import { getParameterPage, publishedParameterPages } from "@/content/parameters/data";
import { getLangPage } from "@/content/i18n/data";
import { getHindiParameter } from "@/content/hi/parameters";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";
import sitemap from "@/app/sitemap";
import { isReviewPending } from "@/lib/parameters/review-pending";
import existing from "./fixtures/native-existing-slugs.json";

const en = getParameterPage("hemoglobin")!;
const RANGE = rangeFactFor(en);

/** A tiny page for the checker itself. It is not real content. */
const FIXTURE: NativePage = {
  lang: "es",
  slug: "hemoglobin",
  enSlug: "hemoglobin",
  testName: en.canonical,
  h1: "Hemoglobina: qué es",
  metaDescription: "Qué mide la hemoglobina en tu análisis y qué puedes preguntar a tu doctor.",
  intro: "La hemoglobina lleva oxígeno en tu sangre.",
  whatItMeasures: "Este test mide cuánta hemoglobina hay en tu sangre.",
  rangeFact: RANGE,
  citation: en.citation,
  lowMeans: "Si sale baja, tu doctor mira otros datos.",
  highMeans: "Si sale alta, tu doctor mira otros datos.",
  cannotTellYou: "Un solo número no lo dice todo.",
  faqs: Array.from({ length: 5 }, () => ({ q: "¿Qué es?", a: "Es una proteína de tu sangre." })),
  lastReviewed: "2026-12-29",
  publishEnv: "production",
};
const SIDE: Sidecar = {
  lowMeans: "If it is low, your doctor looks at other results.",
  highMeans: "If it is high, your doctor looks at other results.",
  cannotTellYou: "One number does not say everything.",
  faqAnswers: Array.from({ length: 5 }, () => "It is a protein in your blood."),
};

describe("checker (tiny fixture)", () => {
  const problems = (page: Partial<NativePage>, side: Sidecar | null = SIDE) =>
    checkPage("es", { ...FIXTURE, ...page }, side).join("\n");

  it("passes a clean page", () => expect(problems({})).toBe(""));
  it("rejects a changed range, a new number and an avoid word", () => {
    expect(problems({ rangeFact: "10–20 g/dL" })).toMatch(/rangeFact must be exactly/);
    expect(problems({ lowMeans: "Menos de 99 es poco." })).toMatch(/number not on the English page: 99/);
    expect(problems({ lowMeans: "Mira tu glucemia." })).toMatch(/avoid word "glucemia"/);
  });
  it("rejects a long sentence and a missing or unsafe sidecar", () => {
    expect(problems({ intro: `${"muy ".repeat(30)}bien.` })).toMatch(/sentence over/);
    expect(problems({}, null)).toMatch(/sidecar file is missing/);
    expect(problems({}, { ...SIDE, lowMeans: "This suggests anaemia." })).toMatch(/T2/);
  });
  it("reads native digits and spots a mostly-English page", () => {
    expect(numbersIn("१३.० और 1,50,000")).toEqual(["13", "150000"]);
    expect(nativeShare("Haemoglobin test is low", "hi")).toBe(0);
  });
});

const pages = Object.fromEntries(
  await Promise.all(LANGS.map(async (l) => [l, await loadPages(l)] as const)),
);
const urls = new Set(sitemap().map((e) => new URL(e.url).pathname));
const find = (lang: string, slug: string) => (lang === "hi" ? getHindiParameter(slug) : getLangPage(lang, slug));

describe.each(LANGS)("%s guides", (lang) => {
  const { old, added } = pages[lang];
  const all = [...old, ...added];

  it("has a sound shape (prints coverage)", () => {
    const covered = new Set(all.map((p) => p.enSlug)).size;
    console.log(`${lang}: ${covered}/${publishedParameterPages().length} covered (${added.length} new pages)`);
    expect(new Set(all.map((p) => p.slug)).size, "unique slugs").toBe(all.length);
    for (const p of all) {
      expect(getParameterPage(p.enSlug), p.slug).not.toBeNull();
      for (const k of ["h1", "intro", "whatItMeasures", "lowMeans", "highMeans", "citation"] as const)
        expect(p[k].trim().length, `${p.slug} ${k}`).toBeGreaterThan(0);
      expect(p.faqs.length, p.slug).toBeGreaterThanOrEqual(4);
      if (lang !== "es" && lang !== "pt")
        expect(nativeShare([p.h1, p.intro, p.lowMeans, p.highMeans].join(" "), lang), `${p.slug} mostly English`).toBeGreaterThan(0.4);
    }
  });

  it("new and rewritten pages pass every writing rule", async () => {
    expect((await checkLanguage(lang)).problems).toEqual([]);
  });

  it("every old URL still resolves, and every page is in the sitemap", () => {
    for (const slug of existing[lang]) expect(find(lang, slug), slug).not.toBeNull();
    // A review-pending English page is noindex and left out of the sitemap, so its native pages are too.
    for (const p of all)
      expect(urls.has(`/${lang}/parameters/${p.slug}`), p.slug).toBe(!isReviewPending(getParameterPage(p.enSlug)));
    for (const u of urls) {
      const m = u.match(new RegExp(`^/${lang}/parameters/(.+)$`));
      if (m) expect(find(lang, m[1]), u).not.toBeNull();
    }
  });
});

describe("safety sidecars", () => {
  it("every sidecar on disk passes the T2 checkers", () => {
    for (const lang of LANGS) {
      const dir = join(ROOT, "content/i18n/_checks", lang);
      for (const f of existsSync(dir) ? readdirSync(dir) : []) {
        const text = Object.values(JSON.parse(readFileSync(sidecarPath(lang, f.replace(/\.json$/, "")), "utf8")) as Sidecar).flat();
        for (const t of text) {
          expect(diagnosticInferenceViolations(t), `${lang}/${f}`).toEqual([]);
          expect(predictionViolations(t), `${lang}/${f}`).toEqual([]);
        }
      }
    }
  });

  it("app code never imports _checks", () => {
    const walk = (p: string): string[] =>
      statSync(p).isDirectory()
        ? readdirSync(p).filter((f) => f !== "_checks").flatMap((f) => walk(join(p, f)))
        : /\.(ts|tsx)$/.test(p) ? [p] : [];
    const files = ["app", "components", "content", "lib", "hooks", "i18n", "middleware.ts"]
      .map((d) => join(ROOT, d)).filter(existsSync).flatMap(walk);
    expect(files.filter((f) => /["'/]_checks/.test(readFileSync(f, "utf8")))).toEqual([]);
    expect(prioritySlugs().length).toBe(publishedParameterPages().length);
  });
});
