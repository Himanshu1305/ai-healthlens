/**
 * tests/fixes6-welcome-email.test.ts — FIXES6 Phase 2: the welcome email that
 * never fired.
 *
 * Live evidence: `welcome_email` markers were EMPTY for every recent user and no
 * `[email]` line ever logged, even though INVOICE's direct-send fix was live. The
 * send was never REACHED — the callback's PKCE exchange silently failed and the
 * user then signed in by password (a path that never touched the callback).
 *
 * The decisive assertion (per the prompt): the send function is ACTUALLY INVOKED,
 * and every path — sent, failed, skipped — LOGS. A test that only checked the UI,
 * or that the callback returns 200, would pass while nothing sends.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { ensureWelcomeSent } from "@/lib/email/welcome";
import { send } from "@/lib/email/send";

vi.mock("@/lib/email/send", () => ({ send: vi.fn(async () => ({ success: true })) }));

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

// ---- a tiny stateful fake of the Supabase service client (audit_log + profiles) ----
interface State { markers: Record<string, unknown>[]; profileName?: string | null }
function makeService(state: State) {
  class Q {
    filters: [string, unknown][] = [];
    _single = false;
    _insert: Record<string, unknown> | null = null;
    constructor(public table: string) {}
    select() { return this; }
    eq(k: string, v: unknown) { this.filters.push([k, v]); return this; }
    limit() { return this; }
    maybeSingle() { this._single = true; return this; }
    insert(row: Record<string, unknown>) { this._insert = row; return this; }
    then(resolve: (r: unknown) => void) {
      if (this.table === "audit_log") {
        if (this._insert) { state.markers.push(this._insert); return resolve({ data: this._insert, error: null }); }
        const found = state.markers.filter((m) =>
          this.filters.every(([k, v]) => m[k] === v));
        return resolve({ data: found, error: null });
      }
      if (this.table === "profiles") {
        return resolve({ data: this._single ? { display_name: state.profileName ?? null } : [], error: null });
      }
      return resolve({ data: [], error: null });
    }
  }
  return { from: (t: string) => new Q(t) } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(send).mockResolvedValue({ success: true } as never);
});

describe("FIXES6 P2 positive — the send is actually invoked, and logs", () => {
  it("DECISIVE: ensureWelcomeSent invokes send() on a first confirmation, records the marker, logs [welcome] sent", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const state: State = { markers: [] };
    const outcome = await ensureWelcomeSent(makeService(state), "u1", "a@x.com", "Asha");

    expect(send).toHaveBeenCalledTimes(1); // the call — not merely a rendered page
    expect(vi.mocked(send).mock.calls[0][0].template).toBe("welcome");
    expect(outcome).toBe("sent");
    expect(state.markers).toHaveLength(1);
    expect(state.markers[0]).toMatchObject({ action: "welcome_email", user_id: "u1" });
    expect(log.mock.calls.flat().join(" ")).toMatch(/\[welcome\] sent user=u1/);
    log.mockRestore();
  });

  it("a second confirmation does NOT re-send (idempotent) and logs the skip", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const state: State = { markers: [] };
    const svc = makeService(state);
    await ensureWelcomeSent(svc, "u1", "a@x.com", "Asha");
    const second = await ensureWelcomeSent(svc, "u1", "a@x.com", "Asha");

    expect(send).toHaveBeenCalledTimes(1); // still one
    expect(second).toBe("skipped");
    expect(log.mock.calls.flat().join(" ")).toMatch(/\[welcome\] skip already-sent user=u1/);
    log.mockRestore();
  });
});

describe("FIXES6 P2 negative — logs even when skipped; failure leaves no marker", () => {
  it("the skip path LOGS (a silent skip is indistinguishable from a silent failure)", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const state: State = { markers: [{ user_id: "u1", action: "welcome_email" }] };
    const outcome = await ensureWelcomeSent(makeService(state), "u1", "a@x.com", "Asha");
    expect(send).not.toHaveBeenCalled();
    expect(outcome).toBe("skipped");
    expect(log.mock.calls.flat().join(" ")).toMatch(/\[welcome\] skip already-sent/);
    log.mockRestore();
  });

  it("a send failure does NOT write the marker (so a later sign-in retries), and logs FAILED", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(send).mockResolvedValueOnce({ success: false } as never);
    const state: State = { markers: [] };
    const outcome = await ensureWelcomeSent(makeService(state), "u1", "a@x.com", "Asha");
    expect(outcome).toBe("failed");
    expect(state.markers).toHaveLength(0);
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[welcome\] send FAILED user=u1/);
    err.mockRestore();
  });

  it("the welcome NEVER fires on signup — only from confirmation/login", () => {
    const signup = read("app/signup/actions.ts");
    expect(signup).not.toContain("ensureWelcomeSent");
    expect(signup).not.toContain("templates/welcome");
    // The two legitimate triggers:
    expect(read("app/auth/callback/route.ts")).toContain("ensureWelcomeSent");
    expect(read("app/login/actions.ts")).toContain("ensureWelcomeSent");
  });
});

describe("FIXES6 P2 edge", () => {
  it("a stale marker from a PRIOR FAILED attempt does not exist (marker only after success), so a retry sends", async () => {
    const state: State = { markers: [] };
    const svc = makeService(state);
    vi.mocked(send).mockResolvedValueOnce({ success: false } as never); // first attempt fails
    expect(await ensureWelcomeSent(svc, "u1", "a@x.com", "Asha")).toBe("failed");
    expect(state.markers).toHaveLength(0); // no stale marker left behind
    expect(await ensureWelcomeSent(svc, "u1", "a@x.com", "Asha")).toBe("sent"); // retry works
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("a null name is resolved from the profile (nicer greeting), and it still sends", async () => {
    const state: State = { markers: [], profileName: null };
    const outcome = await ensureWelcomeSent(makeService(state), "u1", "a@x.com", null);
    expect(outcome).toBe("sent");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("no email address → logs an error and does not throw or send", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const outcome = await ensureWelcomeSent(makeService({ markers: [] }), "u1", null, "Asha");
    expect(outcome).toBe("error");
    expect(send).not.toHaveBeenCalled();
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[welcome\] no email/);
    err.mockRestore();
  });

  it("never throws — a DB error is swallowed and logged (auth/login must not break)", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const throwing = { from: () => { throw new Error("db down"); } } as never;
    await expect(ensureWelcomeSent(throwing, "u1", "a@x.com", "Asha")).resolves.toBe("error");
    expect(err.mock.calls.flat().join(" ")).toMatch(/\[welcome\] error/);
    err.mockRestore();
  });
});
