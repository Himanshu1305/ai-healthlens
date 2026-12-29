// vitest global setup — load .dev.vars into process.env so integration tests
// (live Supabase) have credentials locally. In CI (no .dev.vars) these vars are
// absent and the DB-dependent describe blocks self-gate via `describe.runIf`.
import { loadDevVars } from "../scripts/_env";

// 29 Dec 2026 — the only Supabase project IS production, so a plain `npm test`
// must never reach it: .dev.vars is loaded ONLY when explicitly asked for with
// RMR_TESTS_LIVE_DB=1. Without it the live-DB describe blocks skip themselves,
// exactly as in CI.
if (process.env.RMR_TESTS_LIVE_DB === "1") {
  loadDevVars();
} else {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
}

// Provide test-only dummy secrets so functions that require env vars don't
// throw or misbehave in environments without a .dev.vars file (CI, cloud).
// 64 hex chars = 32 zero bytes — valid key format, never used in production.
process.env.FIELD_ENCRYPTION_KEY ??= "0".repeat(64);
// Dummy internal API secret — allows auth-gated route tests to pass the
// secret check by using the same value the test reads from process.env.
process.env.INTERNAL_API_SECRET ??= "test-internal-secret-dummy";
// Dummy Gemini key — prevents callWithKeyFailover() from throwing before
// it calls the injected mock invoke in extraction2 tests. Never used to
// reach the live API: every extraction2 test injects its own mock invoke
// that ignores the key argument entirely.
process.env.GEMINI_API_KEY ??= "AIza-test-dummy-key-never-sent-to-api";
