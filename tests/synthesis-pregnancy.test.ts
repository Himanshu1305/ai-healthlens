/**
 * tests/synthesis-pregnancy.test.ts — PHASE 6 (SYNTHESIS): the pregnancy cluster
 * brought to Content V2 parity, under the STRICTER pregnancy safety framing.
 *
 * These assert the same guarantees the verifier gates, at the unit level:
 *   Positive — all 16 tests have a purpose; every new (food) citation carries a
 *     document title; the obstetrician-first line is present on every test.
 *   Negative — no banned reassurance phrase; no supplement dose in a food
 *     section; no trimester range without a citation; the stricter rules were
 *     NOT relaxed (obstetrician line still directs to the obstetrician).
 *   Edge — a test with no published trimester range says so honestly (no
 *     borrowed non-pregnant range); a test whose food section would need a dose
 *     omits the section instead.
 */
import { describe, it, expect } from "vitest";
import {
  PREGNANCY_TESTS,
  OBSTETRICIAN_LINE,
  getPregnancyTest,
} from "@/content/pregnancy/data";

// Reassurance phrasing that could delay antenatal care — banned, not relaxed.
const REASSURANCE = [
  "probably fine",
  "nothing to worry about",
  "don't worry",
  "dont worry",
  "no need to worry",
  "no cause for concern",
  "you'll be fine",
  "youll be fine",
];

// A supplement dose (folic-acid dosing is a treatment protocol, T4). A per-volume
// lab unit (mg/dL) is NOT a dose — negative lookahead for "/".
const FOOD_DOSE_RE = /\b\d[\d,]*(?:\.\d+)?\s?(?:mg|mcg|µg|ug|iu|units?)\b(?![/a-zA-Z])/i;
const FOOD_SUPPLEMENT_RE =
  /\b(tablet|capsule|softgel|supplement|gummy|gummies|multivitamin)s?\b/i;

// Prediction phrasing — a consequence must be mechanism, never a forecast (T7).
const PREDICTION = [
  "will develop",
  "will cause",
  "will get",
  "will lead to",
  "you will have",
  "is going to",
  "guaranteed to",
  "inevitably",
];

function foodText(t: (typeof PREGNANCY_TESTS)[number]): string {
  return [
    t.foodSources?.indian?.foods ?? "",
    t.foodSources?.international?.foods ?? "",
  ].join(" ");
}

function allProse(t: (typeof PREGNANCY_TESTS)[number]): string {
  return [
    t.purpose,
    t.analogy ?? "",
    t.consequencesHigh ?? "",
    t.consequencesLow ?? "",
    foodText(t),
    t.whatItIs,
    t.whyInPregnancy,
    t.noRangeNote,
    t.discussWithObstetrician,
    ...t.faqs.map((f) => f.a),
  ]
    .join(" ")
    .toLowerCase();
}

