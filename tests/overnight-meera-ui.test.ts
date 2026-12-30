/**
 * tests/overnight-meera-ui.test.ts — OVERNIGHT Phase 1: Meera tab, Report summary
 * tab, the 10/day limit and the two-way signposting. vitest is node-env (no DOM),
 * so visibility is proven in e2e/overnight-tabs-journey; here we lock the STRUCTURE
 * and the pure limit logic.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { AGENT_MESSAGE_CAP } from "@/lib/ai/agent";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const page = read("app/(app)/results/[id]/page.tsx");
const chat = read("components/AgentChat.tsx");
const tabs = read("components/Tabs.tsx");
const locales = read("locales/en.json");
const route = read("app/api/agent/route.ts");
const en = JSON.parse(locales);

describe("Phase 1 — positive: tab order, indicator, signposts, counter", () => {
  it("the three tabs are in order: Report summary (overall) → Ask Meera (agent) → For your doctor", () => {
    const iSummary = page.indexOf('id: "overall"');
    const iMeera = page.indexOf('id: "agent"');
    const iDoctor = page.indexOf('id: "doctor"');
    expect(iSummary).toBeGreaterThan(-1);
    expect(iMeera).toBeGreaterThan(iSummary);
    expect(iDoctor).toBeGreaterThan(iMeera);
    // Correct labels via the renamed keys.
    expect(page).toMatch(/id: "overall",\s*\n\s*label: t\("tabSummary"\)/);
    expect(page).toMatch(/id: "agent",\s*\n\s*label: t\("tabMeera"\)/);
    expect(page).toMatch(/id: "doctor",\s*\n\s*label: t\("tabDoctor"\)/);
  });

  it("the active tab is bold and carries the botanical-green indicator", () => {
    expect(tabs).toMatch(/selected\s*\?\s*"border-b-2 border-brand font-bold text-ink"/);
    expect(tabs).toMatch(/data-testid="tab-active-indicator"[\s\S]*?bg-brand/);
  });

  it("both tabs carry their two-way signpost", () => {
    expect(page).toMatch(/data-testid="signpost-summary"[\s\S]*?t\("signpostSummary"\)/);
    expect(page).toMatch(/data-testid="signpost-meera"[\s\S]*?t\("signpostMeera"\)/);
    expect(locales).toMatch(/"signpostSummary":[\s\S]*?open Ask Meera/);
    expect(locales).toMatch(/"signpostMeera":[\s\S]*?see Report summary/i);
  });

  it("the counter reads 'X questions remaining today' and seeds from the daily cap of 10", () => {
    expect(AGENT_MESSAGE_CAP).toBe(10);
    expect(chat).toMatch(/data-testid="agent-counter"[\s\S]*?t\("chatRemaining", \{ count: remaining \}\)/);
    expect(en.assistant.chatRemaining).toMatch(/Questions left today: \{count\}/);
    // The initial value is the server-seeded daily remaining (survives reload).
    expect(chat).toMatch(/initialRemaining\s*=\s*AGENT_MESSAGE_CAP/);
    expect(page).toMatch(/initialRemaining=\{agentRemaining\}/);
  });

  it("the counter decrements on each message from the server's authoritative count", () => {
    expect(chat).toMatch(/if \(typeof data\.remaining === "number"\) setRemaining\(data\.remaining\)/);
  });
});

describe("Phase 1 — negative (critical)", () => {
  it("the old tab names appear nowhere in the locales", () => {
    expect(locales).not.toContain("Ask the agent");
    expect(locales).not.toContain("What this means overall");
  });

  it("a free user sees the upsell on Ask Meera, never a 403", () => {
    expect(page).toMatch(/data-testid="agent-upsell"/);
    expect(page).toMatch(/ctaHref="\/pricing"/);
    // The API returns a warm pro_required, and the UI never surfaces a raw 403.
    expect(route).toMatch(/error: "pro_required" \}, \{ status: 403 \}/);
  });

  it("the counter can never go below zero (client and server both clamp)", () => {
    expect(chat).toMatch(/Math\.max\(0, initialRemaining\)/);
    expect(route).toMatch(/remaining: Math\.max\(0, AGENT_MESSAGE_CAP - used - 1\)/);
  });

  it("the 11th message in a day is blocked server-side (used >= cap → capped)", () => {
    expect(route).toMatch(/if \(used >= AGENT_MESSAGE_CAP\)[\s\S]*?capped: true/);
    // The cap counts ALL of the user's messages that day, not per report.
    expect(route).not.toMatch(/contains\("metadata", \{ report_id/);
  });
});

describe("Phase 1 — edge", () => {
  it("a user with 0 remaining sees a clear message and cannot send", () => {
    expect(chat).toMatch(/placeholder=\{remaining > 0 \? t\("chatPlaceholder"\) : t\("chatLimit"\)\}/);
    expect(en.assistant.chatLimit).toMatch(/^Daily limit reached/);
    expect(chat).toMatch(/disabled=\{busy \|\| remaining <= 0/); // input
    expect(chat).toMatch(/disabled=\{busy \|\| remaining <= 0 \|\| !input\.trim\(\)\}/); // send
  });

  it("the count resets at midnight UTC (the count is scoped to the UTC day start)", () => {
    expect(route).toMatch(/startOfUtcDayISO/);
    expect(route).toMatch(/Date\.UTC\(d\.getUTCFullYear\(\), d\.getUTCMonth\(\), d\.getUTCDate\(\)\)/);
    // The results page seeds the same daily window.
    expect(page).toMatch(/action", "agent_message"[\s\S]*?gte\("created_at", startOfUtcDay\)/);
  });
});
