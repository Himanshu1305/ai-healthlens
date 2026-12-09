/**
 * tests/overnight-security-strip.test.ts — homepage trust + no-over-claim guardrail.
 *
 * HOMEPAGE_REDESIGN replaced the six-claim security strip with a compact 3-item
 * trust strip (File deleted / Never trains AI / DPDP & GDPR). The verifiable-claim
 * guardrail from Phase 7 still holds: the homepage must NOT over-claim SOC 2 for
 * ReadMyReport itself (N2). The detailed /security page keeps the full detail.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(marketing)/page.tsx");

describe("homepage trust strip — positive", () => {
  it("renders the compact trust strip with the three privacy claims", () => {
    expect(page).toMatch(/data-testid="privacy-trust-strip"/);
    expect(page).toContain("File deleted within seconds");
    expect(page).toContain("Never used to train AI");
    expect(page).toContain("Built around DPDP & GDPR rights");
    expect(page).not.toContain("DPDP & GDPR compliant");
  });
  it("links to the detailed privacy page", () => {
    expect(page).toContain('href="/privacy-first"');
  });
});

describe("homepage trust strip — negative: no over-claim (N2)", () => {
  it("does not bare-claim SOC 2 certification for ReadMyReport itself", () => {
    expect(page).not.toMatch(/ReadMyReport is SOC 2/i);
    expect(page).not.toMatch(/we are SOC 2 certified/i);
  });
});
