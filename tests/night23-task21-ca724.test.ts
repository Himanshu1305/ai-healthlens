import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { resolveAlias } from "@/lib/parameters/aliases";
import { robotsFor } from "@/lib/parameters/review-pending";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

describe("Task 21 — CA 72-4 (Group D, new page)", () => {
  const p = getParameterPageByCanonical("CA 72-4")!;
  it("POSITIVE: renders; tumour marker; reviewPending noindex; cancer-markers system; aliases", () => {
    expect(p).toBeTruthy();
    expect(p.isTumourMarker).toBe(true);
    expect(robotsFor(p)).toEqual({ index: false, follow: true });
    expect(p.primarySystem).toBe("cancer-markers");
    expect(resolveAlias("CA72-4")).toBe("CA 72-4");
    expect(resolveAlias("TAG-72")).toBe("CA 72-4");
  });
  it("POSITIVE: non-specificity first; benign causes before malignant; panel note", () => {
    expect(p.answerLede).toMatch(/not a tumour-specific/i);
    expect((p.benignCauses ?? [])[0].cause).toMatch(/pancreatitis|cirrhosis|arthritis/i);
    expect((p.seriousCauses ?? []).length).toBeGreaterThan(0);
    expect(p.cannotTellYou).toMatch(/part of a panel/i);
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
    expect(n).toBeGreaterThanOrEqual(8);
  });
});
