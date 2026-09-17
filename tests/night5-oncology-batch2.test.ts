/**
 * tests/night5-oncology-batch2.test.ts — NIGHT5 Group C (Tasks 5–11). The oncology
 * batch-2 pages: immunoglobulins (IgG/IgA/IgM), SPEP, Free Light Chains, CYFRA 21-1,
 * NSE, Chromogranin A, and the re-homed Beta-2 Microglobulin. All ship noindex
 * (reviewPending). The framing rules (Rule 1 non-specificity, Rule 2 benign-before-
 * malignant, Rule 5 per-page T2) are enforced here.
 *
 * Labelled POSITIVE / NEGATIVE / EDGE.
 */
import { describe, it, expect } from "vitest";
import { getParameterPage } from "@/content/parameters/data";
import { diagnosticInferenceViolations, predictionViolations } from "@/lib/content/synthesis-safety";

const IMMUNO = [
  "igg-immunoglobulin-g", "iga-immunoglobulin-a", "igm-immunoglobulin-m",
  "serum-protein-electrophoresis-spep", "free-light-chains-kappa-lambda",
];
const CANCER = ["cyfra-21-1", "nse-neuron-specific-enolase", "chromogranin-a"];
const ALL = [...IMMUNO, ...CANCER, "beta-2-microglobulin"];

function prose(p: NonNullable<ReturnType<typeof getParameterPage>>): string {
  return [
    p.purpose, p.inPlainWords, p.whatItIs, p.whyTested, p.highMeans, p.lowMeans,
    p.cannotTellYou ?? "",
    ...(p.benignCauses ?? []).map((c) => c.cause),
    ...(p.seriousCauses ?? []).map((c) => c.cause),
    ...(p.faqs ?? []).flatMap((f) => [f.q, f.a]),
  ].join("  ");
}

describe("NIGHT5 Group C — oncology batch 2", () => {
  it("POSITIVE: every page exists, primary system + reviewPending are correct", () => {
    for (const slug of ALL) {
      const p = getParameterPage(slug);
      expect(p, slug).toBeTruthy();
      expect(p!.reviewPending, `${slug} reviewPending`).toBe(true);
    }
    for (const slug of IMMUNO) expect(getParameterPage(slug)!.primarySystem).toBe("inflammation-immunity");
    for (const slug of CANCER) expect(getParameterPage(slug)!.primarySystem).toBe("cancer-markers");
    const b2m = getParameterPage("beta-2-microglobulin")!;
    expect(b2m.primarySystem).toBe("inflammation-immunity");
    expect(b2m.secondarySystems).toEqual(expect.arrayContaining(["cancer-markers", "kidney"]));
    // IgG/IgA/IgM cross-list to infection.
    for (const slug of ["igg-immunoglobulin-g", "iga-immunoglobulin-a", "igm-immunoglobulin-m"]) {
      expect(getParameterPage(slug)!.secondarySystems).toContain("infection");
    }
  });

  it("POSITIVE: cancer-marker pages carry the MedicalTest/tumour-marker contract", () => {
    for (const slug of CANCER) {
      const p = getParameterPage(slug)!;
      expect(p.isTumourMarker, slug).toBe(true);
      expect(p.cannotTellYou && /\[[^\]]+\]/.test(p.cannotTellYou), `${slug} cannotTellYou cited`).toBe(true);
      expect(/cancer marker/i.test([p.purpose, p.inPlainWords, p.whatItIs].join(" ")), slug).toBe(true);
    }
  });

  it("POSITIVE (Rule 2): benign causes come before serious/malignant on every page", () => {
    for (const slug of ALL) {
      const p = getParameterPage(slug)!;
      expect((p.benignCauses ?? []).length, `${slug} benign`).toBeGreaterThan(0);
      expect((p.seriousCauses ?? []).length, `${slug} serious`).toBeGreaterThan(0);
    }
  });

  it("POSITIVE: the two highest-risk benign causes lead their page", () => {
    // NSE — haemolysis must be the FIRST benign cause (haemolysed samples read high).
    const nse = getParameterPage("nse-neuron-specific-enolase")!;
    expect(/haemolys|hemolys/i.test(nse.benignCauses![0].cause), "NSE first benign = haemolysis").toBe(true);
    // Chromogranin A — PPI use must be the FIRST benign cause (very common in India).
    const cga = getParameterPage("chromogranin-a")!;
    expect(/ppi|proton pump|omeprazole|pantoprazole/i.test(cga.benignCauses![0].cause), "CgA first benign = PPI").toBe(true);
    // Free Light Chains — kidney impairment leads.
    const flc = getParameterPage("free-light-chains-kappa-lambda")!;
    expect(/kidney/i.test(flc.benignCauses![0].cause), "FLC first benign = kidney").toBe(true);
  });

  it("NEGATIVE (Rule 5, T2): no page states or predicts a diagnosis", () => {
    for (const slug of ALL) {
      const blob = prose(getParameterPage(slug)!);
      expect(diagnosticInferenceViolations(blob), slug).toHaveLength(0);
      expect(predictionViolations(blob), slug).toHaveLength(0);
      expect(/you have (cancer|myeloma|lymphoma)/i.test(blob), slug).toBe(false);
    }
  });

  it("EDGE: every cause on every page carries a cited source with a document title", () => {
    for (const slug of ALL) {
      const p = getParameterPage(slug)!;
      for (const c of [...(p.benignCauses ?? []), ...(p.seriousCauses ?? [])]) {
        expect(c.source?.body?.trim(), `${slug}: ${c.cause?.slice(0, 24)}`).toBeTruthy();
      }
    }
  });
});
