/**
 * tests/ratelimit-upload.test.ts — application-level upload rate limiting.
 *
 * The SECOND layer behind the Cloudflare per-IP rule: a per-SUBJECT limit (3 per
 * 60s, per authenticated user or per guest IP) that a scripted logged-in session
 * cannot pass. Three layers of coverage:
 *   1. PURE — body shape, IP extraction, salted hashing, and the 429/402
 *      distinctness (a rate limit and the free-tier plan limit are different
 *      failures with different codes and messages).
 *   2. ROUTE (mocked Supabase) — a blocked request returns 429 and NEVER reaches
 *      the pipeline (no storage upload, no report row inserted → no Gemini call),
 *      and the 429 body carries no other user's data.
 *   3. LIVE DB — the atomic function: 3 pass then a 4th blocks, the window resets,
 *      guest IPs are stored HASHED (never plaintext), two subjects don't limit
 *      each other, expired-row pruning never deletes an in-window row, and a
 *      same-subject double-click RACE cannot let a 4th slip through.
 */
import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";
import postgres from "postgres";
import {
  rateLimitedBody,
  clientIpFrom,
  hashIp,
  guestIpHash,
  checkUploadRateLimit,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_SECONDS,
} from "@/lib/upload/rate-limit";
import { evaluateUploadGate } from "@/lib/upload/gate";

// ───────────────────────────── 1. PURE ──────────────────────────────────────

describe("rate-limit — body + constants (pure)", () => {
  it("the limit is 3 per 60 seconds (not lower — a real user retries/uploads two reports)", () => {
    expect(RATE_LIMIT_MAX).toBe(3);
    expect(RATE_LIMIT_WINDOW_SECONDS).toBe(60);
  });

  it("rateLimitedBody is a structured 429 body with a floored, >=1 retry", () => {
    expect(rateLimitedBody(42)).toEqual({ error: "rate_limited", retryAfterSeconds: 42 });
    expect(rateLimitedBody(0.4)).toEqual({ error: "rate_limited", retryAfterSeconds: 1 });
    expect(rateLimitedBody(12.9)).toEqual({ error: "rate_limited", retryAfterSeconds: 12 });
  });

  it("the 429 body carries NO user identity — only error + retryAfterSeconds", () => {
    expect(Object.keys(rateLimitedBody(5)).sort()).toEqual(["error", "retryAfterSeconds"]);
  });
});

describe("rate-limit — the 429 and the free-tier 402 are DISTINCT (pure)", () => {
  it("a rate-limited (429) and a plan-limited (402) failure use different codes and messages", () => {
    const rate = rateLimitedBody(30);
    const plan = evaluateUploadGate("free", 2); // free user at the 2-report limit
    expect(plan.allowed).toBe(false);
    expect(rate.error).toBe("rate_limited");
    expect(plan.body?.error).toBe("report_limit_reached");
    expect(rate.error).not.toBe(plan.body?.error);
    // No shared shape that could conflate them.
    expect(rate).not.toHaveProperty("limit");
    expect(plan.body).not.toHaveProperty("retryAfterSeconds");
  });
});

