/**
 * The Android app's own addresses (/api/app/*): token required and verified,
 * consent and ownership enforced on the server, files removed on delete, and the
 * website's own addresses unaffected by an Authorization header.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


const ME = "11111111-1111-4111-8111-111111111111";
const OTHER = "99999999-9999-4999-8999-999999999999";
const MINE = "22222222-2222-4222-8222-222222222222";
const THEIRS = "33333333-3333-4333-8333-333333333333";
const GUEST = "44444444-4444-4444-8444-444444444444";
const GOOD = "aaa.bbb.ccc";

type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {};
let files: string[] = [];
let failRemove = false;
const deletedUsers: string[] = [];

/** Just enough of the Supabase client: filters, ordering, single rows, writes. */
function table(name: string) {
  const keep: Array<(r: Row) => boolean> = [];
  let op: "select" | "delete" | "update" | "upsert" = "select";
  let patch: Row = {};
  let single = false;
  const run = () => {
    const all = (db[name] ??= []);
    const hit = all.filter((r) => keep.every((f) => f(r)));
    if (op === "delete") db[name] = all.filter((r) => !hit.includes(r));
    if (op === "update") hit.forEach((r) => Object.assign(r, patch));
    if (op === "upsert") all.push(patch);
    return { data: single ? (hit[0] ?? null) : hit, error: null, count: hit.length };
  };
  const q: Record<string, unknown> = {
    select: () => q, order: () => q, limit: () => q, range: () => q,
    eq: (k: string, v: unknown) => (keep.push((r) => r[k] === v), q),
    neq: (k: string, v: unknown) => (keep.push((r) => r[k] !== v), q),
    is: (k: string, v: unknown) => (keep.push((r) => (r[k] ?? null) === v), q),
    in: (k: string, v: unknown[]) => (keep.push((r) => v.includes(r[k])), q),
    maybeSingle: () => ((single = true), q), single: () => ((single = true), q),
    delete: () => ((op = "delete"), q),
    update: (p: Row) => ((op = "update"), (patch = p), q),
    upsert: (p: Row | Row[]) => ((op = "upsert"), (patch = Array.isArray(p) ? p[0] : p), q),
    insert: (p: Row) => ((op = "upsert"), (patch = p), q),
    then: (ok: (v: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve().then(run).then(ok, no),
  };
  return q;
}
const client = {
  from: table,
  auth: {
    getUser: async (jwt?: string) => (jwt === GOOD ? { data: { user: { id: ME, email: "me@example.com" } }, error: null } : { data: { user: null }, error: { message: "bad token" } }),
    admin: { deleteUser: async (id: string) => (deletedUsers.push(id), { error: null }) },
  },
  storage: {
    from: () => ({
      list: async (folder: string) => {
        const inside = files.filter((f) => f.startsWith(`${folder}/`)).map((f) => f.slice(folder.length + 1).split("/")[0]);
        return { data: [...new Set(inside)].map((name) => ({ name })), error: null };
      },
      remove: async (paths: string[]) => (failRemove ? { error: { message: "no" } } : ((files = files.filter((f) => !paths.includes(f))), { error: null })),
    }),
  },
};
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ ...client, auth: { ...client.auth } }) }));
const siteAuth = vi.fn(async () => ({ data: { user: null }, error: null }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_u: string, key: string) => (key === "service" ? client : { ...client, auth: { getUser: siteAuth } }),
}));
vi.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], get: () => undefined, set: () => {} }), headers: async () => new Headers() }));

