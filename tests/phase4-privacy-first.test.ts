import { describe, it, expect } from "vitest";
import {
  PRIVACY_H1,
  PRIVACY_LEDE,
  DATA_FLOW,
  COMPARISON,
  NEVER_SAY,
  PROMISES,
  PRIVACY_FAQS,
} from "@/content/privacy/privacy-first";
import { faqPage } from "@/lib/seo/jsonld";

// Every banned absolute — this page especially must contain none of them, even
// in the "what we will never say" section (which paraphrases to disavow).
const BANNED_ABSOLUTES = [
  "never leaves your device",
  "never goes to the internet",
  "never goes online",
  "fully offline",
  "we never see your data",
  "zero-knowledge",
  "zero knowledge",
  "end-to-end encrypted",
  "100% secure",
  "completely safe",
];
const BANNED_MARKETING =
  /\b(diagnose|cure|treat|screen for|detect disease|AI doctor|medically reviewed|doctor-approved)\b/i;

function allText(): string {
  return [
    PRIVACY_H1,
    PRIVACY_LEDE,
    ...DATA_FLOW.map((s) => `${s.title} ${s.body}`),
    ...COMPARISON.map((r) => `${r.aspect} ${r.chatbot} ${r.healthlens}`),
    ...NEVER_SAY,
    ...PROMISES,
    ...PRIVACY_FAQS.flatMap((f) => [f.q, f.a]),
  ]
    .join(" ")
    .toLowerCase();
}

describe("phase 4 — privacy-first content", () => {
  it("has the 7-step data flow, in order", () => {
    expect(DATA_FLOW).toHaveLength(7);
    expect(DATA_FLOW.map((s) => s.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("states plainly the new flow: read on our own server, only numbers to Gemini (Day 9)", () => {
    const text = allText();
    // Day 9: Document AI is gone — no third-party reading service is named.
    expect(text).not.toContain("document ai");
    // Text extraction is now on our own server; the AI is Gemini; and it stays
    // honest that the anonymous numbers go over the internet.
    expect(text).toContain("our own server");
    expect(text).toContain("gemini");
    expect(text).toContain("internet");
  });

  it("has a comparison table covering the key design differences", () => {
    expect(COMPARISON.length).toBeGreaterThanOrEqual(6);
    const aspects = COMPARISON.map((r) => r.aspect.toLowerCase()).join(" ");
    expect(aspects).toContain("high"); // deciding a value is 'high'
    expect(aspects).toContain("critical");
    expect(aspects).toContain("training");
    // no row uses a red/critical status — only good | warn
    for (const r of COMPARISON) {
      expect(["good", "warn"]).toContain(r.chatbotStatus);
      expect(["good", "warn"]).toContain(r.healthlensStatus);
    }
  });

  it("has a 'what we will never say' honesty section and the T2 promises", () => {
    expect(NEVER_SAY.length).toBeGreaterThanOrEqual(3);
    // RANGES C9 — the encryption + provider-certification promises moved to
    // /security, so /privacy-first keeps the journey-level promises only.
    expect(PROMISES.length).toBeGreaterThanOrEqual(5);
  });

  it("has ≥6 FAQ including internet + the compliance (privacy-laws) question", () => {
    expect(PRIVACY_FAQS.length).toBeGreaterThanOrEqual(6);
    const qs = PRIVACY_FAQS.map((f) => f.q.toLowerCase()).join(" ");
    expect(qs).toContain("internet");
    // RANGES C7 — the compliance question is "Which privacy laws apply", not "Is
    // this HIPAA compliant"; DPDP/GDPR/HIPAA are covered confidently in the answer.
    expect(qs).toContain("which privacy laws apply");
    expect(qs).not.toContain("is this hipaa compliant");
    const compliance = PRIVACY_FAQS.find((f) => /privacy laws apply/i.test(f.q))!;
    expect(compliance.a).toMatch(/DPDP Act 2023/);
    expect(compliance.a).toMatch(/GDPR/);
    expect(compliance.a).toMatch(/HIPAA governs US healthcare/);
  });

  it("contains ZERO banned absolutes and zero banned marketing terms", () => {
    const text = allText();
    for (const phrase of BANNED_ABSOLUTES) {
      expect(text.includes(phrase), `contains "${phrase}"`).toBe(false);
    }
    expect(BANNED_MARKETING.test(text)).toBe(false);
  });

  it("FAQPage schema is valid", () => {
    const schema = faqPage(PRIVACY_FAQS);
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity.length).toBe(PRIVACY_FAQS.length);
  });
});