describe("rate-limit — client IP extraction (pure)", () => {
  const h = (o: Record<string, string>) => new Headers(o);

  it("prefers Cloudflare's cf-connecting-ip", () => {
    expect(
      clientIpFrom(h({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "10.0.0.1" })),
    ).toBe("203.0.113.7");
  });
  it("falls back to the FIRST hop of x-forwarded-for", () => {
    expect(clientIpFrom(h({ "x-forwarded-for": "203.0.113.9, 10.0.0.1, 10.0.0.2" }))).toBe(
      "203.0.113.9",
    );
  });
  it("falls back to x-real-ip, else null", () => {
    expect(clientIpFrom(h({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIpFrom(h({}))).toBeNull();
  });
});

describe("rate-limit — IP hashing never retains the raw IP (pure)", () => {
  const IP = "203.0.113.7";
  const SALT = "test-salt-abc";

  it("hashIp is a deterministic 64-char hex SHA-256, salted", async () => {
    const a = await hashIp(IP, SALT);
    const b = await hashIp(IP, SALT);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    // A different salt yields a different hash (not a bare, rainbow-tableable SHA).
    expect(await hashIp(IP, "other-salt")).not.toBe(a);
  });

  it("the hash never contains the raw IP substring", async () => {
    const hashed = await hashIp(IP, SALT);
    expect(hashed).not.toContain(IP);
    expect(hashed).not.toContain("203");
  });

  it("guestIpHash buckets a request with no IP under a stable hash (still limited)", async () => {
    const noIp = await guestIpHash(new Headers({}), SALT);
    expect(noIp).toMatch(/^[0-9a-f]{64}$/);
    // Same "unknown" bucket for two IP-less requests — they share one limit.
    expect(await guestIpHash(new Headers({}), SALT)).toBe(noIp);
  });
});

// ───────────────────────── 2. ROUTE (mocked) ────────────────────────────────

const { getUserMock, rpcMock, uploadMock, removeMock, insertMock, insertSingleMock } =
  vi.hoisted(() => ({
    getUserMock: vi.fn(),
    rpcMock: vi.fn(),
    uploadMock: vi.fn(),
    removeMock: vi.fn(),
    insertMock: vi.fn(),
    insertSingleMock: vi.fn(),
  }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: getUserMock } }),
  createServiceClient: () => ({
    rpc: rpcMock,
    from: (table: string) => {
      if (table === "reports") {
        return {
          // count query: .select(...).eq(...).neq(...) resolves { count }
          select: () => ({ eq: () => ({ neq: () => ({ gte: () => Promise.resolve({ count: 0 }) }) }) }),
          // insert: .insert(...).select(...).single()
          insert: (...args: unknown[]) => {
            insertMock(...args);
            return { select: () => ({ single: insertSingleMock }) };
          },
        };
      }
      // profiles: .select("plan").eq("id",…).single()
      return {
        select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: { plan: "unlimited" } }) }) }),
      };
    },
    storage: {
      from: () => ({ upload: uploadMock, remove: removeMock }),
    },
  }),
}));

import * as routeModule from "@/app/api/reports/route";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));

const { POST } = routeModule;

const OWNER = "11111111-1111-1111-1111-111111111111";

function uploadRequest(): Request {
  const fd = new FormData();
  fd.append("file", new File([new Uint8Array([1, 2, 3, 4])], "report.pdf", { type: "application/pdf" }));
  return new Request("http://localhost/api/reports", { method: "POST", body: fd });
}

beforeEach(() => {
  process.env.INTERNAL_API_SECRET = "test-secret";
  getUserMock.mockReset().mockResolvedValue({ data: { user: { id: OWNER } } });
  rpcMock.mockReset();
  uploadMock.mockReset().mockResolvedValue({ error: null });
  removeMock.mockReset().mockResolvedValue({});
  insertMock.mockReset();
  insertSingleMock.mockReset().mockResolvedValue({ data: { id: "22222222-2222-2222-2222-222222222222" } });
});

describe("rate-limit — route (positive)", () => {
  it("an ALLOWED request proceeds to upload + insert (201), keyed on the user id", async () => {
    rpcMock.mockResolvedValue({ data: [{ allowed: true, retry_after_seconds: 0 }], error: null });
    const res = await POST(uploadRequest() as never);
    expect(res.status).toBe(201);
    expect(uploadMock).toHaveBeenCalledOnce();
    expect(insertMock).toHaveBeenCalledOnce();
    // Authenticated → keyed on user_id, ip_hash null.
    expect(rpcMock).toHaveBeenCalledWith(
      "check_upload_rate_limit",
      expect.objectContaining({ p_user_id: OWNER, p_ip_hash: null, p_limit: 3, p_window_seconds: 60 }),
    );
  });
});

