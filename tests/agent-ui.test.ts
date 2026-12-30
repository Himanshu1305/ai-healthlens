/**
 * tests/agent-ui.test.ts — AGENT Phase 3: the conversation UI. vitest runs in the
 * node env (no DOM), so real visibility is asserted in the Playwright agent
 * journey; here we lock the STRUCTURE: the report selector, the opening message,
 * the persistent (non-dismissible) disclaimer, the remaining counter, the empty
 * state, the 44px input/send targets, and the results-page integration (Pro → the
 * agent, free → the upsell to /pricing, never a broken tab).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const en = JSON.parse(read("locales/en.json"));
const chat = read("components/AgentChat.tsx");
const page = read("app/(app)/results/[id]/page.tsx");

describe("AGENT UI — positive: the conversation surface", () => {
  it("renders a report selector over the user's saved reports (D2)", () => {
    expect(chat).toMatch(/data-testid="agent-report-select"/);
    expect(chat).toMatch(/reports\.map\(/);
    expect(chat).toMatch(/personLabel \? `\$\{r\.personLabel\} — \$\{r\.label\}`/); // family label, never a name
  });
  it("the opening message references the SELECTED report, not a generic greeting", () => {
    expect(chat).toMatch(/I can see your \$\{r\.label\} report/);
    expect(chat).toMatch(/role: "agent", content: opening\(selected, t\)/);
    // 30 Dec 2026 — the words live in assistant.chatOpening (reader's language).
    expect(en.assistant.chatOpening).toMatch(/^I can see your \{report\} report/);
  });
  it("shows a persistent disclaimer and a remaining-message counter", () => {
    expect(chat).toMatch(/data-testid="agent-disclaimer"[\s\S]*?t\("chatDisclaimer"\)/);
    expect(en.assistant.chatDisclaimer).toMatch(/consult your doctor/);
    expect(chat).toMatch(/data-testid="agent-counter"[\s\S]*?remaining/);
    expect(chat).toMatch(/AGENT_MESSAGE_CAP/); // counter starts at the cap
  });
});

describe("AGENT UI — negative (critical)", () => {
  it("the disclaimer cannot be dismissed (no dismiss control on it)", () => {
    // The disclaimer is a plain <p>, not a dismissible banner.
    expect(chat).not.toMatch(/agent-disclaimer[\s\S]{0,120}(onClick|dismiss|setHidden)/);
  });
  it("the input + send meet the 44px touch target (min-h-11 / size-11)", () => {
    expect(chat).toMatch(/data-testid="agent-input"[\s\S]*?min-h-11/);
    expect(chat).toMatch(/data-testid="agent-send"[\s\S]*?size-11/);
  });
  it("a free user gets the upsell to /pricing on the results page, not a broken tab (A6/D8)", () => {
    // Pro branch renders the agent; the free branch renders the upsell to /pricing.
    expect(page).toMatch(/entitlements\.assistant \?/);
    expect(page).toMatch(/<AgentChat[\s\S]*?reports=\{agentReports\}[\s\S]*?initialReportId=\{id\}/);
    expect(page).toMatch(/data-testid="agent-upsell"/);
    expect(page).toMatch(/ctaHref="\/pricing"/);
  });
});

describe("AGENT UI — edge", () => {
  it("zero reports renders a clear empty state, never a broken UI or a spinner", () => {
    expect(chat).toMatch(/reports\.length === 0/);
    expect(chat).toMatch(/data-testid="agent-empty"[\s\S]*?t\("chatEmptyTitle"\)/);
    expect(en.assistant.chatEmptyTitle).toMatch(/No reports to discuss/);
  });
  it("the initial report is pre-selected (falls back to the first) ", () => {
    expect(chat).toMatch(/reports\.some\(\(r\) => r\.id === initialReportId\) \? initialReportId : reports\[0\]/);
  });
  it("a long response wraps (whitespace-pre-wrap) and the messages area scrolls", () => {
    expect(chat).toMatch(/whitespace-pre-wrap/);
    expect(chat).toMatch(/overflow-y-auto/);
  });
  it("the Ask Meera tab (id agent) carries the Meera label and is gated by sign-in", () => {
    expect(page).toMatch(/id: "agent",[\s\S]*?label: t\("tabMeera"\)/);
    expect(page).toMatch(/tabMeeraSignedOut/);
  });
});
