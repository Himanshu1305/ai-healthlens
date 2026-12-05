import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
const root = process.cwd();
describe("Task 31 — editorial policy + grievance pages", () => {
  it("POSITIVE: both pages exist with MedicalWebPage schema + are in the sitemap", () => {
    for (const slug of ["editorial-policy", "grievance-redressal"]) {
      const src = readFileSync(join(root, `app/about/${slug}/page.tsx`), "utf8");
      expect(src).toMatch(/medicalWebPage\(/);
      expect(src).toMatch(/application\/ld\+json/);
    }
    const urls = sitemap().map((e) => e.url);
    expect(urls.some((u) => u.endsWith("/about/editorial-policy"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/about/grievance-redressal"))).toBe(true);
  });
  it("POSITIVE: both appear in the footer nav", () => {
    const footer = readFileSync(join(root, "components/SiteFooter.tsx"), "utf8");
    expect(footer).toMatch(/about\/editorial-policy/);
    expect(footer).toMatch(/about\/grievance-redressal/);
  });
  it("POSITIVE: grievance page states the contact + 5-business-day response", () => {
    const src = readFileSync(join(root, "app/about/grievance-redressal/page.tsx"), "utf8");
    expect(src).toMatch(/hello@readmyreport\.com/);
    expect(src).toMatch(/5 business days/);
  });
});
