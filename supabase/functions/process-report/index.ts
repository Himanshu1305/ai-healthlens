// supabase/functions/process-report/index.ts — Deno Edge Function entrypoint.
//
// Thin wrapper. All pipeline logic lives in pipeline.bundle.js — a self-contained
// Deno-ESM bundle of supabase/functions/_shared/pipeline.ts and its whole `@/`
// dependency graph (built by scripts/build-edge-function.mjs; npm packages are
// externalised to `npm:` specifiers). We bundle because the Supabase deploy
// bundler cannot follow our `@/` alias or reach files outside supabase/functions.
//
// Uses Deno globals (Deno.serve / Deno.env) → excluded from the app's tsc and
// never imported by vitest.
// @ts-nocheck
import { Buffer as NodeBuffer } from "node:buffer";
import { handleRequest } from "./pipeline.bundle.js";

// crypto/fields.ts (bundled) uses the global Buffer at call time — ensure it
// exists under Deno before any request runs.
if (typeof globalThis.Buffer === "undefined") globalThis.Buffer = NodeBuffer;

// Bridge Deno.env → process.env for the reused libraries (crypto/fields reads
// FIELD_ENCRYPTION_KEY; the Gemini provider reads GEMINI_API_KEY; etc.).
// SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are auto-injected by the platform.
if (typeof globalThis.process === "undefined") globalThis.process = { env: {} };
for (const key of [
  "SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "GEMINI_API_KEY",
  "OPENAI_API_KEY",
  "INTERNAL_API_SECRET",
  "FIELD_ENCRYPTION_KEY",
  "RESEND_API_KEY",
  "NEXT_PUBLIC_APP_URL",
]) {
  const v = Deno.env.get(key);
  if (v && !process.env[key]) process.env[key] = v;
}

Deno.serve((req: Request) => handleRequest(req));
