import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const root = process.cwd();
describe("Task 33 — privacy as a marketed feature", () => {
  it("POSITIVE: homepage shows the compact trust strip (never stored / not AI-trained / DPDP)", () => {
    const src = readFileSync(join(root, "app/(marketing)/page.tsx"), "utf8");
    expect(src).toMatch(/data-testid="privacy-trust-strip"/);
    expect(src).toMatch(/never stored or sold/);
    expect(src).toMatch(/Not used to train AI/);
    expect(src).toMatch(/DPDP Act 2023 compliant/);
  });
  it("POSITIVE: /security carries explicit DPDP + GDPR statements", () => {
    const src = readFileSync(join(root, "app/(marketing)/security/page.tsx"), "utf8");
    expect(src).toMatch(/data-testid="security-compliance"/);
    expect(src).toMatch(/Digital Personal Data\s*\n?\s*Protection Act, 2023|DPDP/);
    expect(src).toMatch(/General Data Protection\s*\n?\s*Regulation|GDPR/);
  });
  it("NEGATIVE: the trust strip uses design-system icons, not a flag emoji", () => {
    const src = readFileSync(join(root, "app/(marketing)/page.tsx"), "utf8");
    expect(/🇮🇳|🔒|🚫/.test(src)).toBe(false);
  });
});
