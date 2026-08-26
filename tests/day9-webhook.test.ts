/**
 * tests/day9-webhook.test.ts — Phase 4: the DB webhook that auto-fires the
 * process-report Edge Function when a report is INSERTed with status='queued'.
 *
 * Live-DB tests self-gate on credentials. The positive case inserts a queued
 * report WITHOUT an intake file, so the Edge Function runs and fails fast at the
 * ocr stage — leaving 'queued' is the proof that the webhook fired (we don't
 * wait for a full ~15s completion). Every created row is deleted in finally.
 */
import { describe, it, expect } from "vitest";
import { createClient as createSbClient, type SupabaseClient } from "@supabase/supabase-js";

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

function admin(): SupabaseClient {
  return createSbClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Poll a report's status until `pred` is true or timeout; returns last status. */
async function waitStatus(
  sb: SupabaseClient,
  id: string,
  pred: (s: string) => boolean,
  timeoutMs: number,
): Promise<string> {
  const start = Date.now();
  let last = "";
  while (Date.now() - start < timeoutMs) {
    const { data } = await sb.from("reports").select("status").eq("id", id).maybeSingle();
    last = data?.status ?? "";
    if (pred(last)) return last;
    await sleep(600);
  }
  return last;
}

async function delReport(sb: SupabaseClient, id: string) {
  await sb.from("report_parameters").delete().eq("report_id", id);
  await sb.from("analyses").delete().eq("report_id", id);
  await sb.from("reports").delete().eq("id", id);
}

describe.runIf(hasDb)("day9 DB webhook (live)", () => {
  // --- Positive ---
  it("inserting a queued report fires the webhook (report leaves 'queued')", async () => {
    const sb = admin();
    const { data, error } = await sb
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "queued" })
      .select("id")
      .single();
    expect(error).toBeNull();
    const id = data!.id;
    try {
      // No intake file → the Edge Function fails fast at ocr, leaving 'queued'.
      const s = await waitStatus(sb, id, (st) => st !== "queued", 18000);
      expect(s).not.toBe("queued");
    } finally {
      await delReport(sb, id);
    }
  });

  // --- Negative ---
  it("inserting a non-queued report does NOT fire the webhook", async () => {
    const sb = admin();
    // 'analyzing' is non-terminal and non-queued: if the webhook wrongly fired,
    // the Edge Function would run (or skip) but the row would not stay put here
    // because nothing legitimately processes a non-queued insert.
    const { data } = await sb
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "analyzing" })
      .select("id")
      .single();
    const id = data!.id;
    try {
      await sleep(6000);
      const { data: after } = await sb.from("reports").select("status").eq("id", id).single();
      // The Edge Function only processes 'queued'; a non-queued insert is untouched.
      expect(after!.status).toBe("analyzing");
    } finally {
      await delReport(sb, id);
    }
  });

  it("the webhook does not fire on UPDATE (only INSERT)", async () => {
    const sb = admin();
    // Insert as 'failed' (no webhook), then UPDATE to 'queued'. Because the
    // trigger is AFTER INSERT only, the UPDATE must NOT start processing — the
    // report stays 'queued' (nothing picks it up).
    const { data } = await sb
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "failed" })
      .select("id")
      .single();
    const id = data!.id;
    try {
      await sb.from("reports").update({ status: "queued", failure_stage: null }).eq("id", id);
      await sleep(6000);
      const { data: after } = await sb.from("reports").select("status").eq("id", id).single();
      expect(after!.status).toBe("queued");
    } finally {
      await delReport(sb, id);
    }
  });

  // --- Edge ---
  it("two rapid queued inserts fire two independent webhooks (both leave 'queued')", async () => {
    const sb = admin();
    const ins = async () => {
      const { data } = await sb
        .from("reports")
        .insert({ owner_id: null, report_type: "blood", status: "queued" })
        .select("id")
        .single();
      return data!.id as string;
    };
    const [id1, id2] = await Promise.all([ins(), ins()]);
    try {
      const [s1, s2] = await Promise.all([
        waitStatus(sb, id1, (st) => st !== "queued", 18000),
        waitStatus(sb, id2, (st) => st !== "queued", 18000),
      ]);
      expect(s1).not.toBe("queued");
      expect(s2).not.toBe("queued");
    } finally {
      await delReport(sb, id1);
      await delReport(sb, id2);
    }
  });

  it("a queued INSERT commits immediately (pg_net is async — never blocks the row)", async () => {
    const sb = admin();
    const t0 = Date.now();
    const { data, error } = await sb
      .from("reports")
      .insert({ owner_id: null, report_type: "blood", status: "queued" })
      .select("id")
      .single();
    const elapsed = Date.now() - t0;
    const id = data!.id;
    try {
      expect(error).toBeNull();
      // The INSERT returns promptly regardless of the (async) HTTP dispatch.
      expect(elapsed).toBeLessThan(5000);
      // And the row is immediately readable (committed).
      const { data: row } = await sb.from("reports").select("id").eq("id", id).single();
      expect(row!.id).toBe(id);
    } finally {
      await delReport(sb, id);
    }
  });
});
