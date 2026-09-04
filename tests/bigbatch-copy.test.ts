/**
 * tests/bigbatch-copy.test.ts — BIGBATCH Phase 2: confirm the three copy fixes are
 * live (they were wired by earlier sessions): the search placeholder names
 * "parameters" with examples, the consent label says "reminders", and the welcome
 * email subject/opening are the new copy — and the OLD strings are gone.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { render as renderWelcome } from "@/lib/email/templates/welcome";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const enRaw = read("locales/en.json");
const en = JSON.parse(enRaw) as {
  search: { placeholder: string };
  consent: { c3Label: string };
  settings: { purpose_email: string };
};

describe("BIGBATCH Phase 2 — positive", () => {
  it("the search placeholder names parameters and gives examples", () => {
    expect(en.search.placeholder).toMatch(/parameters/i);
    expect(en.search.placeholder).toMatch(/haemoglobin/i);
    expect(en.search.placeholder).toBe("Search parameters — try haemoglobin, HbA1c, cholesterol");
  });

  it('the consent label says "reminders" (signup + settings)', () => {
    expect(en.consent.c3Label).toBe("Email me reminders");
    expect(en.settings.purpose_email).toBe("Email me reminders");
    expect(en.consent.c3Label).toMatch(/reminders/i);
  });

  it("the welcome email has the new subject and opening", () => {
    const { subject, html } = renderWelcome({
      brand: "ReadMyReport",
      name: "Kamlesh",
      appUrl: "https://readmyreport.com",
    });
    expect(subject).toBe("Welcome to ReadMyReport, Kamlesh");
    expect(html).toMatch(/Welcome to ReadMyReport\./);
    expect(html).toMatch(/Thanks for signing up/);
  });
});

describe("BIGBATCH Phase 2 — negative", () => {
  it('"Search tests" appears nowhere in the locale', () => {
    expect(enRaw).not.toMatch(/Search tests/);
  });

  it('"Email me my results" appears nowhere (signup form / settings / locale)', () => {
    expect(enRaw).not.toMatch(/Email me my results/);
  });

  it('the old welcome subject "You\'re in" is not in the template', () => {
    const { subject, html } = renderWelcome({
      brand: "ReadMyReport",
      name: "Kamlesh",
      appUrl: "https://readmyreport.com",
    });
    expect(subject).not.toMatch(/You're in/i);
    expect(html).not.toMatch(/You're in/i);
    expect(read("lib/email/templates/welcome.ts")).not.toMatch(/You're in/i);
  });
});