describe("rate-limit — route (negative / critical)", () => {
  it("a BLOCKED request returns 429 and NEVER reaches the pipeline (no upload, no report insert → no Gemini)", async () => {
    rpcMock.mockResolvedValue({ data: [{ allowed: false, retry_after_seconds: 42 }], error: null });
    const res = await POST(uploadRequest() as never);
    expect(res.status).toBe(429);
    // The blocked request created NOTHING — the pipeline is webhook-triggered by
    // the report INSERT, so "no insert" IS "no Gemini/vision call".
    expect(uploadMock).not.toHaveBeenCalled();
    expect(insertMock).not.toHaveBeenCalled();
  });

  it("the 429 body is structured and contains NO other user's data", async () => {
    rpcMock.mockResolvedValue({ data: [{ allowed: false, retry_after_seconds: 30 }], error: null });
    const res = await POST(uploadRequest() as never);
    const body = await res.json();
    expect(body).toEqual({ error: "rate_limited", retryAfterSeconds: 30 });
    expect(res.headers.get("Retry-After")).toBe("30");
  });
});

// ───────────────────────────── 3. LIVE DB ───────────────────────────────────

const hasDb = !!(
  process.env.SUPABASE_URL &&
  process.env.SUPABASE_SERVICE_ROLE_KEY &&
  process.env.SUPABASE_DB_URL
);

