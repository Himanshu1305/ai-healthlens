/**
 * tests/fixes5-markers.test.ts — FIXES5 Part B, Phase 7: the tumour-marker
 * category standard, scanned per marker. The verify:content gate enforces C1-C6
 * globally; this locks the specific safety rules per fact so a future edit cannot
 * quietly weaken one page.
 */
import { describe, it, expect } from "vitest";
import markers from "@/content/parameters/facts/tumour-markers.json";
import { TUMOUR_MARKER_BANNER } from "@/content/parameters/types";

interface Cause { cause: string; source?: { body?: string; document?: string; url?: string } }
interface Marker {
  canonical: string;
  isTumourMarker?: boolean;
  publishEnv?: string;
  panel: string;
  cannotTellYou?: string;
  purpose?: string;
  benignCauses?: Cause[];
  seriousCauses?: Cause[];
  trendNote?: string;
  highMeans?: string;
  lowMeans?: string;
  questionGroups?: Array<{ group: string; questions: string[] }>;
  valueBandSets?: unknown[];
}

const ALL = markers as unknown as Marker[];
// The eight authored this session (the four PSA/CA-125 pages shipped earlier).
const NEW = ["CEA", "CA 19-9", "AFP", "HE4", "CA 15-3", "CA 27-29", "Thyroglobulin", "Calcitonin"];

describe("fixes5 markers — positive (C1-C6 per marker)", () => {
  it("every tumour marker is on the tumour panel and flagged as one", () => {
    for (const m of ALL) {
      expect(m.isTumourMarker, m.canonical).toBe(true);
      expect(m.panel, m.canonical).toBe("tumour");
    }
  });

  for (const canonical of NEW) {
    const m = ALL.find((x) => x.canonical === canonical)!;
    it(`${canonical}: cannotTellYou leads and is cited (C1)`, () => {
      expect(m, canonical).toBeTruthy();
      expect(m.cannotTellYou?.trim()).toBeTruthy();
      expect(m.cannotTellYou!).toMatch(/\[[^\]]+\]/); // an inline [Body, year] citation
    });

    it(`${canonical}: benign causes exist and every cause (benign + serious) is cited (C2)`, () => {
      expect((m.benignCauses ?? []).length, `${canonical} benignCauses`).toBeGreaterThan(0);
      expect((m.seriousCauses ?? []).length, `${canonical} seriousCauses`).toBeGreaterThan(0);
      for (const list of [m.benignCauses ?? [], m.seriousCauses ?? []]) {
        for (const c of list) {
          expect(c.cause?.trim(), canonical).toBeTruthy();
          expect(c.source?.body?.trim(), `${canonical}: "${c.cause?.slice(0, 24)}"`).toBeTruthy();
          expect(c.source?.document?.trim(), `${canonical}: "${c.cause?.slice(0, 24)}"`).toBeTruthy();
          if (c.source?.url) expect(c.source.url).toMatch(/^https:\/\/\S+$/);
        }
      }
    });

    it(`${canonical}: a trend note is present (C3)`, () => {
      expect(m.trendNote?.trim(), canonical).toBeTruthy();
    });
  }

  it("the exact category banner constant exists (C4)", () => {
    expect(TUMOUR_MARKER_BANNER).toMatch(/complex/i);
    expect(TUMOUR_MARKER_BANNER).toMatch(/doctor or specialist/i);
  });
});

describe("fixes5 markers — negative (safety)", () => {
  const scanText = (m: Marker) =>
    [m.cannotTellYou, m.purpose, m.highMeans, m.lowMeans, m.trendNote,
     ...(m.benignCauses ?? []).map((c) => c.cause),
     ...(m.seriousCauses ?? []).map((c) => c.cause)].filter(Boolean).join(" ").toLowerCase();

  for (const canonical of NEW) {
    const m = ALL.find((x) => x.canonical === canonical)!;

    it(`${canonical}: makes no diagnostic statement about the reader`, () => {
      const t = scanText(m);
      expect(t).not.toMatch(/you have cancer|means you have|you probably have|this is cancer/);
      expect(t).not.toMatch(/\bdiagnos/); // no diagnosis language
    });

    it(`${canonical}: states no probability or risk percentage`, () => {
      const t = scanText(m);
      // No bare statistic ("30%", "1 in 4 chance") — no invented numbers.
      expect(t).not.toMatch(/\d+\s?%/);
      expect(t).not.toMatch(/\d+\s+in\s+\d+\s+(chance|risk|people with)/);
    });

    it(`${canonical}: carries no invented value band`, () => {
      expect(m.valueBandSets ?? []).toHaveLength(0);
    });

    it(`${canonical}: no question asks the doctor to explain the test the page already explains`, () => {
      // Actionable, patient-voice questions are the FIXES4 standard. The banned
      // shape is asking the doctor to re-explain the test itself ("how do you read
      // mine", "what does this test measure") — NOT "could <benign cause> explain
      // my result?", which is a good question about a specific cause.
      const qs = (m.questionGroups ?? []).flatMap((g) => g.questions).join(" ").toLowerCase();
      expect(qs).not.toMatch(/how do you read|how would you read|read mine|what does this test measure|what is this test|what would you suggest/);
    });
  }
});

describe("fixes5 markers — edge", () => {
  it("held-back markers (if any remain staging) are honestly gated, not deleted", () => {
    const staging = ALL.filter((m) => m.publishEnv === "staging").map((m) => m.canonical);
    // Whatever is staging still exists as a full, standard-meeting object.
    for (const c of staging) {
      const m = ALL.find((x) => x.canonical === c)!;
      expect(m.cannotTellYou?.trim(), c).toBeTruthy();
      expect((m.benignCauses ?? []).length, c).toBeGreaterThan(0);
    }
  });
});
