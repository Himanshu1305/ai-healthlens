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
    expect(TUMOUR.length).toBe(12);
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
  it("no H1 renames the panel to 'Cancer'; every meta stays ≤155", () => {
    for (const p of TUMOUR) {
      expect(/cancer/i.test(p.h1 ?? ""), `${p.canonical} H1`).toBe(false);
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