const call = (path: string, init: { method?: string; token?: string | null; body?: unknown; origin?: string; lang?: string } = {}) =>
  new NextRequest(`https://readmyreport.com${path}`, {
    method: init.method ?? "GET",
    headers: {
      ...(init.token === null ? {} : { authorization: `Bearer ${init.token ?? GOOD}` }),
      origin: init.origin ?? "https://localhost",
      ...(init.lang ? { "x-app-lang": init.lang } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
const none = { params: Promise.resolve({}) };
const at = (id: string) => ({ params: Promise.resolve({ id }) });
const report = (id: string, owner: string | null, status = "complete"): Row => ({ id, owner_id: owner, member_id: null, status, failure_stage: null, lab_name: "Lab", report_date: "2026-12-28", created_at: "2026-12-28T00:00:00Z", age_band: null, sex: null, review_candidates: null });

beforeEach(() => {
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  delete process.env.INTERNAL_API_SECRET;
  for (const k of Object.keys(db)) delete db[k];
  db.reports = [report(MINE, ME), report(THEIRS, OTHER), report(GUEST, null)];
  db.report_parameters = [
    { id: 1, report_id: MINE, parameter_id: "p1", raw_name: "Hemoglobin", value: 11.2, canonical_value: 11.2, unit: "g/dL", ref_low: 12, ref_high: 15, ref_source: "printed_range", flag: "low", quality_flags: [], parameters: { display_name: "Hemoglobin", canonical_unit: "g/dL", category: "cbc" } },
    { id: 2, report_id: MINE, parameter_id: "p2", raw_name: "Potassium", value: 6.8, canonical_value: 6.8, unit: "mmol/L", ref_low: 3.5, ref_high: 5.1, ref_source: "printed_range", flag: "critical_high", quality_flags: [], parameters: { display_name: "Potassium", canonical_unit: "mmol/L", category: "electrolytes" } },
    { id: 3, report_id: MINE, parameter_id: null, raw_name: "Strange Test", value: null, canonical_value: null, unit: null, ref_low: 1, ref_high: 2, ref_source: "printed_range", flag: "unparsed", quality_flags: [], parameters: null },
  ];
  db.analyses = [{ id: "a1", report_id: MINE, output: { parameters: [{ canonicalName: "Hemoglobin", whatYourValueMeans: "A little low." }] } }];
  db.user_consents = [{ user_id: ME, member_id: null, granted: true, consent_versions: { purpose: "analysis" } }];
  files = [`${ME}/${MINE}/page-01_a.jpg`, `${ME}/old-report/b.pdf`, `${OTHER}/${THEIRS}/c.pdf`];
  failRemove = false;
  deletedUsers.length = 0;
  siteAuth.mockClear();
});

describe("who may call", () => {
  it("refuses a missing, malformed or unverified token on every address", async () => {
    const routes = await Promise.all([
      import("@/app/api/app/me/route"), import("@/app/api/app/consent/route"), import("@/app/api/app/account/route"), import("@/app/api/app/feedback/route"),
      import("@/app/api/app/questions/route"), import("@/app/api/app/questions/[id]/route"), import("@/app/api/app/reports/route"), import("@/app/api/app/reports/[id]/route"),
      import("@/app/api/app/reports/[id]/confirm/route"), import("@/app/api/app/reports/[id]/localize/route"), import("@/app/api/app/reports/[id]/pdf/route"),
    ]);
    let checked = 0;
    for (const r of routes as unknown as Array<Record<string, (q: NextRequest, c: unknown) => Promise<Response>>>) {
      for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
        if (!r[method]) continue;
        for (const token of [null, "not-a-token", "xxx.yyy.zzz"]) {
          const res = await r[method](call("/x", { token, method, ...(method === "GET" ? {} : { body: {} }) }), at(MINE));
          expect(res.status, method).toBe(401);
          checked++;
        }
      }
    }
    expect(checked).toBe(45);
    expect(db.reports).toHaveLength(3);
  });

  it("answers the app's origin only", async () => {
    const { GET, OPTIONS } = await import("@/app/api/app/me/route");
    expect((await GET(call("/api/app/me"), none)).headers.get("access-control-allow-origin")).toBe("https://localhost");
    expect((await GET(call("/api/app/me", { origin: "https://evil.example" }), none)).headers.get("access-control-allow-origin")).toBeNull();
    expect(OPTIONS(call("/api/app/me", { origin: "https://evil.example", method: "OPTIONS" })).headers.get("access-control-allow-origin")).toBeNull();
    expect((await GET(call("/api/app/me"), none)).headers.get("cache-control")).toContain("no-store");
  });

  it("website addresses still ignore an Authorization header", async () => {
    const { GET } = await import("@/app/api/reports/[id]/route");
    const res = await GET(call(`/api/reports/${MINE}`), at(MINE));
    expect(siteAuth).toHaveBeenCalled();
    expect(res.status).toBe(403);
  });
});

describe("reports", () => {
  it("shows only my reports; others' and guests' look absent", async () => {
    const list = await (await import("@/app/api/app/reports/route")).GET(call("/api/app/reports"), none);
    const { reports } = await list.json();
    expect(reports.map((r: Row) => r.id)).toEqual([MINE]);
    expect(reports[0].counts).toEqual({ total: 3, within: 0, outside: 2 });
    const one = await import("@/app/api/app/reports/[id]/route");
    for (const id of [THEIRS, GUEST, "nonsense"]) {
      expect((await one.GET(call("/x"), at(id))).status).toBe(404);
      expect((await one.DELETE(call("/x", { method: "DELETE" }), at(id))).status).toBe(404);
    }
    for (const r of ["confirm", "localize"] as const) {
      const m = r === "confirm" ? await import("@/app/api/app/reports/[id]/confirm/route") : await import("@/app/api/app/reports/[id]/localize/route");
      expect((await m.POST(call("/x", { method: "POST", body: { lang: "hi" } }), at(THEIRS))).status).toBe(404);
    }
    expect((await (await import("@/app/api/app/reports/[id]/pdf/route")).GET(call("/x"), at(THEIRS))).status).toBe(404);
    expect(db.reports).toHaveLength(3);
  });

  it("a finished report: urgent leads, flags come from the lab's values, unreadable is never guessed", async () => {
    const res = await (await import("@/app/api/app/reports/[id]/route")).GET(call("/x"), at(MINE));
    const b = await res.json();
    expect(res.status).toBe(200);
    expect(b.urgent).toBe(true);
    expect(b.results[0]).toMatchObject({ name: "Potassium", tone: "critical", value: "6.8", system: "kidney" });
    expect(b.results.find((r: Row) => r.name === "Hemoglobin")).toMatchObject({ tone: "warn", flag: "low", low: 12, high: 15, meaning: "A little low." });
    expect(b.results.find((r: Row) => r.name === "Strange Test")).toMatchObject({ value: null, reason: "unreadable", tone: "muted" });
    expect(b.counts).toEqual({ total: 3, within: 0, outside: 2, uncomparable: 1 });
    expect(b.questions.length).toBeGreaterThan(0);
    expect(b.needsLocalizing).toBe(false);
    const hi = await (await (await import("@/app/api/app/reports/[id]/route")).GET(call("/x", { lang: "hi" }), at(MINE))).json();
    expect(hi.needsLocalizing).toBe(true);
  });

  it("photo values wait for my check, and unsure ones are marked", async () => {
    Object.assign(db.reports[0], { status: "review", review_candidates: { matches: [{ canonicalName: null, rawName: "HB", rawValue: "11.2", unit: null, refLow: null, refHigh: null, confidence: 0.3 }] } });
    const b = await (await (await import("@/app/api/app/reports/[id]/route")).GET(call("/x"), at(MINE))).json();
    expect(b).toMatchObject({ status: "review", values: [{ index: 0, name: "HB", value: "11.2", unsure: true, page: 1 }] });
  });

  it("delete removes files, results and report; if files can not go, nothing is called deleted", async () => {
    const { DELETE } = await import("@/app/api/app/reports/[id]/route");
    failRemove = true;
    expect((await DELETE(call("/x", { method: "DELETE" }), at(MINE))).status).toBe(500);
    expect(db.reports).toHaveLength(3);
    failRemove = false;
    expect((await DELETE(call("/x", { method: "DELETE" }), at(MINE))).status).toBe(200);
    expect(db.reports.map((r) => r.id)).toEqual([THEIRS, GUEST]);
    expect(db.report_parameters).toHaveLength(0);
    expect(files).toEqual([`${ME}/old-report/b.pdf`, `${OTHER}/${THEIRS}/c.pdf`]);
  });
});

describe("consent", () => {
  it("nothing is uploaded, confirmed, translated or saved without it", async () => {
    db.user_consents = [];
    const go = [
      (await import("@/app/api/app/reports/route")).POST(call("/x", { method: "POST", body: {} }), none),
      (await import("@/app/api/app/reports/[id]/confirm/route")).POST(call("/x", { method: "POST", body: {} }), at(MINE)),
      (await import("@/app/api/app/reports/[id]/localize/route")).POST(call("/x", { method: "POST", body: { lang: "hi" } }), at(MINE)),
      (await import("@/app/api/app/questions/route")).POST(call("/x", { method: "POST", body: { question: "Why?" } }), none),
    ];
    for (const r of await Promise.all(go)) {
      expect(r.status).toBe(403);
      expect(await r.json()).toEqual({ error: "consent_required" });
    }
  });
  it("the required choice can not be skipped at the start", async () => {
    const { POST } = await import("@/app/api/app/consent/route");
    expect((await POST(call("/x", { method: "POST", body: { analysis: false, email: true } }), none)).status).toBe(400);
  });
});

describe("account", () => {
  it("needs the exact confirmation, clears every file of mine, then the account", async () => {
    const { DELETE } = await import("@/app/api/app/account/route");
    expect((await DELETE(call("/x", { method: "DELETE", body: { confirm: "delete" } }), none)).status).toBe(400);
    failRemove = true;
    expect((await DELETE(call("/x", { method: "DELETE", body: { confirm: "DELETE" } }), none)).status).toBe(500);
    expect(deletedUsers).toEqual([]);
    failRemove = false;
    expect((await DELETE(call("/x", { method: "DELETE", body: { confirm: "DELETE" } }), none)).status).toBe(200);
    expect(files).toEqual([`${OTHER}/${THEIRS}/c.pdf`]);
    expect(deletedUsers).toEqual([ME]);
  });
});
