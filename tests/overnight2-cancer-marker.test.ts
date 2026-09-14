/**
 * tests/overnight2-cancer-marker.test.ts — OVERNIGHT2 Task 5: "cancer marker"
 * terminology on all 12 tumour-marker pages. Each must name "cancer marker" in body
 * copy AND carry a dedicated "Is X a cancer marker?" FAQ — while the H1 stays
 * "Tumour markers" (never "Cancer") and no meta exceeds 155 chars.
 */
import { describe, it, expect } from "vitest";
import { publishedParameterPages } from "@/content/parameters/data";

const TUMOUR = publishedParameterPages().filter((p) => p.panel === "tumour");

describe("OVERNIGHT2 Task 5 — positive", () => {
  it("all 12 tumour markers are present", () => {
    // NIGHT23 Task 21 added CA 72-4 to the tumour panel → 13 markers.
    expect(TUMOUR.length).toBe(16); // NIGHT5 Task 8-10: +CYFRA 21-1, NSE, Chromogranin A
  });

  it("each names 'cancer marker' in body copy and in a dedicated FAQ", () => {
    for (const p of TUMOUR) {
      const body = [p.purpose, p.inPlainWords, p.whatItIs].filter(Boolean).join(" ");
      expect(/cancer marker/i.test(body), `${p.canonical} body`).toBe(true);
      const faq = p.faqs.find((f) => /is .* a cancer marker\?/i.test(f.q));
      expect(faq, `${p.canonical} FAQ`).toBeTruthy();
      expect(/cancer marker/i.test(faq!.a), `${p.canonical} FAQ answer`).toBe(true);
    }
  });
});

describe("OVERNIGHT2 Task 5 — negative", () => {
  it("the panel stays 'tumour' (H1 is panel-driven 'Tumour markers'); every meta stays ≤155", () => {
    for (const p of TUMOUR) {
      // H1 is rendered from the panel, which we never touch — assert it is unchanged.
      expect(p.panel, `${p.canonical} panel`).toBe("tumour");
      // No fact field renames itself to "Cancer …" in its lay/canonical name.
      expect(/^cancer\b/i.test(p.layTerm ?? ""), `${p.canonical} layTerm`).toBe(false);
      expect(p.metaDescription.length, `${p.canonical} meta`).toBeLessThanOrEqual(155);
    }
  });

  it("the cancer-marker FAQ makes no diagnosis or treatment claim", () => {
    const BANNED = /\bdiagnos(?:e|es|ed|ing)\b|\btreats?\b|\bcures?\b|you have cancer/i;
    for (const p of TUMOUR) {
      const faq = p.faqs.find((f) => /cancer marker/i.test(f.q))!;
      expect(BANNED.test(faq.a), `${p.canonical}: ${faq.a.match(BANNED)?.[0]}`).toBe(false);
    }
  });
});
