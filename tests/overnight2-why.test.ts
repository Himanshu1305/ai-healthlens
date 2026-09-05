/**
 * tests/overnight2-why.test.ts — OVERNIGHT2 Task 15: /why-readmyreport gains three
 * concrete, verifiable examples (identity/cholesterol, HbA1c 0–5.7%, banded platelet
 * count in Lakhs/cumm) that link to the parameter pages, and links to both
 * /privacy-first and /security — while still naming ChatGPT and Gemini and keeping
 * the Google API terms link. Every figure/format is real (N3).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { getParameterPage } from "@/content/parameters/data";

const root = fileURLToPath(new URL("..", import.meta.url));
const page = readFileSync(join(root, "app/(marketing)/why-readmyreport/page.tsx"), "utf8");

describe("OVERNIGHT2 Task 15 — positive", () => {
  it("renders the three concrete examples", () => {
    for (const id of ["why-examples", "example-identity", "example-hba1c", "example-platelet"]) {
      expect(page, id).toMatch(new RegExp(`data-testid="${id}"`));
    }
  });

  it("the HbA1c and platelet examples state the real figure/format", () => {
    expect(page).toMatch(/0[–-]5\.7%/); // HbA1c printed range (confirmed in Task 11)
    expect(page).toMatch(/1\.5[–-]4\.0 Lakhs\/cumm/); // real Indian banded platelet format
  });

  it("the examples link to the parameter pages (internal-linking invariant 5)", () => {
    expect(page).toMatch(/href="\/parameters\/hba1c"/);
    expect(page).toMatch(/href="\/parameters\/platelet-count"/);
    // and those routes are real
    expect(getParameterPage("hba1c")).not.toBeNull();
    expect(getParameterPage("platelet-count")).not.toBeNull();
  });

  it("links to both /privacy-first and /security", () => {
    expect(page).toMatch(/data-testid="why-privacy-link"[\s\S]*?href="\/privacy-first"|href="\/privacy-first"[\s\S]*?why-privacy-link/);
    expect(page).toMatch(/href="\/security"/);
  });
});

describe("OVERNIGHT2 Task 15 — negative", () => {
  it("still names ChatGPT and Gemini and keeps the Google API terms link", () => {
    expect(page).toContain("ChatGPT");
    expect(page).toContain("Gemini");
    expect(page).toMatch(/data-testid="gemini-terms-link"/);
    expect(page).toMatch(/https:\/\/ai\.google\.dev\/gemini-api\/terms/);
  });

  it("keeps the honest 'What we won't claim' section (my examples did not remove it)", () => {
    expect(page).toMatch(/data-testid="why-honest"/);
    expect(page).toMatch(/won't say we're HIPAA compliant/i); // the disclaimer, not a claim
  });
});
