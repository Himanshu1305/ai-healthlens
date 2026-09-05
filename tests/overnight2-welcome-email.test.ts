/**
 * tests/overnight2-welcome-email.test.ts — OVERNIGHT2 Task 21. Confirms the welcome
 * trigger contract (the FIXES6 fix): it fires on the first AUTHENTICATED session —
 * from BOTH the confirmation callback AND the login action — never on signup; the
 * at-most-once marker is written ONLY after a successful send; and both the welcome
 * helper and the underlying send() log on every outcome. Behavioural coverage
 * (mocked send, marker, idempotency) lives in fixes6-welcome-email; live inbox
 * delivery is a founder manual check (no bulk test emails).
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const welcome = read("lib/email/welcome.ts");
const send = read("lib/email/send.ts");
const callback = read("app/auth/callback/route.ts");
const loginAction = read("app/login/actions.ts");

describe("OVERNIGHT2 Task 21 — trigger binding", () => {
  it("fires from BOTH the confirmation callback and the login action", () => {
    expect(callback).toMatch(/ensureWelcomeSent\(/);
    expect(loginAction).toMatch(/ensureWelcomeSent\(/);
  });

  it("the marker is written ONLY after a successful send (retries on failure)", () => {
    // The audit_log insert sits inside the `if (result.success)` branch.
    expect(welcome).toMatch(/if \(result\.success\)\s*\{[\s\S]*?action:\s*"welcome_email"[\s\S]*?\}/);
    // The failure path explicitly notes NO marker.
    expect(welcome).toMatch(/send FAILED[\s\S]*?no marker/i);
  });
});

describe("OVERNIGHT2 Task 21 — logging on every outcome", () => {
  it("ensureWelcomeSent logs sent / skip / failed / error with the [welcome] prefix", () => {
    for (const re of [/\[welcome\] sent/, /\[welcome\] skip already-sent/, /\[welcome\] send FAILED/, /\[welcome\] error/]) {
      expect(welcome, String(re)).toMatch(re);
    }
  });

  it("send() logs sent / failed / error with the [email] prefix (no body, domain only)", () => {
    expect(send).toMatch(/\[email\] sent template=/);
    expect(send).toMatch(/\[email\] failed template=/);
    expect(send).toMatch(/recipientDomain/); // never logs the full recipient
  });
});

describe("OVERNIGHT2 Task 21 — negative", () => {
  it("signup does NOT send the welcome (it fires on first authenticated session, not signup)", () => {
    // The signup action file, if present, must not call ensureWelcomeSent.
    let signup = "";
    try {
      signup = read("app/signup/actions.ts");
    } catch {
      try {
        signup = read("app/signup/page.tsx");
      } catch {
        signup = "";
      }
    }
    expect(signup).not.toMatch(/ensureWelcomeSent/);
  });
});
