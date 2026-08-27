/**
 * tests/sessionA-invoicing-schema.test.ts — Session A, Phase 2.
 *
 * The invoicing schema as a REAL, APPLIED migration (the BornClock bug that must
 * not recur). These tests run against the live DB. Every mutating scenario runs
 * inside a transaction that is ROLLED BACK, so the real RMR/26-27 counter stays
 * at next_value=1 and the manual Phase-9 proof still gets invoice 0001. The
 * genuine-concurrency test uses a disposable series it cleans up afterwards.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { computeGst, seriesFor } from "@/lib/invoices/gst";

const DB_URL = process.env.SUPABASE_DB_URL;
const hasDb = !!DB_URL;

// A pool with a few connections so the concurrency test is genuinely concurrent.
const sql = hasDb ? postgres(DB_URL!, { max: 5, ssl: "require", onnotice: () => {} }) : null;

class Rollback extends Error {}

/** Run `fn` in a transaction, then ROLL BACK — returns fn's value; assert outside. */
async function inRollback<T>(fn: (tx: postgres.TransactionSql) => Promise<T>): Promise<T> {
  let out: T;
  try {
    await sql!.begin(async (tx) => {
      out = await fn(tx as unknown as postgres.TransactionSql);
      throw new Rollback();
    });
  } catch (e) {
    if (!(e instanceof Rollback)) throw e;
  }
  return out!;
}

interface IssueOverrides {
  paymentId?: string;
  series?: string;
  userId?: string | null;
  subscriptionId?: string | null;
  orderId?: string | null;
  taxMode?: "CGST_SGST" | "IGST" | "EXPORT";
  currency?: "INR" | "USD";
  gross?: number;
  taxable?: number;
  cgst?: number;
  sgst?: number;
  igst?: number;
  fxRate?: number | null;
  lineItems?: unknown;
}

let pidCounter = 0;
function issueArgs(o: IssueOverrides = {}) {
  const taxMode = o.taxMode ?? "CGST_SGST";
  const currency = o.currency ?? (taxMode === "EXPORT" ? "USD" : "INR");
  const gross = o.gross ?? 199;
  const auto =
    taxMode === "EXPORT"
      ? { taxable: gross, cgst: 0, sgst: 0, igst: 0 }
      : computeGst(gross, taxMode);
  const fxRate = "fxRate" in o ? o.fxRate ?? null : taxMode === "EXPORT" ? 83 : null;
  pidCounter += 1;
  return {
    paymentId: o.paymentId ?? `pay_test_${Date.now()}_${pidCounter}`,
    series: o.series ?? seriesFor(taxMode),
    userId: o.userId ?? null,
    subscriptionId: o.subscriptionId ?? null,
    orderId: o.orderId ?? null,
    taxMode,
    currency,
    gross,
    taxable: o.taxable ?? auto.taxable,
    cgst: o.cgst ?? auto.cgst,
    sgst: o.sgst ?? auto.sgst,
    igst: o.igst ?? auto.igst,
    fxRate,
    lineItems: o.lineItems ?? [{ description: "ReadMyReport Pro (test)", sac: "998439", amount: gross }],
  };
}

type IssuedRow = { invoice_no: string; seq: number; series: string; tax_mode: string };

async function callIssue(
  q: postgres.Sql | postgres.TransactionSql,
  a: ReturnType<typeof issueArgs>,
): Promise<IssuedRow> {
  const rows = await q`select * from public.issue_invoice(
    ${a.paymentId}, ${a.series}, ${a.userId}, ${a.subscriptionId}, ${a.orderId},
    ${a.taxMode}, ${a.currency}, ${a.gross}, ${a.taxable}, ${a.cgst}, ${a.sgst},
    ${a.igst}, ${a.fxRate}, ${null}, ${"IN"}, ${null}, ${null}, ${null},
    ${q.json(a.lineItems as postgres.JSONValue)})`;
  return rows[0] as unknown as IssuedRow;
}

async function currentNext(series: string): Promise<number> {
  const [row] = await sql!`select next_value from public.invoice_counters where series = ${series}`;
  return Number((row as { next_value: string }).next_value);
}

afterAll(async () => {
  if (sql) await sql.end();
});

describe.runIf(hasDb)("sessionA invoicing schema — positive", () => {
  it("all four tables exist and both counter series are seeded", async () => {
    const [counters, invoices, webhooks, payments] = await Promise.all([
      sql!`select series from public.invoice_counters order by series`,
      sql!`select 1 from public.invoices limit 1`,
      sql!`select 1 from public.webhook_events limit 1`,
      sql!`select 1 from public.payments limit 1`,
    ]);
    void invoices;
    void webhooks;
    void payments;
    const series = counters.map((r) => (r as { series: string }).series);
    expect(series).toContain("RMR/26-27");
    expect(series).toContain("RMR/EXP/26-27");
  });

  it("issue_invoice allocates RMR/26-27/0001 then 0002 for domestic invoices", async () => {
    const { r1, r2 } = await inRollback(async (tx) => {
      const r1 = await callIssue(tx, issueArgs({}));
      const r2 = await callIssue(tx, issueArgs({}));
      return { r1, r2 };
    });
    expect(r1.invoice_no).toBe("RMR/26-27/0001");
    expect(r2.invoice_no).toBe("RMR/26-27/0002");
  });

  it("an EXPORT invoice draws from the RMR/EXP/26-27 series", async () => {
    const r = await inRollback((tx) =>
      callIssue(tx, issueArgs({ taxMode: "EXPORT", currency: "USD", gross: 99, fxRate: 83 })),
    );
    expect(r.invoice_no).toBe("RMR/EXP/26-27/0001");
    expect(r.tax_mode).toBe("EXPORT");
  });
});

