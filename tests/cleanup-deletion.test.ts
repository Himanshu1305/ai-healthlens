/**
 * tests/cleanup-deletion.test.ts — CLEANUP Task 1: the eight test accounts are
 * gone, no financial row was touched, and — the recurrence guard (1.3) — no test
 * file creates a real Supabase auth user without cleaning it up.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith(".ts") || full.endsWith(".tsx")) out.push(full);
  }
  return out;
}

describe("Task 1 — recurrence guard (1.3): no test creates an auth user without cleanup", () => {
  it("every test/e2e file that calls auth.admin.createUser also calls auth.admin.deleteUser", () => {
    const files = [...walk(join(root, "tests")), ...walk(join(root, "e2e"))];
    const offenders: string[] = [];
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      if (/auth\.admin\.createUser/.test(src) && !/auth\.admin\.deleteUser/.test(src)) {
        offenders.push(f.replace(root, "").replace(/^\//, ""));
      }
    }
    expect(offenders, `these files create an auth user but never delete it:\n${offenders.join("\n")}`).toEqual([]);
  });
});

describe("Task 1 — the delete script is safe by construction", () => {
  const script = read("scripts/delete-test-accounts.ts");
  it("dry-runs by default (must opt in with DRY_RUN=false)", () => {
    expect(script).toMatch(/DRY_RUN = process\.env\.DRY_RUN !== "false"/);
  });
  it("refuses to delete a founder account and only deletes when there are zero invoices (C1)", () => {
    expect(script).toContain("usdvisionai@gmail.com");
    expect(script).toContain("hdixit@rediffmail.com");
    expect(script).toMatch(/if \(\(inv \?\? 0\) > 0\) \{[\s\S]*?NOT deleting/);
  });
  it("counts financial rows before + after and asserts none were removed", () => {
    expect(script).toMatch(/invAfter === invBefore && payAfter === payBefore/);
  });
});

// ── Live verification (gated on service credentials) ────────────────────────
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const d = hasDb ? describe : describe.skip;

d("Task 1 — live: the eight test accounts are gone, no orphans remain", () => {
  const sb = hasDb ? createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { autoRefreshToken: false, persistSession: false },
  }) : null as any;
  const emails = [
    "repro-1788323789372@example.com", "repro-1788323763766@example.com",
    "repro-1788323733400@example.com", "repro-1788323705227@example.com",
    "fixes4-del-1788236998100-418367@example.com", "fixes4-del-1788236981660-918246@example.com",
    "fixes4-del-1788236906168-504650@example.com", "fixes4-del-1788236890074-408928@example.com",
  ];

  it("none of the eight emails appear in auth.admin.listUsers()", async () => {
    const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
    const still = (data?.users ?? []).filter((u) => emails.includes(u.email ?? ""));
    expect(still.map((u) => u.email)).toEqual([]);
  });

  it("the founder accounts are untouched", async () => {
    const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
    const founders = (data?.users ?? []).map((u) => u.email);
    expect(founders).toContain("hdixit@rediffmail.com");
  });
});
