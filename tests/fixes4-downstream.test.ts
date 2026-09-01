/**
 * FIXES4 Phase 10 — downstream sweep guards.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(`../${rel}`, import.meta.url)), "utf8");

describe("FIXES4 P10.1: the doctor PDF reflects the new questions", () => {
  it("the doctor-summary route feeds sex + age band to the question engine", () => {
    const route = read("app/api/reports/[id]/doctor-summary/route.ts");
    expect(route).toContain("generateReportQuestions");
    expect(route).toMatch(/sex:\s*\(report/);
    expect(route).toMatch(/ageBand:\s*\(report/);
  });
});

describe("FIXES4 P10.3: three surfaces, one pattern treatment", () => {
  it("results summary, comparison summary and annual review all use the cited pattern layer", () => {
    // Results + comparison use the synthesis pattern layer.
    expect(read("lib/compare/summary.ts")).toContain("@/lib/results/synthesis");
    // The annual review uses the change-grouping layer (same cited, no-verdict idea).
    expect(read("app/(app)/annual-review/page.tsx")).toContain("annual-review-groups");
    // The grouping cites from COMBINATION_RULES — the same source as synthesis.
    expect(read("lib/engagement/annual-review-groups.ts")).toContain("COMBINATION_RULES");
  });
});

describe("FIXES4 P10.6: deletion cascades personal data; invoices are retained lawfully", () => {
  it("invoices + payments use ON DELETE SET NULL (retained, not cascaded)", () => {
    const mig = read("supabase/migrations/0014_invoicing.sql");
    // Both the invoices and payments user_id FKs set null on user deletion.
    const setNulls = mig.match(/user_id\s+uuid\s+references auth\.users\(id\) on delete set null/gi) ?? [];
    expect(setNulls.length).toBeGreaterThanOrEqual(2);
  });

  it("the deletion sends a confirmation email BEFORE erasing (best-effort)", () => {
    const actions = read("app/(app)/settings/actions.ts");
    const emailAt = actions.indexOf("sendAccountDeletedEmail");
    const deleteAt = actions.indexOf("deleteAccount(service");
    expect(emailAt).toBeGreaterThan(-1);
    expect(deleteAt).toBeGreaterThan(emailAt); // email first, then erase
  });

  it("the privacy-first page states plainly that invoices are retained after deletion, and why", () => {
    const en = JSON.parse(read("locales/en.json"));
    const body = en.privacyFirst.deletionBody as string;
    expect(body).toMatch(/invoices/i);
    expect(body).toMatch(/retain|kept|held/i);
    expect(body).toMatch(/tax/i); // the reason
    expect(read("app/privacy-first/page.tsx")).toContain('data-testid="deletion-retention"');
  });
});
