import { describe, it, expect, vi, afterEach } from "vitest";
import { storeResults } from "@/lib/pipeline/store";
import { summaryLine, sendCompletionEmails } from "@/lib/pipeline/notify";
import { isEncrypted } from "@/lib/crypto/fields";
import type { AnalysisOutput, ParameterMatch } from "@/lib/types";

// --- chainable + thenable supabase mock (captures writes) --------------------
function makeDb() {
  const inserts: Record<string, unknown[]> = {};
  const deletes: string[] = [];
  const updates: Record<string, unknown> = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function chain(table: string): any {
    const api: Record<string, unknown> = {
      select: () => api,
      insert: (rows: unknown) => {
        (inserts[table] ||= []).push(rows);
        return api;
      },
      update: (v: unknown) => {
        updates[table] = v;
        return api;
      },
      delete: () => {
        deletes.push(table);
        return api;
      },
      eq: () => api,
      in: () => api,
      order: () => api,
      limit: () => api,
      maybeSingle: () => Promise.resolve({ data: null, error: null }),
      then: (f: (v: unknown) => unknown, r?: (e: unknown) => unknown) =>
        Promise.resolve({ data: [], error: null }).then(f, r),
    };
    return api;
  }
  return { client: { from: (t: string) => chain(t) }, inserts, deletes, updates };
}

function match(canonicalName: string | null, flag: string, rawValue: string, value: number): ParameterMatch {
  return {
    rawName: canonicalName ?? "Odd Marker",
    rawValue,
    unit: "g/dL",
    confidence: 0.9,
    sourceLocation: "t",
    qualityFlags: [],
    parameterId: canonicalName ? "p-" + canonicalName : null,
    canonicalName,
    category: null,
    canonicalUnit: "g/dL",
    conversionFactor: null,
    canonicalValue: value,
    refLow: 0,
    refHigh: 100,
    criticalLow: null,
    criticalHigh: null,
    refSource: "printed_range",
    flag: flag as ParameterMatch["flag"],
    matchMethod: canonicalName ? "exact" : "unmatched",
  };
}

const OUTPUT: AnalysisOutput = {
  summary: "ok",
  urgentCare: false,
  parameters: [],
  overallLifestyle: { diet: [], exercise: [], yoga: [], sleep: [] },
  doctorDiscussionPoints: [],
  language: "en",
};

const MATCHES = [
  match("Hemoglobin", "normal", "14.2", 14.2),
  match("LDL Cholesterol", "borderline_high", "148", 148),
  match(null, "unparsed", "9.9", 9.9),
];

function baseParams(over = {}) {
  return {
    reportId: "r1",
    ownerId: "u1",
    matches: MATCHES,
    analysisOutput: OUTPUT,
    modelUsed: "gemini-flash",
    tokensIn: 100,
    tokensOut: 50,
    costUsd: 0.02,
    promptVersion: "v1",
    ...over,
  };
}

describe("storeResults — positive", () => {
  it("inserts one report_parameters row per match", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => true, periodMonth: "2026-08" });
    const rows = db.inserts["report_parameters"][0] as unknown[];
    expect(rows).toHaveLength(3);
  });

  it("raw_value is stored encrypted; canonical_value plaintext number", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    const rows = db.inserts["report_parameters"][0] as Array<{ raw_value: string; canonical_value: number }>;
    expect(isEncrypted(rows[0].raw_value)).toBe(true);
    expect(rows[0].raw_value).not.toContain("14.2");
    expect(typeof rows[0].canonical_value).toBe("number");
    expect(rows[0].canonical_value).toBe(14.2);
  });

  it("analyses row created with correct model + prompt_version", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    const a = db.inserts["analyses"][0] as { model: string; prompt_version: string; output: unknown };
    expect(a.model).toBe("gemini-flash");
    expect(a.prompt_version).toBe("v1");
    expect(a.output).toBe(OUTPUT);
  });

  it("usage_events created for an authed user with consent", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => true, periodMonth: "2026-08" });
    const u = db.inserts["usage_events"][0] as { user_id: string; kind: string; report_id: string };
    expect(u).toMatchObject({ user_id: "u1", kind: "report_analysis", report_id: "r1" });
  });

  it("audit log entry created", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    const a = db.inserts["audit_log"][0] as { action: string; table_name: string; target_id: string };
    expect(a).toMatchObject({ action: "report_analyzed", table_name: "reports", target_id: "r1" });
  });
});

describe("storeResults — negative", () => {
  it("ownerId null → no usage_events", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams({ ownerId: null }), { hasLongitudinalConsent: async () => true });
    expect(db.inserts["usage_events"]).toBeUndefined();
  });

  it("no longitudinal consent → no usage_events", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    expect(db.inserts["usage_events"]).toBeUndefined();
  });
});

describe("storeResults — edges", () => {
  it("unmatched params stored with parameter_id null", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    const rows = db.inserts["report_parameters"][0] as Array<{ parameter_id: string | null }>;
    expect(rows[2].parameter_id).toBeNull();
  });

  it("zero parameters → analyses row still created, no report_parameters insert", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams({ matches: [] }), { hasLongitudinalConsent: async () => false });
    expect(db.inserts["report_parameters"]).toBeUndefined();
    expect(db.inserts["analyses"]).toHaveLength(1);
  });

  it("idempotent: prior parameters + analysis are deleted before insert", async () => {
    const db = makeDb();
    await storeResults(db.client as never, baseParams(), { hasLongitudinalConsent: async () => false });
    expect(db.deletes).toContain("report_parameters");
    expect(db.deletes).toContain("analyses");
  });
});

describe("notify — summary + fire-and-forget", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("summaryLine is counts-only (no values)", () => {
    expect(summaryLine(MATCHES)).toBe("1 of 3 results within range");
  });

  it("anon report → no email attempted", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await sendCompletionEmails({} as never, { id: "r1", owner_id: null }, MATCHES);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("no email consent → no email attempted (Day 9, DPDP)", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await sendCompletionEmails(
      {} as never,
      { id: "r1", owner_id: "u1" },
      MATCHES,
      { hasEmailConsent: async () => false },
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("email consent granted → analysis-ready is sent", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchSpy);
    const supabase = {
      auth: { admin: { getUserById: async () => ({ data: { user: { email: "u@example.com", user_metadata: {} } } }) } },
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => Promise.resolve({ data: [], error: null }) }) }),
      }),
    };
    process.env.INTERNAL_API_SECRET = "s";
    await sendCompletionEmails(
      supabase as never,
      { id: "r1", owner_id: "u1" },
      MATCHES,
      { hasEmailConsent: async () => true, hasLongitudinalConsent: async () => false },
    );
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(String(fetchSpy.mock.calls[0][0])).toContain("/api/email/send");
  });

  it("email failure does not throw (fire-and-forget)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const supabase = {
      auth: { admin: { getUserById: async () => ({ data: { user: { email: "u@example.com", user_metadata: {} } } }) } },
      from: () => ({
        select: () => ({ eq: () => ({ eq: () => Promise.resolve({ data: [], error: null }) }) }),
      }),
    };
    await expect(
      sendCompletionEmails(
        supabase as never,
        { id: "r1", owner_id: "u1" },
        MATCHES,
        { hasEmailConsent: async () => true },
      ),
    ).resolves.toBeUndefined();
  });
});
