/**
 * tests/session2-schema.test.ts — Session 2 Task 4. The MedicalWebPage schema
 * upgrade: reviewedBy, medicalAudience, inLanguage, and usedToDiagnose:[] (we
 * never diagnose); MedicalOrganization on the homepage.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { medicalWebPage } from "@/lib/seo/jsonld";

const root = fileURLToPath(new URL("..", import.meta.url));

describe("Task 4 — MedicalWebPage schema", () => {
  const node = medicalWebPage({
    name: "Haemoglobin — What It Means in Your Blood Test",
    description: "desc",
    url: "https://readmyreport.com/parameters/hemoglobin",
    aboutName: "Hemoglobin",
    lastReviewed: "2026-08-16",
    citation: ["ICMR-NIN, 2020"],
    inLanguage: "en",
  }) as Record<string, unknown>;

  it("is a MedicalWebPage with lastReviewed, reviewedBy and inLanguage", () => {
    expect(node["@type"]).toBe("MedicalWebPage");
    expect(node.lastReviewed).toBe("2026-08-16");
    expect(node.reviewedBy).toBeTruthy();
    expect((node.reviewedBy as Record<string, unknown>).name).toMatch(/ReadMyReport/);
    expect(node.inLanguage).toBe("en");
    expect(node.medicalAudience).toBeTruthy();
  });

  it("usedToDiagnose is always the empty set for a MedicalTest (we never diagnose)", () => {
    // NIGHT23 Task 1 — `about` is now an array (test entity + associated conditions).
    const about = (node.about as Record<string, unknown>[])[0];
    expect(about["@type"]).toBe("MedicalTest");
    expect(about.usedToDiagnose).toEqual([]);
  });

  it("a MedicalCondition about-node omits usedToDiagnose (not a valid property there)", () => {
    const cond = medicalWebPage({
      name: "Blood tests for diabetes",
      description: "desc",
      url: "https://readmyreport.com/conditions/diabetes",
      aboutName: "diabetes",
      aboutType: "MedicalCondition",
      lastReviewed: "2026-09-10",
    }) as Record<string, unknown>;
    const about = (cond.about as Record<string, unknown>[])[0];
    expect(about["@type"]).toBe("MedicalCondition");
    expect("usedToDiagnose" in about).toBe(false);
  });

  it("the schema object is JSON-serialisable (valid)", () => {
    expect(() => JSON.parse(JSON.stringify(node))).not.toThrow();
  });

  it("the homepage emits MedicalOrganization JSON-LD", () => {
    const home = readFileSync(join(root, "app/(marketing)/page.tsx"), "utf8");
    expect(home).toContain('"@type": "MedicalOrganization"');
    expect(home).toContain('medicalSpecialty: "Laboratory Medicine"');
  });
});

describe("Dec 2026 — brand signals on the homepage", () => {
  const home = readFileSync("app/(marketing)/page.tsx", "utf8");
  it("emits WebSite JSON-LD with the brand spellings and a search action", () => {
    expect(home).toContain('"@type": "WebSite"');
    expect(home).toContain('"Read My Report"');
    expect(home).toContain("search?q={search_term_string}");
  });
  it("links the organisation to its own profiles (sameAs)", () => {
    expect(home).toContain("https://www.youtube.com/@ReadMyReport");
    expect(home).toContain("sameAs: BRAND_SAME_AS");
  });
});
