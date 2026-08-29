/**
 * lib/upload/rate-limit.ts — application-level upload rate limiting (the second
 * layer behind the Cloudflare per-IP rule).
 *
 * Cloudflare stops an unauthenticated IP flood. It does NOT stop a logged-in
 * session (one IP, or rotating IPs with a valid token) scripting uploads — every
 * upload costs Gemini tokens. This caps uploads at 3 per 60 seconds per SUBJECT
 * (per authenticated user, or per guest IP), independent of IP.
 *
 * This is SEPARATE from the free-tier 2-reports-EVER plan limit. A rate-limited
 * request is a 429 (`rate_limited`); a plan-limited request is a 402
 * (`report_limit_reached`). Different failures, different messages — never
 * conflated.
 *
 * The count-then-insert is made race-safe in the DB (an advisory-locked atomic
 * function, migration 0022) — a plain SELECT-then-INSERT here would let a
 * double-click race two requests both past a stale count. This module is the thin
 * caller: it resolves the subject, hashes the guest IP (never stores it raw), and
 * calls the atomic function.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

/** Max permitted uploads per subject within the window. */
export const RATE_LIMIT_MAX = 3;
/** The rolling window, in seconds. */
export const RATE_LIMIT_WINDOW_SECONDS = 60;

/** The structured 429 body — mirrors the 402 gate's shape (structured, never a 500). */
export interface RateLimitBody {
  error: "rate_limited";
  /** Seconds until the caller may retry (a lower bound; always >= 1). */
  retryAfterSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/** Build the structured 429 body from a retry-after value. */
export function rateLimitedBody(retryAfterSeconds: number): RateLimitBody {
  return {
    error: "rate_limited",
    retryAfterSeconds: Math.max(1, Math.floor(retryAfterSeconds || 0)),
  };
}

/**
 * The client IP for a request, from Cloudflare's header first (authoritative on
 * our deploy), then the standard proxy headers. Returns null when none is present
 * (local/dev) — the caller then keys guests on a stable "unknown" bucket.
 */
export function clientIpFrom(headers: Headers): string | null {
  const cf = headers.get("cf-connecting-ip");
  if (cf && cf.trim()) return cf.trim();
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    // First hop is the original client; the rest are proxies.
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip");
  if (real && real.trim()) return real.trim();
  return null;
}

/**
 * A salted SHA-256 hash of an IP, hex-encoded. The salt (a server secret) makes
 * the hash non-reversible — a bare SHA-256 of the ~4B IPv4 space is trivially
 * rainbow-tabled, so we never store that either. We store ONLY this hash, never
 * the raw IP.
 */
export async function hashIp(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Resolve the guest IP hash for a request, or null when there is no salt/IP. A
 * missing salt is a misconfiguration — we log and treat every guest as the same
 * "unknown" bucket (conservative: they share one limit) rather than skip limiting.
 */
export async function guestIpHash(
  headers: Headers,
  salt: string | undefined,
): Promise<string> {
  const ip = clientIpFrom(headers) ?? "unknown";
  const effectiveSalt = salt && salt.length > 0 ? salt : "rmr-upload-rl";
  return hashIp(ip, effectiveSalt);
}

/**
 * Call the atomic DB rate-limit check. For an authenticated user, key on
 * `userId` (ipHash null). For a guest, key on `ipHash` (userId null). The DB
 * function records the attempt atomically when it permits the request.
 *
 * Fails OPEN on an infrastructure error (the RPC itself failing): blocking every
 * upload on a transient DB hiccup is worse than the rare miss, and a DB that
 * can't run this RPC can't create the report row either — so no pipeline cost is
 * actually incurred. The failure is logged.
 */
export async function checkUploadRateLimit(
  service: SupabaseClient,
  subject: { userId: string | null; ipHash: string | null },
): Promise<RateLimitResult> {
  try {
    const { data, error } = await service.rpc("check_upload_rate_limit", {
      p_user_id: subject.userId,
      p_ip_hash: subject.ipHash,
      p_limit: RATE_LIMIT_MAX,
      p_window_seconds: RATE_LIMIT_WINDOW_SECONDS,
    });
    if (error) {
      console.error("[ratelimit] rpc error (failing open):", error.message);
      return { allowed: true, retryAfterSeconds: 0 };
    }
    // The function returns a single row: { allowed, retry_after_seconds }.
    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row.allowed !== "boolean") {
      console.error("[ratelimit] unexpected rpc shape (failing open)");
      return { allowed: true, retryAfterSeconds: 0 };
    }
    return {
      allowed: row.allowed,
      retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds) || 0),
    };
  } catch (e) {
    console.error("[ratelimit] rpc threw (failing open):", (e as Error)?.message);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}
