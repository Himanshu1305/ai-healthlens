/**
 * /enter-results (hand-typed results). Everything here runs on mocks — the route
 * is a write endpoint and is never pointed at a real database.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";

const state = vi.hoisted(() => ({
  user: null as { id: string } | null,
  insertError: null as null | { code: string; message: string },
  reportCount: 0,
  inserts: [] as Array<{ table: string; row: Record<string, unknown> }>,
  updates: [] as Array<{ table: string; row: Record<string, unknown> }>,
  deletes: [] as string[],
  stored: [] as Array<import("@/lib/pipeline/store").StoreResultsParams>,
  storeFails: false,
  rate: { allowed: true, retryAfterSeconds: 0 },
  analyzeCalls: [] as unknown[][],
}));

const DICT = [
  { id: "p-hb", canonical_name: "Hemoglobin", display_name: "Hemoglobin", category: "CBC", canonical_unit: "g/dL" },
  { id: "p-glu", canonical_name: "Fasting Glucose", display_name: "Fasting Glucose", category: "Diabetes", canonical_unit: "mg/dL" },
];
const RANGES = [
  { parameter_id: "p-hb", source: "icmr", low: 12, high: 15 },
  { parameter_id: "p-glu", source: "icmr", low: 70, high: 100 },
];

function fakeService() {
  return {
    from(table: string) {
      const rows =
        table === "parameters" ? DICT : table === "reference_ranges" ? RANGES : [];
      let op = "select";
      const b: Record<string, unknown> = {};
      const chain = () => b;
      b.select = chain;
      b.eq = chain;
      b.neq = chain;
      b.gte = chain;
      b.insert = (row: Record<string, unknown>) => {
        state.inserts.push({ table, row });
        return Promise.resolve({ error: table === "reports" ? state.insertError : null });
      };
      b.update = (row: Record<string, unknown>) => {
        state.updates.push({ table, row });
        return b;
      };
      b.delete = () => {
        op = "delete";
        state.deletes.push(table);
        return b;
      };
      b.single = () => Promise.resolve({ data: { plan: "free" }, error: null });
      b.maybeSingle = () => Promise.resolve({ data: null, error: null });
      b.then = (resolve: (v: unknown) => unknown) =>
        resolve({ data: op === "select" ? rows : null, count: state.reportCount, error: null });
      return b;
    },
  };
}

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
  createServiceClient: () => fakeService(),
}));
vi.mock("@/lib/upload/rate-limit", async (orig) => ({
  ...(await orig<typeof import("@/lib/upload/rate-limit")>()),
  checkUploadRateLimit: async () => state.rate,
}));
vi.mock("@/lib/ai/index", () => ({
  analyzeReport: async (...args: unknown[]) => {
    state.analyzeCalls.push(args);
    throw new Error("model unavailable in tests");
  },
}));
vi.mock("@/lib/pipeline/store", () => ({
  storeResults: async (_s: unknown, p: import("@/lib/pipeline/store").StoreResultsParams) => {
    if (state.storeFails) throw new Error("store failed");
    state.stored.push(p);
  },
}));
vi.mock("@/lib/pipeline/notify", () => ({ sendCompletionEmails: async () => {} }));

import { POST } from "@/app/api/reports/manual/route";
import { manualReportSchema } from "@/lib/manual/schema";
import { parsePasted } from "@/lib/manual/paste";
import { parseStrictNumber } from "@/lib/manual/number";
import { sameUnit } from "@/lib/manual/units";
import { valueBandScale } from "@/lib/results/value-band-scale";
import { buildResultsView } from "@/lib/results/build";
import { synthesisSafetyViolations } from "@/lib/content/synthesis-safety";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


const row = (o: Record<string, unknown> = {}) => ({ name: "Hemoglobin", value: "11", unit: "g/dL", ...o });

function call(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest("http://test.local/api/reports/manual", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  state.user = null;
  state.insertError = null;
  state.reportCount = 0;
  state.storeFails = false;
  state.rate = { allowed: true, retryAfterSeconds: 0 };
  state.inserts.length = 0;
  state.updates.length = 0;
  state.deletes.length = 0;
  state.stored.length = 0;
  state.analyzeCalls.length = 0;
});

const flags = () => state.stored[0].matches.map((m) => m.flag);

describe("validation", () => {
  it.each(["abc", "5,6,7", "<5", "1e5", "0x10", "", "12 g"])("rejects the value %j", (value) => {
    expect(manualReportSchema.safeParse({ rows: [row({ value })] }).success).toBe(false);
  });
  it("reads a decimal comma as Spanish/Portuguese readers type it (29 Dec)", () => {
    expect(parseStrictNumber("5,6")).toBe(5.6);
    expect(parseStrictNumber("0,85")).toBe(0.85);
    expect(parseStrictNumber("-1,5")).toBe(-1.5);
    // three digits after the comma is a thousands separator, never a decimal
    expect(parseStrictNumber("1,200")).toBe(1200);
    expect(manualReportSchema.safeParse({ rows: [row({ value: "5,6" })] }).success).toBe(true);
  });
  it("reads plain and grouped numbers", () => {
    expect(parseStrictNumber("1,50,000")).toBe(150000);
    expect(parseStrictNumber("150,000")).toBe(150000);
    expect(parseStrictNumber("-2.5")).toBe(-2.5);
  });
  it("allows 1 to 60 rows, names of 120 characters, any unit text", () => {
    const parse = (rows: unknown[]) => manualReportSchema.safeParse({ rows }).success;
    expect(parse([])).toBe(false);
    expect(parse(Array(60).fill(row()))).toBe(true);
    expect(parse(Array(61).fill(row()))).toBe(false);
    expect(parse([row({ name: "a".repeat(121) })])).toBe(false);
    expect(parse([row({ name: "123" })])).toBe(false);
    expect(parse([row({ unit: "bananas/fortnight" })])).toBe(true);
    expect(parse([row({ low: "15", high: "12" })])).toBe(false);
  });
  it("rejects unknown keys, so a client cannot send a flag or a range source", () => {
    expect(manualReportSchema.safeParse({ rows: [row({ flag: "normal" })] }).success).toBe(false);
    expect(manualReportSchema.safeParse({ rows: [row({ refSource: "icmr" })] }).success).toBe(false);
    expect(manualReportSchema.safeParse({ rows: [row()], ownerId: "x" }).success).toBe(false);
  });
});

describe("POST /api/reports/manual", () => {
  it("stores a manual report with server-computed flags", async () => {
    const res = await call({ rows: [row(), row({ name: "Fasting Glucose", value: "90", unit: "mg/dl" })] });
    expect(res.status).toBe(201);
    const report = state.inserts.find((i) => i.table === "reports")!.row;
    expect(report).toMatchObject({ input_kind: "manual", status: "extracting", owner_id: null });
    expect(flags()).toEqual(["low", "normal"]);
    expect(state.stored[0].modelUsed).toBe("none"); // a failed explanation never blocks
    expect(state.updates.at(-1)!.row).toMatchObject({ status: "complete" });
    expect(res.cookies.getAll().length).toBe(1); // guest upload counter, as for uploads
  });

  it("uses the typed range over the dictionary's, in the typed unit", async () => {
    await call({ rows: [row({ value: "110", unit: "g/L", low: "120", high: "150" })] });
    const [m] = state.stored[0].matches;
    expect(m).toMatchObject({ flag: "low", refSource: "printed_range", refLow: 120, canonicalValue: 110 });
  });

  it.each(["mmol/L", "", "g/L", "units"])(
    "never compares a value in unit %j with a dictionary range in another unit",
    async (unit) => {
      await call({ rows: [row({ name: "Fasting Glucose", value: "5.4", unit })] });
      expect(state.stored[0].matches[0]).toMatchObject({
        flag: "unparsed",
        refSource: "none",
        refLow: null,
        refHigh: null,
        criticalLow: null,
      });
    },
  );

  it("a range typed on one side decides on its own", async () => {
    await call({ rows: [row({ name: "Fasting Glucose", value: "5.4", unit: "mmol/L", high: "6" })] });
    expect(flags()).toEqual(["normal"]);
  });

  it("refuses cleanly before migration 0034, writing nothing and calling no model", async () => {
    state.insertError = {
      code: "23514",
      message: 'new row for relation "reports" violates check constraint "reports_input_kind_check"',
    };
    const res = await call({ rows: [row()] });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "manual_unavailable" });
    expect(state.stored).toHaveLength(0);
    expect(state.analyzeCalls).toHaveLength(0);
    expect(res.cookies.getAll()).toHaveLength(0);
  });

  it("removes the report if storing fails", async () => {
    state.storeFails = true;
    expect((await call({ rows: [row()] })).status).toBe(500);
    expect(state.deletes).toContain("reports");
  });

  it("applies the rate limit and the report limits", async () => {
    state.rate = { allowed: false, retryAfterSeconds: 30 };
    const limited = await call({ rows: [row()] });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("Retry-After")).toBe("30");

    state.rate = { allowed: true, retryAfterSeconds: 0 };
    expect((await call({ rows: [row()] }, { cookie: "rmr_anon_reports=99" })).status).toBe(402);
    state.user = { id: "u1" };
    state.reportCount = 9999;
    // The account limit applies once the Friends & Family beta (lib/beta.ts) ends.
    process.env.RMR_BETA = "off";
    try {
      expect((await call({ rows: [row()] })).status).toBe(402);
    } finally {
      delete process.env.RMR_BETA;
    }
    expect(state.inserts).toHaveLength(0);
  });

  it("requires the member to belong to the signed-in user", async () => {
    state.user = { id: "u1" };
    const res = await call({ rows: [row()], memberId: "7f9c24e8-3b2a-4f1e-9d5b-1c2e3f4a5b6c" });
    expect(res.status).toBe(400);
    expect(state.inserts).toHaveLength(0);
  });

  it("rejects non-JSON, oversized and malformed bodies with 400", async () => {
    expect((await call({ rows: [row()] }, { "Content-Type": "text/plain" })).status).toBe(400);
    expect((await call("{nope")).status).toBe(400);
    expect((await call(JSON.stringify({ rows: [row()], signature: "x".repeat(40_000) }))).status).toBe(400);
    expect(state.inserts).toHaveLength(0);
  });
});

describe("paste helper", () => {
  it("reads name, value, unit and range", () => {
    const { rows, skipped } = parsePasted(
      [
        "Haemoglobin\t11.2\tg/dL\t12.0 - 15.0",
        "CA 125  35 U/mL (< 35)",
        "Platelet Count 1,50,000 /cumm 1,50,000-4,10,000",
        "WBC 7.2 H 10^3/uL 4 to 11",
        "Vitamin B12: 180 pg/mL",
      ].join("\n"),
    );
    expect(skipped).toEqual([]);
    expect(rows[0]).toEqual({ name: "Haemoglobin", value: "11.2", unit: "g/dL", low: "12.0", high: "15.0" });
    expect(rows[1]).toEqual({ name: "CA 125", value: "35", unit: "U/mL", low: "", high: "35" });
    expect(rows[2]).toMatchObject({ value: "1,50,000", unit: "/cumm", low: "1,50,000" });
    expect(rows[3]).toMatchObject({ name: "WBC", value: "7.2", unit: "10^3/uL", high: "11" });
    expect(rows[4]).toMatchObject({ name: "Vitamin B12", value: "180", unit: "pg/mL" });
  });
  it("reports lines it cannot read instead of guessing", () => {
    const { rows, skipped } = parsePasted("Complete Blood Count\nGlucose 5,6 mmol/L\nUrine sugar Nil\n");
    expect(rows).toEqual([]);
    expect(skipped).toHaveLength(3);
  });
});

describe("display of typed values", () => {
  it("treats only spellings of one unit as the same unit", () => {
    expect(sameUnit("µg/dL", "mcg/dl")).toBe(true);
    expect(sameUnit("/cumm", "/µL")).toBe(true);
    expect(sameUnit("gm%", "g/dL")).toBe(true);
    expect(sameUnit("g/L", "g/dL")).toBe(false);
    expect(sameUnit("", "")).toBe(false);
  });
  it("shows a published scale only in its own unit", () => {
    expect(valueBandScale("Fasting Glucose", 110, "mg/dL")).not.toBeNull();
    expect(valueBandScale("Fasting Glucose", 5.4, "mmol/L")).toBeNull();
    expect(valueBandScale("Fasting Glucose", 5.4, "")).toBeNull();
    expect(valueBandScale("Fasting Glucose", 110)).not.toBeNull(); // uploads unchanged
  });
  it("never borrows the dictionary unit for a typed value without one", () => {
    const base = {
      raw_name: "Fasting Glucose", parameter_id: "p-glu", canonical_value: 5.4, unit: null,
      ref_low: null, ref_high: null, ref_source: "none", flag: "unparsed",
      parameters: { display_name: "Fasting Glucose", canonical_unit: "mg/dL" },
    };
    const show = (quality_flags: string[]) =>
      buildResultsView([{ ...base, quality_flags }] as never, null).params[0];
    const typed = show(["manual_entry"]);
    expect(typed.unit).toBe("");
    expect(typed.enteredByHand).toBe(true);
    expect(show([]).unit).toBe("mg/dL");
  });
});

describe("page copy, links and migration", () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
  const LOCALES = ["en", "hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"];
  const en = JSON.parse(read("locales/en.json")).manual as Record<string, string>;
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

  it.each(LOCALES)("%s has every manual string with the same placeholders", (loc) => {
    const m = JSON.parse(read(`locales/${loc}.json`)).manual as Record<string, string>;
    expect(Object.keys(m)).toEqual(Object.keys(en));
    for (const k of Object.keys(en)) expect(holes(m[k]), k).toEqual(holes(en[k]));
  });
  it("copy passes the safety checks and never claims a file is stored or deleted", () => {
    for (const [k, v] of Object.entries(en)) {
      expect(synthesisSafetyViolations(v, { requireCitation: false }), k).toEqual([]);
      expect(v, k).not.toMatch(/never stored|deleted within/i);
    }
  });
  it("is linked from the homepage, upload page and search index", () => {
    // The homepage tiles moved into components/home/HomeView.tsx (native homepages, Dec 2026).
    expect(read("components/home/HomeView.tsx")).toContain('href: "/enter-results"');
    expect(read("app/(app)/upload/page.tsx")).toContain('href="/enter-results"');
    expect(read("public/search-index.json")).toContain('"/enter-results"');
  });
  it("migration 0034 widens input_kind", () => {
    expect(read("supabase/migrations/0034_report_input_kind_manual.sql")).toContain(
      "check (input_kind in ('pdf', 'image', 'manual'))",
    );
  });
});
