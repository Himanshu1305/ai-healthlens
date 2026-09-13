import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { robotsFor } from "@/lib/parameters/review-pending";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("Task 20 — Beta-hCG (Group D)", () => {
  const p = getParameterPageByCanonical("Beta-hCG")!;
  it("POSITIVE: promoted to tumour marker; reviewPending noindex; benign-first", () => {
    expect(p.isTumourMarker).toBe(true);
    expect(robotsFor(p)).toEqual({ index: false, follow: true });
    expect((p.benignCauses ?? []).length).toBeGreaterThan(0);
    expect((p.benignCauses ?? [])[0].cause).toMatch(/pregnancy/i); // pregnancy benign first
  });
  it("POSITIVE: cannotTellYou requires a pregnancy test first (reproductive-age women)", () => {
    expect(p.cannotTellYou).toMatch(/pregnancy test/i);
    expect(p.cannotTellYou).toMatch(/tumour-associated, not tumour-specific/i);
  });
  it("T2 GATE: every surfaced string passes both checkers; none implies cancer", () => {
    const strings = [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.cannotTellYou ?? "",
      ...(p.benignCauses ?? []).map((b) => b.cause), ...(p.seriousCauses ?? []).map((b) => b.cause)];
    let n = 0;
    for (const s of strings) { if (!s) continue; n++;
      expect(diagnosticInferenceViolations(s)).toEqual([]);
      expect(predictionViolations(s)).toEqual([]);
      expect(/you have cancer|indicates cancer/i.test(s)).toBe(false);
    }
    expect(n).toBeGreaterThanOrEqual(7);
  });
});
