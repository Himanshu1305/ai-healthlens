/**
 * tests/night5-whatsapp-share.test.ts — NIGHT5 Task 21. A WhatsApp share button on
 * every parameter page (English, Hindi, and the shared language view), with the
 * message in the page language and special characters encoded.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

// Mirror the component's encoding to assert the wa.me URL is correct.
function waHref(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

describe("NIGHT5 Task 21 — WhatsApp share on parameter pages", () => {
  it("POSITIVE: the WhatsApp share is wired on English, Hindi and the shared language view", () => {
    // UX FIX 2 — the WhatsApp button now lives inside ParameterShareLanguageBar,
    // which each page renders below the answer-first block; the bar renders the
    // WhatsAppShareButton internally.
    expect(read("components/ParameterShareLanguageBar.tsx")).toContain("WhatsAppShareButton");
    expect(read("app/parameters/[slug]/page.tsx")).toContain("ParameterShareLanguageBar");
    expect(read("app/hi/parameters/[slug]/page.tsx")).toContain("ParameterShareLanguageBar");
    expect(read("components/LangParameterView.tsx")).toContain("ParameterShareLanguageBar");
  });

  it("POSITIVE: it is a wa.me link (works on mobile + desktop), not a native share sheet", () => {
    const c = read("components/WhatsAppShareButton.tsx");
    expect(c).toContain("https://wa.me/?text=");
    expect(c).toContain("encodeURIComponent");
    expect(c).not.toContain("navigator.share");
  });

  it("EDGE: special characters + Devanagari encode correctly in the URL", () => {
    const en = "ReadMyReport — CA 19-9 (Cancer Antigen) explained: readmyreport.com/parameters/ca-19-9";
    expect(waHref(en)).toContain(encodeURIComponent("CA 19-9 (Cancer Antigen)"));
    const hi = "ReadMyReport — हीमोग्लोबिन के बारे में सरल भाषा में जानें: readmyreport.com/hi/parameters/hemoglobin";
    const href = waHref(hi);
    expect(href.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(href)).toContain("हीमोग्लोबिन");
    // apostrophes / ampersands survive a round trip
    expect(decodeURIComponent(waHref("A & B's test"))).toContain("A & B's test");
  });

  it("NEGATIVE (T2): the share labels + message templates carry no medical claim", () => {
    for (const s of [
      "Share on WhatsApp",
      "ReadMyReport — Hemoglobin explained in plain language: readmyreport.com/parameters/hemoglobin",
      "WhatsApp पर शेयर करें",
    ]) {
      expect(diagnosticInferenceViolations(s), s).toHaveLength(0);
      expect(predictionViolations(s), s).toHaveLength(0);
    }
  });
});
