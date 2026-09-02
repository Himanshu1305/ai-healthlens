/**
 * tests/agent-entry.test.ts — AGENT Phase 6: entry points + upsell.
 * The results-page tab (Pro → agent, free → upsell → /pricing) is covered in
 * agent-ui + agent-route (403). Here: the dashboard entry point and the one-line
 * Pro-email mention.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("AGENT Phase 6 — entry points", () => {
  it("the dashboard links to the agent on the most recent report (6.2)", () => {
    const dash = read("app/(app)/dashboard/page.tsx");
    expect(dash).toMatch(/data-testid="ask-agent-link"/);
    expect(dash).toMatch(/href=\{`\/results\/\$\{reports\[0\]\.id\}`\}/);
    // Only when the person has a report (never a dead link).
    expect(dash).toMatch(/reports\.length > 0 &&[\s\S]*?ask-agent-link/);
  });

  it("the Pro welcome email mentions the agent — exactly ONE new bullet (6.3)", () => {
    const email = read("lib/email/templates/pro-welcome.ts");
    expect(email).toMatch(/personal health agent/i);
    // A single added <tr> bullet, not a rewrite.
    const agentRows = (email.match(/health agent/gi) ?? []).length;
    expect(agentRows).toBe(1);
  });

  it("the free user still cannot reach the agent route directly (403 — A6)", () => {
    // The route gates on the Pro entitlement before any model call.
    const route = read("app/api/agent/route.ts");
    expect(route).toMatch(/if \(!entitlements\.assistant\) \{[\s\S]*?status: 403/);
  });
});
