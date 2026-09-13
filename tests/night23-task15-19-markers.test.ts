import { describe, it, expect } from "vitest";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { robotsFor } from "@/lib/parameters/review-pending";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const MARKERS: Record<string, { task: number; note?: RegExp }> = {
  "CA-125": { task: 15 },
  "CA 19-9": { task: 16, note: /Lewis antigen/i },
  "CA 15-3": { task: 17 },
  "PSA": { task: 18, note: /finasteride/i },
  "AFP": { task: 19, note: /pregnan/i },
};

describe("Tasks 15–19 — tumour markers (Group D)", () => {
  for (const [canonical, { task, note }] of Object.entries(MARKERS)) {
    describe(`Task ${task} — ${canonical}`, () => {
      const p = getParameterPageByCanonical(canonical)!;
      it("POSITIVE: isTumourMarker + reviewPending noindex + benign causes + cannotTellYou", () => {
        expect(p.isTumourMarker).toBe(true);
        expect(robotsFor(p)).toEqual({ index: false, follow: true });
        expect((p.benignCauses ?? []).length).toBeGreaterThan(0);
        expect(p.cannotTellYou).toBeTruthy();
      });
      if (note) {
        it("POSITIVE: carries the marker-specific note", () => {
          expect(p.cannotTellYou).toMatch(note);
        });
      }
      it("T2 GATE: every surfaced string passes both checkers; none implies cancer", () => {
        const strings = [p.answerBlock ?? "", p.whatItIs, p.purpose ?? "", p.cannotTellYou ?? "",
          ...(p.benignCauses ?? []).map((b) => b.cause), ...(p.seriousCauses ?? []).map((b) => b.cause)];
        let n = 0;
        for (const s of strings) { if (!s) continue; n++;
          expect(diagnosticInferenceViolations(s), `${canonical}`).toEqual([]);
          expect(predictionViolations(s), `${canonical}`).toEqual([]);
          expect(/you have cancer|indicates cancer/i.test(s)).toBe(false);
        }
        expect(n).toBeGreaterThanOrEqual(6);
      });
    });
  }
});