describe.runIf(hasDb)("sessionA invoicing schema — negative", () => {
  it("calling issue_invoice twice with the same payment_id returns the same number and creates no second row", async () => {
    const { a, b, count } = await inRollback(async (tx) => {
      const pid = `pay_idem_${Date.now()}`;
      const a = await callIssue(tx, issueArgs({ paymentId: pid }));
      const b = await callIssue(tx, issueArgs({ paymentId: pid }));
      const [{ count }] = await tx`select count(*)::int as count from public.invoices where payment_id = ${pid}`;
      return { a, b, count: Number((count as unknown as number)) };
    });
    expect(a.invoice_no).toBe(b.invoice_no);
    expect(count).toBe(1);
  });

  it("an invoice that does not foot is rejected by the constraint", async () => {
    await expect(
      inRollback((tx) => callIssue(tx, issueArgs({ taxMode: "IGST", gross: 199, taxable: 100, igst: 10 }))),
    ).rejects.toThrow(/invoices_foots|check constraint|violates/i);
  });

  it("an EXPORT invoice with a non-zero tax is rejected", async () => {
    await expect(
      inRollback((tx) =>
        callIssue(tx, issueArgs({ taxMode: "EXPORT", currency: "USD", gross: 99, fxRate: 83, taxable: 94, igst: 5 })),
      ),
    ).rejects.toThrow(/invoices_export_shape|check constraint|violates/i);
  });

  it("an EXPORT invoice with a null fx_rate is rejected", async () => {
    await expect(
      inRollback((tx) =>
        callIssue(tx, issueArgs({ taxMode: "EXPORT", currency: "USD", gross: 99, fxRate: null })),
      ),
    ).rejects.toThrow(/invoices_export_shape|check constraint|violates/i);
  });

  it("a client-side (anon) read of webhook_events is denied by RLS", async () => {
    const service = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const anon = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const eventId = `evt_rls_${Date.now()}`;
    await service.from("webhook_events").insert({ provider: "razorpay", event_id: eventId, type: "test", raw: {} });
    try {
      const { data } = await anon.from("webhook_events").select("event_id").eq("event_id", eventId);
      // RLS with zero policies → the row is invisible to anon (empty, never leaked).
      expect(data ?? []).toHaveLength(0);
    } finally {
      await service.from("webhook_events").delete().eq("event_id", eventId);
    }
  });
});

describe.runIf(hasDb)("sessionA invoicing schema — edge", () => {
  it("a rolled-back transaction does not burn a number (after a successful insert)", async () => {
    const before = await currentNext("RMR/26-27");
    await inRollback((tx) => callIssue(tx, issueArgs({})));
    expect(await currentNext("RMR/26-27")).toBe(before);
  });

  it("a failed insert leaves next_value unchanged (number not burned)", async () => {
    const before = await currentNext("RMR/26-27");
    await expect(
      inRollback((tx) => callIssue(tx, issueArgs({ taxable: 100 }))),
    ).rejects.toThrow();
    expect(await currentNext("RMR/26-27")).toBe(before);
  });

  it("sequence 10000 formats without breaking the lpad", async () => {
    const r = await inRollback(async (tx) => {
      await tx`update public.invoice_counters set next_value = 10000 where series = 'RMR/26-27'`;
      return callIssue(tx, issueArgs({}));
    });
    expect(r.invoice_no).toBe("RMR/26-27/10000");
  });

  it("concurrent issue_invoice calls produce distinct sequential numbers with no gap", async () => {
    const series = `CONCUR/TEST/${Date.now()}`;
    await sql!`insert into public.invoice_counters (series, next_value) values (${series}, 1)`;
    try {
      const results = await Promise.all(
        Array.from({ length: 5 }, (_, i) =>
          callIssue(sql!, issueArgs({ series, taxMode: "IGST", currency: "INR", paymentId: `pay_conc_${Date.now()}_${i}` })),
        ),
      );
      const seqs = results.map((r) => Number(r.seq)).sort((a, b) => a - b);
      expect(seqs).toEqual([1, 2, 3, 4, 5]);
    } finally {
      await sql!`delete from public.invoices where series = ${series}`;
      await sql!`delete from public.invoice_counters where series = ${series}`;
    }
  });
});
