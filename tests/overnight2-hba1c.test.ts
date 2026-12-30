/**
 * tests/overnight2-hba1c.test.ts — OVERNIGHT2 Task 11: the HbA1c dual-threshold
 * display works together with the printed range. Confirmed against a real stored
 * MedPlus row (value 6.6, ref 0–5.7, ref_text "0-5.7", flag high):
 *   - the results card's ValueLine uses the report's PRINTED range (refLow/refHigh),
 *     never a hardcoded population range (EXTRACTION E3);
 *   - the cited range-context note explains BOTH thresholds — the printed range is
 *     the non-diabetic reference, and a person with diabetes has an individualised
 *     target — without overriding the printed number;
 *   - the ADA classification bands (below prediabetes / prediabetes / diabetes)
 *     exist in the content layer.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { getParameterPage } from "@/content/parameters/data";
import { VALUE_BANDS } from "@/content/parameters/value-bands";

const root = fileURLToPath(new URL("..", import.meta.url));
const card = readFileSync(join(root, "components/ParameterCard.tsx"), "utf8");

describe("OVERNIGHT2 Task 11 — positive", () => {
  it("HbA1c carries a cited dual-threshold range-context note (printed reference + diabetic target)", () => {
    const note = getParameterPage("hba1c")?.rangeContext?.note ?? "";
    expect(note).toMatch(/without diabetes/i); // the printed / standard reference
    expect(note).toMatch(/target/i); // the individualised diabetic target
    expect(note).toMatch(/\[ADA[^\]]*\]/); // cited
  });

  it("the ADA classification bands exist: below prediabetes, prediabetes, diabetes", () => {
    const bands = VALUE_BANDS["HbA1c"]?.[0]?.bands ?? [];
    const labels = bands.map((b) => b.label.toLowerCase());
    expect(labels.some((l) => /below the prediabetes/.test(l))).toBe(true);
    expect(labels.some((l) => /^prediabetes/.test(l))).toBe(true);
    expect(labels.some((l) => /diabetes range/.test(l))).toBe(true);
    // the 5.7 and 6.5 thresholds are the band boundaries.
    const boundaries = bands.flatMap((b) => [b.low, b.high]).filter((n) => n != null);
    expect(boundaries).toContain(5.7);
    expect(boundaries).toContain(6.5);
  });

  it("the results card renders the PRINTED range and the note together (no override)", () => {
    // ValueLine is fed the report's own refLow/refHigh — never a content range.
    expect(card).toMatch(/refLow=\{p\.hasRange \? p\.refLow : null\}/);
    expect(card).toMatch(/refHigh=\{p\.hasRange \? p\.refHigh : null\}/);
    // The dual-threshold note renders alongside, from the content layer.
    expect(card).toMatch(/m\.rangeContextNote && \(?\s*<RangeContextNote/);
  });
});

describe("OVERNIGHT2 Task 11 — negative", () => {
  it("the note does not hardcode a fixed HbA1c range that would override the printed one", () => {
    const note = getParameterPage("hba1c")?.rangeContext?.note ?? "";
    // It must speak of "the printed range", not assert a population range like 4–5.6.
    expect(note).toMatch(/printed on a report|printed range/i);
    expect(note).not.toMatch(/\b4\s*[–-]\s*5\.6\b/);
  });

  it("a non-diabetes parameter never inherits the HbA1c prediabetes thresholds", () => {
    // Hemoglobin has its OWN bands — they must not carry the HbA1c prediabetes/
    // diabetes labels or the 5.7/6.5 boundaries (thresholds are parameter-specific).
    const hb = VALUE_BANDS["Hemoglobin"]?.[0]?.bands ?? [];
    expect(hb.some((b) => /prediabetes|diabetes range/i.test(b.label))).toBe(false);
    expect(hb.flatMap((b) => [b.low, b.high])).not.toContain(6.5);
    expect(getParameterPage("hemoglobin")?.rangeContext?.note ?? "").not.toMatch(/prediabetes/i);
  });
});
