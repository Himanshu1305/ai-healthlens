/**
 * tests/ranges-content.test.ts — RANGES Phase 5: content corrections C2–C7, C10,
 * C14. Deletion confirmation, the lab-range explanation, the confident compliance
 * rewrite, the removed self-defeating disclaimers, the strengthened deletion
 * callout, and the search placeholder.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { NEVER_SAY, PROMISES, PRIVACY_FAQS, DELETION_CALLOUT } from "@/content/privacy/privacy-first";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const en = JSON.parse(read("locales/en.json")) as Record<string, Record<string, string>>;
const resultsPage = read("app/(app)/results/[id]/page.tsx");
const privacyPage = read("app/privacy-first/page.tsx");
const howItWorksPage = read("app/how-it-works/page.tsx");

describe("Phase 5 — positive: corrections present", () => {
  it("C2 — the deletion confirmation renders on a completed report", () => {
    expect(en.results.fileDeleted).toBe("Your original file has been deleted.");
    expect(resultsPage).toMatch(/data-testid="file-deleted-confirmation"[\s\S]*?t\("fileDeleted"\)/);
  });
  it("C3 — the lab-range explanation is on how-it-works", () => {
    expect(en.howItWorks.faq2A).toMatch(/Every lab calibrates its own equipment/);
    expect(en.howItWorks.faq2A).toMatch(/no single approved national reference interval in India/);
  });
  it("C4 — step 6 is reworded and mentions the three tabs incl. Meera", () => {
    expect(en.howItWorks.step6).toMatch(/language that's easy to understand/);
    expect(en.howItWorks.step6).toMatch(/report summary, questions for your doctor, and Meera/);
    expect(en.howItWorks.step6).not.toMatch(/clear, plain-language/);
  });
  it("C5 — the no-training FAQ exists and renders on how-it-works", () => {
    expect(en.howItWorks.faq6Q).toBe("Is my data used to train AI models?");
    expect(en.howItWorks.faq6A).toMatch(/paid business API, where training on submitted content is contractually prohibited/);
    expect(howItWorksPage).toMatch(/q: t\("faq6Q"\), a: t\("faq6A"\)/);
  });
  it("C7 — the compliance answer names DPDP, GDPR and HIPAA correctly", () => {
    const c = PRIVACY_FAQS.find((f) => /which privacy laws apply/i.test(f.q))!;
    expect(c).toBeTruthy();
    expect(c.a).toMatch(/DPDP Act 2023 \(India\)/);
    expect(c.a).toMatch(/GDPR/);
    expect(c.a).toMatch(/HIPAA governs US healthcare/);
    expect(c.a).toMatch(/no consumer health app is HIPAA-covered/);
  });
  it("C10 — the deletion callout is a distinct block on privacy-first", () => {
    expect(DELETION_CALLOUT.body).toMatch(/delete an individual report/);
    expect(DELETION_CALLOUT.body).toMatch(/reports, results, analyses, family members and any stored files/);
    expect(DELETION_CALLOUT.body).toMatch(/Invoices are retained for tax compliance/);
    expect(privacyPage).toMatch(/data-testid="deletion-callout"/);
  });
});

describe("Phase 5 — negative (critical)", () => {
  it("C6 — neither self-defeating security disclaimer appears anywhere", () => {
    const all = [...NEVER_SAY, ...PROMISES].join(" ");
    expect(all).not.toMatch(/no online service can (?:honestly guarantee|promise perfect security)/i);
    expect(all).not.toMatch(/we won't pretend otherwise/i);
    expect(read("content/privacy/privacy-first.ts")).not.toMatch(/no online service can promise perfect security/i);
  });
  it("C7 — 'Is this HIPAA compliant' does not appear", () => {
    expect(read("content/privacy/privacy-first.ts")).not.toMatch(/Is this HIPAA compliant/i);
  });
  it("C14 — the search placeholder no longer says 'tests'", () => {
    expect(en.search.placeholder).toBe("Search parameters — try haemoglobin, HbA1c, cholesterol");
    expect(en.search.placeholder).not.toMatch(/\btests\b/i);
  });
});

describe("Phase 5 — edge", () => {
  it("the deletion confirmation is only on the completed path (after the failed return)", () => {
    const failedReturn = resultsPage.indexOf('data-testid={isDocType ? "failed-document-type"');
    const confirmation = resultsPage.indexOf('data-testid="file-deleted-confirmation"');
    expect(failedReturn).toBeGreaterThan(-1);
    expect(confirmation).toBeGreaterThan(failedReturn); // rendered only after the failed-report early return
  });
});
