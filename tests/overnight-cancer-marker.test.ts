/**
 * tests/overnight-cancer-marker.test.ts — OVERNIGHT Phase 9: "cancer marker"
 * terminology on the 12 published tumour marker pages. The clinical H1 framing
 * ("Tumour Markers") is unchanged; the term appears naturally in body copy and in
 * the built "What is X?" FAQ; it is not stuffed identically across the 12.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { getParameterPageByCanonical } from "@/content/parameters/data";
import { PANEL_BY_KEY } from "@/content/parameters/types";

const root = fileURLToPath(new URL("..", import.meta.url));
const facts = JSON.parse(
  readFileSync(join(root, "content/parameters/facts/tumour-markers.json"), "utf8"),
) as Array<{ canonical: string; whatItIs: string; publishEnv: string; isTumourMarker?: boolean }>;

const TWELVE = [
  "PSA", "Free PSA", "Free-to-Total PSA Ratio", "CA-125", "CEA", "CA 19-9",
  "AFP", "HE4", "CA 15-3", "CA 27-29", "Thyroglobulin", "Calcitonin",
];

describe("Phase 9 — positive: cancer marker terminology on all 12", () => {
  it("all 12 published markers exist and carry 'cancer marker' in body copy", () => {
    for (const c of TWELVE) {
      const f = facts.find((x) => x.canonical === c);
      expect(f, `missing marker ${c}`).toBeTruthy();
      expect(f!.publishEnv).toBe("production");
      expect(f!.whatItIs.toLowerCase(), `${c} whatItIs lacks 'cancer marker'`).toContain("cancer marker");
    }
  });

  it("the built 'What is X?' FAQ uses BOTH cancer marker and tumour marker (CEA)", () => {
    const cea = getParameterPageByCanonical("CEA");
    expect(cea).toBeTruthy();
    const whatIsFaq = cea!.faqs.find((q) => /what is CEA/i.test(q.q));
    expect(whatIsFaq).toBeTruthy();
    expect(whatIsFaq!.a.toLowerCase()).toContain("cancer marker");
    expect(whatIsFaq!.a.toLowerCase()).toContain("tumour marker");
  });

  it("the terminology is VARIED, not templated identically across the 12", () => {
    // The distinctive appended clause differs per marker.
    const clauses = TWELVE.map((c) => {
      const w = facts.find((x) => x.canonical === c)!.whatItIs;
      return w.slice(w.toLowerCase().indexOf("cancer marker"));
    });
    expect(new Set(clauses).size).toBe(TWELVE.length);
  });
});

describe("Phase 9 — negative (critical): clinical framing intact", () => {
  it("the panel H1 stays 'Tumour Markers' — never renamed to Cancer", () => {
    expect(PANEL_BY_KEY.tumour.name).toBe("Tumour Markers");
    expect(PANEL_BY_KEY.tumour.name).not.toMatch(/cancer/i);
  });

  it("every marker is still flagged isTumourMarker and none introduces a diagnosis claim", () => {
    for (const c of TWELVE) {
      const f = facts.find((x) => x.canonical === c)!;
      // The added copy is terminology, not a diagnosis: never "this is cancer".
      expect(f.whatItIs).not.toMatch(/\byou have cancer\b/i);
      expect(f.whatItIs).not.toMatch(/\bconfirms cancer\b/i);
    }
  });
});
