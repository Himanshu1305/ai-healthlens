/**
 * scripts/build-edge-function.mjs — bundle the Edge Function pipeline into a
 * single, self-contained Deno-ESM file.
 *
 * The Supabase deploy bundler cannot follow our `@/…` alias or reach files
 * outside supabase/functions, so we pre-bundle pipeline.ts and its whole `@/`
 * dependency graph here (with esbuild) into
 * supabase/functions/process-report/pipeline.bundle.js. process-report/index.ts
 * imports that bundle with a plain relative path.
 *
 *   node scripts/build-edge-function.mjs   (also runs before deploy)
 *
 * Rules:
 *  - `@/…` resolves to the repo file (so we keep ONE source of truth in lib/).
 *  - `@/lib/pipeline/pii-strip` and `@/lib/pipeline/flagging` resolve to the
 *    _shared/ frozen copies, so the deployed bundle literally contains the
 *    byte-identical safety-critical code the frozen-parity test guards.
 *  - npm packages stay EXTERNAL, rewritten to `npm:<pkg>@<ver>` for Deno.
 *  - `node:*` builtins stay external (Deno provides them).
 */
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve, extname } from "node:path";
import { existsSync } from "node:fs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// npm packages the pipeline uses at runtime → pinned npm: specifiers for Deno.
const NPM = {
  "@supabase/supabase-js": "npm:@supabase/supabase-js@2.112.3",
  unpdf: "npm:unpdf@1.8.1",
  "@google/generative-ai": "npm:@google/generative-ai@0.24.1",
  "fastest-levenshtein": "npm:fastest-levenshtein@1.0.16",
};

// The two frozen files resolve to the _shared byte-identical copies.
const FROZEN = {
  "@/lib/pipeline/pii-strip": "supabase/functions/_shared/pii-strip.ts",
  "@/lib/pipeline/flagging": "supabase/functions/_shared/flagging.ts",
};

function resolveAlias(spec) {
  const frozen = FROZEN[spec];
  const rel = frozen ?? spec.replace(/^@\//, "");
  const base = frozen ? join(ROOT, rel) : join(ROOT, rel);
  if (extname(base) && existsSync(base)) return base;
  for (const cand of [base + ".ts", base + ".tsx", join(base, "index.ts")]) {
    if (existsSync(cand)) return cand;
  }
  return null;
}

const denoResolve = {
  name: "deno-resolve",
  setup(b) {
    // npm packages → external npm: specifiers.
    b.onResolve({ filter: /.*/ }, (args) => {
      if (args.path in NPM) return { path: NPM[args.path], external: true };
      if (args.path.startsWith("node:")) return { path: args.path, external: true };
      if (args.path.startsWith("@/")) {
        const file = resolveAlias(args.path);
        if (!file) throw new Error(`cannot resolve alias ${args.path}`);
        return { path: file };
      }
      return undefined; // let esbuild handle relative/local paths
    });
  },
};

await build({
  entryPoints: [join(ROOT, "supabase/functions/_shared/pipeline.ts")],
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "esnext",
  outfile: join(ROOT, "supabase/functions/process-report/pipeline.bundle.js"),
  plugins: [denoResolve],
  legalComments: "none",
  logLevel: "info",
});

console.log("✅ built supabase/functions/process-report/pipeline.bundle.js");
