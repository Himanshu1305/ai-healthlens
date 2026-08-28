/**
 * tests/camera-privacy.test.ts — Phase 7: the honest two-path privacy
 * disclosure. The page must describe BOTH the PDF path (read on our own server)
 * and the photo path (image sent to Gemini to read the numbers, then deleted),
 * without any banned absolute, and without claiming images are processed with no
 * third party.
 */
import { describe, it, expect } from "vitest";
import {
  PRIVACY_LEDE,
  DATA_FLOW,
  PRIVACY_FAQS,
  NEVER_SAY,
  PROMISES,
} from "@/content/privacy/privacy-first";

// Every AFFIRMATIVE content string (the NEVER_SAY section disavows the banned
// claims by paraphrase and is scanned separately by verify:content).
const AFFIRMATIVE = [
  PRIVACY_LEDE,
  ...DATA_FLOW.flatMap((s) => [s.title, s.body]),
  ...PRIVACY_FAQS.flatMap((f) => [f.q, f.a]),
  ...PROMISES,
].join("\n");

describe("privacy two-path disclosure — positive", () => {
  it("describes BOTH the PDF path and the photo path", () => {
    expect(AFFIRMATIVE).toMatch(/\bPDF\b/);
    expect(AFFIRMATIVE).toMatch(/\bphoto\b/i);
  });

  it("states that a photograph goes to Gemini to be read", () => {
    // The photo path and Gemini must appear TOGETHER (a photo step/FAQ naming it).
    const photoAboutGemini = [
      ...DATA_FLOW.map((s) => s.body),
      ...PRIVACY_FAQS.map((f) => f.a),
      PRIVACY_LEDE,
    ].some((txt) => /photo|image/i.test(txt) && /gemini/i.test(txt));
    expect(photoAboutGemini).toBe(true);
  });

  it("states the deletion timing for the original (PDF or photo)", () => {
    const deletion = DATA_FLOW.find((s) => /deletion of the original/i.test(s.title));
    expect(deletion).toBeDefined();
    expect(deletion!.body).toMatch(/deleted within seconds/i);
    expect(deletion!.body).toMatch(/PDF|photo/i);
  });
});

describe("privacy two-path disclosure — negative", () => {
  const BANNED = [
    /never leaves your (device|phone)/i,
    /stays (only )?on your device/i,
    /fully offline/i,
    /zero.?knowledge/i,
    /end.to.end encrypted/i,
    /100% secure/i,
    /completely safe/i,
  ];

  it("uses no banned absolute in the affirmative content", () => {
    for (const re of BANNED) {
      expect(AFFIRMATIVE, `banned: ${re}`).not.toMatch(re);
    }
  });

  it("does NOT claim images are processed without a third party", () => {
    // Wherever the photo/image path is described, it must name the third party
    // (Gemini) rather than claim no outside service reads it.
    const photoClaims = [
      ...DATA_FLOW.map((s) => s.body),
      ...PRIVACY_FAQS.map((f) => f.a),
    ].filter((txt) => /\bphoto\b|\bimage\b/i.test(txt));
    expect(photoClaims.length).toBeGreaterThan(0);
    for (const txt of photoClaims) {
      // No "no third party / no outside reader" claim attached to the image path.
      if (/no (third party|outside)/i.test(txt)) {
        // Only allowed if it is specifically scoping the PDF, not the photo.
        expect(txt).toMatch(/PDF/);
      }
    }
  });

  it("keeps the 'what we will never say' disavowal section", () => {
    expect(NEVER_SAY.length).toBeGreaterThanOrEqual(3);
    // It disavows the on-device claim honestly (mentions Gemini).
    expect(NEVER_SAY.join("\n")).toMatch(/gemini/i);
  });
});