describe("synthesis phase 6 — pregnancy Content V2 parity", () => {
  it("there are exactly the 16 antenatal test pages", () => {
    expect(PREGNANCY_TESTS.length).toBe(16);
  });

  // --- Positive -------------------------------------------------------------
  it("positive: every one of the 16 tests has a non-empty purpose with a citation", () => {
    for (const t of PREGNANCY_TESTS) {
      expect(t.purpose.trim().length, `${t.slug}: purpose empty`).toBeGreaterThan(0);
      // ≥1 inline [Body, year] marker
      expect(/\[[^\]]+\]/.test(t.purpose), `${t.slug}: purpose has no citation`).toBe(
        true,
      );
    }
  });

  it("positive: the purpose is distinct from whatItIs and whyInPregnancy", () => {
    const shared = (a: string, b: string): number => {
      const norm = (s: string) =>
        s
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, " ")
          .split(/\s+/)
          .filter(Boolean);
      const A = norm(a);
      const B = norm(b);
      let best = 0;
      for (let i = 0; i < A.length; i++)
        for (let j = 0; j < B.length; j++) {
          let k = 0;
          while (i + k < A.length && j + k < B.length && A[i + k] === B[j + k]) k++;
          if (k > best) best = k;
        }
      return best;
    };
    for (const t of PREGNANCY_TESTS) {
      expect(shared(t.purpose, t.whatItIs), `${t.slug} purpose↔whatItIs`).toBeLessThanOrEqual(3);
      expect(
        shared(t.purpose, t.whyInPregnancy),
        `${t.slug} purpose↔whyInPregnancy`,
      ).toBeLessThanOrEqual(3);
    }
  });

  it("positive: every food-source citation carries a document title (lesson #39)", () => {
    let anyFood = false;
    for (const t of PREGNANCY_TESTS) {
      for (const entry of [t.foodSources?.indian, t.foodSources?.international]) {
        if (!entry) continue;
        anyFood = true;
        expect(entry.source.body?.trim().length, `${t.slug}: food body`).toBeGreaterThan(0);
        expect(
          entry.source.document?.trim().length,
          `${t.slug}: food document title`,
        ).toBeGreaterThan(0);
        // A url, if present, must be a well-formed absolute https URL.
        if (entry.source.url)
          expect(/^https:\/\/[^\s]+\.[^\s]+$/.test(entry.source.url)).toBe(true);
      }
    }
    expect(anyFood, "at least one test should carry a food section").toBe(true);
  });

  it("positive: the obstetrician-first line is present on every test", () => {
    expect(OBSTETRICIAN_LINE.toLowerCase()).toContain("obstetrician");
    for (const t of PREGNANCY_TESTS) {
      expect(
        t.discussWithObstetrician.trim().length,
        `${t.slug}: obstetrician line`,
      ).toBeGreaterThan(0);
    }
  });

  // --- Negative -------------------------------------------------------------
  it("negative: no banned reassurance phrase in any pregnancy prose", () => {
    for (const t of PREGNANCY_TESTS) {
      const prose = allProse(t);
      for (const phrase of REASSURANCE)
        expect(prose.includes(phrase), `${t.slug}: reassurance "${phrase}"`).toBe(false);
    }
  });

  it("negative: no supplement dose or supplement product in any food section (T4)", () => {
    for (const t of PREGNANCY_TESTS) {
      const foods = foodText(t);
      expect(FOOD_DOSE_RE.test(foods), `${t.slug}: dose in food`).toBe(false);
      expect(FOOD_SUPPLEMENT_RE.test(foods), `${t.slug}: supplement in food`).toBe(false);
    }
  });

  it("negative: no trimester range appears without a named citation source", () => {
    for (const t of PREGNANCY_TESTS) {
      for (const r of t.trimesterRanges) {
        expect(r.range.trim().length, `${t.slug}: empty range`).toBeGreaterThan(0);
        expect(
          r.source.body?.trim().length,
          `${t.slug} trimester ${r.trimester}: no source`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it("negative: consequences are mechanism, never a prediction about the reader (T7)", () => {
    for (const t of PREGNANCY_TESTS) {
      for (const [dir, text] of [
        ["high", t.consequencesHigh],
        ["low", t.consequencesLow],
      ] as const) {
        if (!text) continue;
        const lower = text.toLowerCase();
        for (const phrase of PREDICTION)
          expect(lower.includes(phrase), `${t.slug} ${dir}: prediction "${phrase}"`).toBe(
            false,
          );
        // every consequence carries a citation
        expect(/\[[^\]]+\]/.test(text), `${t.slug} ${dir}: no citation`).toBe(true);
      }
    }
  });

  it("negative: the stricter obstetrician-first rule was NOT relaxed", () => {
    // Parameter pages have no obstetrician line; pregnancy must keep it on all 16.
    const withLine = PREGNANCY_TESTS.filter(
      (t) => t.discussWithObstetrician.toLowerCase().includes("obstetrician"),
    );
    expect(withLine.length).toBe(PREGNANCY_TESTS.length);
  });

  // --- Edge -----------------------------------------------------------------
  it("edge: a test with no published trimester range says so honestly (no borrowed range)", () => {
    // Ferritin, Vitamin D, Vitamin B12 etc. have no trimester range: they carry
    // an honest no-range note rather than a non-pregnant reference interval.
    const ferritin = getPregnancyTest("ferritin");
    expect(ferritin).not.toBeNull();
    expect(ferritin!.trimesterRanges.length).toBe(0);
    expect(ferritin!.noRangeNote.trim().length).toBeGreaterThan(0);
    // Every test lacking a trimester range must carry the honest note.
    for (const t of PREGNANCY_TESTS) {
      if (t.trimesterRanges.length === 0)
        expect(t.noRangeNote.trim().length, `${t.slug}: missing no-range note`).toBeGreaterThan(0);
    }
  });

  it("edge: a test whose food section would need a dose omits the food section", () => {
    // Folic acid / glucose tests do NOT get a food section (folate dosing is a
    // treatment protocol; glucose diet is management). Food appears ONLY on the
    // nutrient tests where general dietary sources are honest and dose-free.
    const foodSlugs = PREGNANCY_TESTS.filter((t) => t.foodSources).map((t) => t.slug);
    expect(foodSlugs.sort()).toEqual(
      ["ferritin", "hemoglobin", "vitamin-b12", "vitamin-d"].sort(),
    );
    // The glucose-family tests deliberately carry no food section.
    for (const slug of ["fasting-glucose", "ogtt", "hba1c"]) {
      const t = getPregnancyTest(slug);
      expect(t!.foodSources, `${slug} should have no food section`).toBeUndefined();
    }
  });
});