function service(): SupabaseClient {
  return createSbClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

describe.runIf(hasDb)("rate-limit — atomic DB function (live)", () => {
  const sql = hasDb ? postgres(process.env.SUPABASE_DB_URL!, { max: 4, ssl: "require", onnotice: () => {} }) : null!;
  const svc = hasDb ? service() : null!;
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  const usedHashes: string[] = [];
  let throwawayUserId = "";

  // A unique guest subject per test, so tests never interfere.
  function freshHash(tag: string): string {
    const h = `rltest-${tag}-${stamp}`;
    usedHashes.push(h);
    return h;
  }
  const check = (subject: { userId: string | null; ipHash: string | null }) =>
    checkUploadRateLimit(svc, subject);

  afterAll(async () => {
    // Remove every row this suite created, then the throwaway user.
    if (usedHashes.length) {
      await sql`delete from public.upload_attempts where ip_hash = any(${usedHashes})`;
    }
    if (throwawayUserId) {
      await sql`delete from public.upload_attempts where user_id = ${throwawayUserId}`;
      await svc.auth.admin.deleteUser(throwawayUserId).catch(() => {});
    }
    await sql.end();
  });

  it("first 3 guest uploads pass; the 4th within the window is blocked with a retry hint", async () => {
    const ipHash = freshHash("seq");
    const subject = { userId: null, ipHash };
    const r1 = await check(subject);
    const r2 = await check(subject);
    const r3 = await check(subject);
    const r4 = await check(subject);
    expect([r1.allowed, r2.allowed, r3.allowed]).toEqual([true, true, true]);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(r4.retryAfterSeconds).toBeLessThanOrEqual(RATE_LIMIT_WINDOW_SECONDS);
    // Exactly 3 rows were recorded — the blocked 4th inserted nothing.
    const rows = await sql`select count(*)::int as n from public.upload_attempts where ip_hash = ${ipHash}`;
    expect(rows[0].n).toBe(3);
  });

  it("a guest IP is stored HASHED, never in plaintext", async () => {
    const salt = "live-salt-xyz";
    const rawIp = "203.0.113.44";
    const ipHash = await hashIp(rawIp, salt);
    usedHashes.push(ipHash);
    const r = await check({ userId: null, ipHash });
    expect(r.allowed).toBe(true);
    const rows = await sql`select ip_hash from public.upload_attempts where ip_hash = ${ipHash}`;
    expect(rows).toHaveLength(1);
    // The stored value is the hash, and the raw IP appears nowhere in it.
    expect(rows[0].ip_hash).toBe(ipHash);
    expect(rows[0].ip_hash).not.toContain(rawIp);
    expect(rows[0].ip_hash).not.toContain("203.0.113");
  });

  it("two DIFFERENT subjects do not rate-limit each other", async () => {
    const a = freshHash("a");
    const b = freshHash("b");
    // Exhaust subject A.
    await check({ userId: null, ipHash: a });
    await check({ userId: null, ipHash: a });
    await check({ userId: null, ipHash: a });
    const aBlocked = await check({ userId: null, ipHash: a });
    expect(aBlocked.allowed).toBe(false);
    // Subject B's first upload is unaffected.
    const bFirst = await check({ userId: null, ipHash: b });
    expect(bFirst.allowed).toBe(true);
  });

  it("the window RESETS: 3 attempts aged past 60s no longer block a new upload", async () => {
    const ipHash = freshHash("window");
    await check({ userId: null, ipHash });
    await check({ userId: null, ipHash });
    await check({ userId: null, ipHash });
    expect((await check({ userId: null, ipHash })).allowed).toBe(false);
    // Age every attempt for this subject past the window.
    await sql`update public.upload_attempts set created_at = now() - interval '61 seconds' where ip_hash = ${ipHash}`;
    const after = await check({ userId: null, ipHash });
    expect(after.allowed).toBe(true);
  });

  it("boundary: a 3rd attempt at 59s still counts (blocks the 4th)", async () => {
    const ipHash = freshHash("boundary");
    // Three attempts recorded 59s ago — inside the 60s window.
    await sql`insert into public.upload_attempts (ip_hash, created_at)
              values (${ipHash}, now() - interval '59 seconds'),
                     (${ipHash}, now() - interval '59 seconds'),
                     (${ipHash}, now() - interval '59 seconds')`;
    const r = await check({ userId: null, ipHash });
    expect(r.allowed).toBe(false);
  });

  it("pruning removes only EXPIRED rows, never an in-window one", async () => {
    const ipHash = freshHash("prune");
    // One expired (90s) + one in-window (30s).
    await sql`insert into public.upload_attempts (ip_hash, created_at)
              values (${ipHash}, now() - interval '90 seconds'),
                     (${ipHash}, now() - interval '30 seconds')`;
    const r = await check({ userId: null, ipHash });
    expect(r.allowed).toBe(true); // only 1 in-window before this call
    const rows = await sql`select extract(epoch from (now() - created_at))::int as age
                           from public.upload_attempts where ip_hash = ${ipHash} order by age`;
    // The 90s row was pruned; the 30s row survived; the new attempt was added.
    expect(rows).toHaveLength(2);
    expect(rows.every((x) => x.age <= RATE_LIMIT_WINDOW_SECONDS)).toBe(true);
  });

  it("RACE: many same-subject requests at once let exactly the limit through (atomic)", async () => {
    // Create a throwaway auth user so this exercises the USER-keyed lock branch,
    // exactly the double-click / retry race the spec calls out.
    const email = `rl-race-${stamp}@example.com`;
    const { data, error } = await svc.auth.admin.createUser({
      email,
      password: "Rl-Race-Pw-9f3K!x",
      email_confirm: true,
    });
    if (error) throw new Error(`create user: ${error.message}`);
    throwawayUserId = data.user!.id;

    // Fire well more than the limit concurrently.
    const N = RATE_LIMIT_MAX + 5;
    const results = await Promise.all(
      Array.from({ length: N }, () => check({ userId: throwawayUserId, ipHash: null })),
    );
    const allowed = results.filter((r) => r.allowed).length;
    expect(allowed).toBe(RATE_LIMIT_MAX);
    // And the DB recorded exactly the limit — a 4th never slipped through.
    const rows = await sql`select count(*)::int as n from public.upload_attempts where user_id = ${throwawayUserId}`;
    expect(rows[0].n).toBe(RATE_LIMIT_MAX);
  });
});
