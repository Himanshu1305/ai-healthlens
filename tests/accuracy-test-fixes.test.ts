/**
 * 1 Jan 2027 — two bugs found by the public accuracy test (made-up 24-test report):
 *   1. a patient named "Test" turned "Testosterone" into "[redacted]osterone";
 *   2. "Urine Protein: Trace" against the lab's "Absent" was never flagged.
 */
import { describe, expect, it } from "vitest";
import { scrubForExtraction } from "@/lib/pipeline/structured-candidates";
import { flagFromWords } from "@/lib/pipeline/word-flag";
import { printedNameIfDifferent } from "@/lib/results/build";
import { buildSynthesisPartA, buildSynthesisPartB, type SynthParam } from "@/lib/results/synthesis";

describe("name scrub — whole words only", () => {
  it("keeps Testosterone when the patient is called Test Patient", () => {
    const out = scrubForExtraction("Patient Name: Test Patient\nTestosterone, Free 6.0 pg/mL", "Test Patient");
    expect(out).toContain("Testosterone, Free");
    expect(out).not.toContain("Test Patient");
  });

  it("still removes each real name word, in any case", () => {
    const out = scrubForExtraction("Name: RAMESH KUMAR\nRef: ramesh kumar\nKumar lab", "Ramesh Kumar");
    expect(out).not.toMatch(/ramesh/i);
    expect(out).not.toMatch(/kumar/i);
  });

  it("does not cut a name out of a longer word", () => {
    const out = scrubForExtraction("Name: Ana Rao\nAnaemia profile, Hemoglobin", "Ana Rao");
    expect(out).toContain("Anaemia profile");
    expect(out).not.toContain("Ana Rao");
  });

  it("handles names in Indian scripts without cutting a longer word", () => {
    const out = scrubForExtraction("नाम: राम शर्मा\nरामेश्वर जांच", "राम शर्मा");
    expect(out).not.toContain("राम शर्मा");
    expect(out).toContain("रामेश्वर");
  });

  it("never shows a printed name the privacy filter touched", () => {
    expect(printedNameIfDifferent("[redacted]osterone, Free", "Free Testosterone")).toBeNull();
  });
});

describe("word results", () => {
  it.each([
    ["Trace", "Absent", "high"],
    ["Present", "Absent", "high"],
    ["2+", "Nil", "high"],
    ["Reactive", "Non-Reactive", "high"],
    ["Absent", "Absent", "normal"],
    ["Nil", "Absent", "normal"],
    ["Negative", "Negative / Nil", "normal"],
    ["Non Reactive", "Non-Reactive", "normal"],
    ["Pale yellow", "Pale yellow to amber", "unparsed"],
    ["Clear", "Clear", "normal"],
    ["Trace", "", "unparsed"],
    ["Slightly turbid", "Clear", "unparsed"],
  ])("%s vs %s → %s", (value, ref, want) => {
    expect(flagFromWords(value, ref)).toBe(want);
  });

  it("leaves numbers to the numeric flagger", () => {
    expect(flagFromWords("5.6", "Absent")).toBe("unparsed");
  });

  it("the summary names the word, never a number it does not have", () => {
    const p: SynthParam = {
      canonical: "Urine Protein",
      value: 0,
      unit: "",
      flag: "high",
      refLow: null,
      refHigh: null,
      word: { value: "Trace", expected: "Absent" },
    };
    expect(buildSynthesisPartA([p])).toEqual(["Your Urine Protein shows Trace, where your lab expects Absent."]);
    expect(buildSynthesisPartB([p])).toEqual([]);
  });
});
