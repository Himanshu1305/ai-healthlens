import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import hormones from "@/content/parameters/facts/hormones.json";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { isTumourMarkerPage } from "@/content/parameters/types";
import { robotsFor } from "@/lib/parameters/review-pending";
import sitemap from "@/app/sitemap";
import {
  diagnosticInferenceViolations,
  predictionViolations,
} from "@/lib/content/synthesis-safety";

/**
 * NIGHT23 FIX 1 — Beta-hCG content entry (kept under the hormones panel as the
 * documented dual-use hormone/tumour marker; ships noindex per Group D). Strict
 * framing: non-specificity first, benign causes (pregnancy primary) before the
 * cancer associations, and a cannotTellYou that requires a pregnancy test first
 * in women of reproductive age and investigation in men without stating a finding.
 */
const root = process.cwd();
const wrap = (Array.isArray(hormones) ? hormones : (hormones as { facts: unknown[] }).facts) as Array<
  Record<string, unknown>
>;
const fact = wrap.find((f) => f.canonical === "Beta-hCG")!;

describe("FIX 1 — Beta-hCG", () => {
  it("POSITIVE: entry exists in hormones.json with the required fields + framing order", () => {
    expect(fact).toBeTruthy();
    expect(fact.unit).toBe("mIU/mL");
    expect(fact.sampleType).toBe("blood");
    expect(fact.reviewPending).toBe(true);
    expect(fact.isTumourMarker).toBe(true);
    expect(fact.aka).toEqual([
      "Beta-hCG",
      "Human Chorionic Gonadotropin",
      "hCG",
      "β-hCG",
      "Beta Human Chorionic Gonadotropin",
    ]);

    // 1. Non-specificity FIRST.
    const ctu = fact.cannotTellYou as string;
    expect(ctu).toMatch(/tumour-associated, not tumour-specific/i);

    // 2. Benign causes BEFORE any cancer association; pregnancy is primary.
    const benign = (fact.benignCauses as Array<{ cause: string }>).map((b) => b.cause);
    expect(benign[0]).toMatch(/pregnancy/i);
    expect(benign[0]).toMatch(/not malignancy/i);
    expect(benign.some((c) => /miscarriage/i.test(c))).toBe(true);
    expect(benign.some((c) => /perimenopausal/i.test(c))).toBe(true);

    // 3. Cancer associations, clearly after benign.
    const serious = (fact.seriousCauses as Array<{ cause: string }>).map((b) => b.cause);
    expect(serious.some((c) => /germ-cell/i.test(c))).toBe(true);
    expect(serious.some((c) => /gestational trophoblastic/i.test(c))).toBe(true);

    // 4. cannotTellYou carries BOTH required points.
    expect(ctu).toMatch(/reproductive age.*pregnancy test before any other interpretation/i);
    expect(ctu).toMatch(/in men,? a raised beta-hCG (always )?warrants investigation/i);
  });

  it("POSITIVE: the page resolves at /parameters/beta-hcg with reviewPending → noindex", () => {
    const page = getParameterPageByCanonical("Beta-hCG")!;
    expect(page).toBeTruthy();
    expect(page.slug).toBe("beta-hcg");
    expect(page.reviewPending).toBe(true);
    expect(robotsFor(page)).toEqual({ index: false, follow: true });
    expect(isTumourMarkerPage(page)).toBe(true);
  });

  it("NEGATIVE: cannotTellYou never states what a raised level 'indicates'/'means' (only negations)", () => {
    const ctu = fact.cannotTellYou as string;
    expect(ctu).not.toMatch(/\bindicates?\b/i);
    // Any use of mean/means must be negated ("does not mean …"), never a positive claim.
    const meanHits = (ctu.match(/\bmeans?\b/gi) ?? []).length;
    const negatedMeans = (ctu.match(/\b(does not|doesn't|not)\s+means?\b/gi) ?? []).length;
    expect(meanHits).toBe(negatedMeans);
    expect(ctu).not.toMatch(/you have cancer|indicates cancer|means cancer/i);
  });

  it("NEGATIVE + T2 GATE: no Beta-hCG string diagnoses or predicts (20+ strings)", () => {
    const strings = [
      fact.inPlainWords, fact.whatItIs, fact.whyTested, fact.purpose, fact.layTerm,
      fact.answerLede, fact.cannotTellYou, fact.highMeans, fact.lowMeans, fact.trendNote,
      fact.rangeGlobal,
      ...(fact.benignCauses as Array<{ cause: string }>).map((c) => c.cause),
      ...(fact.seriousCauses as Array<{ cause: string }>).map((c) => c.cause),
      ...((fact.factors as string[]) ?? []),
    ].filter((s): s is string => typeof s === "string" && s.length > 0);

    let checked = 0;
    for (const s of strings) {
      checked++;
      expect(diagnosticInferenceViolations(s), s).toEqual([]);
      expect(predictionViolations(s), s).toEqual([]);
      expect(/you have cancer|indicates cancer|means cancer/i.test(s), s).toBe(false);
    }
    expect(checked).toBeGreaterThanOrEqual(20);
  });

  it("EDGE: present in llms.txt, ABSENT from the sitemap (noindex, like other tumour markers)", () => {
    const llms = readFileSync(join(root, "public", "llms.txt"), "utf8");
    expect(llms).toMatch(/\/parameters\/beta-hcg\b/);
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/parameters/beta-hcg"))).toBe(false);
  });

  it("MANUAL-as-automated: the rendered page carries the lab-comparability standing block", () => {
    const src = readFileSync(join(root, "app/parameters/[slug]/page.tsx"), "utf8");
    expect(src).toMatch(/data-testid="lab-comparability"/);
    // The block is gated on isTumourMarkerPage, which is true for Beta-hCG.
    expect(src).toMatch(/isTumourMarkerPage\(p\)/);
    expect(isTumourMarkerPage(getParameterPageByCanonical("Beta-hCG")!)).toBe(true);
  });
});
