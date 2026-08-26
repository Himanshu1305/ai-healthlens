/**
 * tests/day9-frozen-parity.test.ts — Phase 3.2: the two safety-critical files
 * (pii-strip.ts, flagging.ts) are copied VERBATIM into the Edge Function's
 * _shared/ folder so the Deno pipeline uses the exact same code as the Worker.
 *
 * This test is the tripwire: if the copies ever drift from the originals, it
 * fails, forcing them back into byte-parity. It is how we keep ONE source of
 * truth for the PII allowlist (T9) and the code-computed flags (T8) across two
 * runtimes.
 *
 * A leading auto-generated header comment on a copy (if any) is ignored; the
 * substantive source must match byte-for-byte.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..");

/** Strip a single leading block comment (auto-generated header), if present. */
function stripLeadingHeader(src: string): string {
  const trimmed = src.replace(/^﻿/, "");
  const m = trimmed.match(/^\s*\/\*[\s\S]*?\*\/\s*/);
  // Only strip if a copy adds an EXTRA header; both files here share the same
  // real docstring, so we compare the substantive body after any leading block.
  return m ? trimmed.slice(m[0].length) : trimmed;
}

const PAIRS: Array<{ name: string; original: string; copy: string }> = [
  {
    name: "pii-strip.ts",
    original: "lib/pipeline/pii-strip.ts",
    copy: "supabase/functions/_shared/pii-strip.ts",
  },
  {
    name: "flagging.ts",
    original: "lib/pipeline/flagging.ts",
    copy: "supabase/functions/_shared/flagging.ts",
  },
];

describe("day9 frozen-parity: _shared copies match the originals byte-for-byte", () => {
  for (const { name, original, copy } of PAIRS) {
    it(`${name} copy is byte-identical to the original`, () => {
      const a = readFileSync(join(ROOT, original), "utf8");
      const b = readFileSync(join(ROOT, copy), "utf8");
      // Primary: exact byte-for-byte parity.
      expect(b).toBe(a);
      // Belt-and-suspenders: also equal after ignoring any leading header block,
      // so a future auto-generated header on the copy doesn't silently pass a
      // drifted body.
      expect(stripLeadingHeader(b)).toBe(stripLeadingHeader(a));
    });
  }
});
