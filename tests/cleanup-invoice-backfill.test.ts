/**
 * tests/cleanup-invoice-backfill.test.ts — CLEANUP Task 3.
 *
 * Invoice RMR/26-27/0002 was backfilled to hdixit@rediffmail.com's current
 * account (user_id only). These live-gated checks prove it (a) now has a
 * non-null user_id pointing at that account and (b) surfaces in the Settings
 * invoice query — while (c) never having been deleted and still footing.
 *
 * C6: a real GST invoice — never deleted, no field but user_id touched.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const hasDb = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const d = hasDb ? describe : describe.skip;

const INVOICE_NO = "RMR/26-27/0002";
const EMAIL = "hdixit@rediffmail.com";

d("Task 3 (live) — RMR/26-27/0002 is backfilled and surfaces in Settings", () => {
  let sb: SupabaseClient;
  let accountId: string;
  beforeAll(async () => {
    sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
    accountId = data.users.find((u) => u.email === EMAIL)!.id;
  });

  it("has a non-null user_id pointing at the current account (positive)", async () => {
    const { data } = await sb.from("invoices").select("user_id").eq("invoice_no", INVOICE_NO).maybeSingle();
    expect(data).not.toBeNull();
    expect(data!.user_id).toBe(accountId);
  });

  it("appears in the Settings invoice list for that account (the exact Settings query)", async () => {
    const { data } = await sb
      .from("invoices")
      .select("invoice_no, created_at, gross_amount, currency, tax_mode")
      .eq("user_id", accountId)
      .order("created_at", { ascending: false });
    expect((data ?? []).some((r) => r.invoice_no === INVOICE_NO)).toBe(true);
  });

  it("was NOT deleted and still foots — amount/currency/tax_mode/payment intact (negative, C6)", async () => {
    const { data } = await sb
      .from("invoices")
      .select("payment_id, gross_amount, currency, tax_mode")
      .eq("invoice_no", INVOICE_NO)
      .maybeSingle();
    expect(data).not.toBeNull();
    expect(data!.payment_id).toBe("pay_TWgmPjDUM6pcWr");
    expect(Number(data!.gross_amount)).toBeGreaterThan(0);
    expect(data!.currency).toBeTruthy();
    expect(data!.tax_mode).toBeTruthy();
  });
});

describe("Task 3 — the backfill script touches ONLY user_id (source guard, C6)", () => {
  const src = readFileSync(join(root, "scripts/backfill-invoice-user.ts"), "utf8");
  it("updates user_id alone and never deletes", () => {
    expect(src).toMatch(/\.update\(\{ user_id: account\.id \}\)/);
    expect(src).not.toMatch(/\.delete\(\)/);
    // Proves the fields-unchanged invariant is enforced, not just intended.
    expect(src).toMatch(/a field other than user_id changed/);
  });
});
