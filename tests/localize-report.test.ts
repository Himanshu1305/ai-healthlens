/**
 * tests/localize-report.test.ts — the reader's own report, explained in their
 * language. Gemini is ALWAYS mocked here; nothing calls a live API or database.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { createElement } from "react";
import { createTranslator, NextIntlClientProvider } from "next-intl";
import { renderToReadableStream } from "react-dom/server.edge";

const h = vi.hoisted(() => ({
  gemini: vi.fn(),
  user: null as { id: string } | null,
  lang: undefined as string | undefined,
  db: {} as Record<string, Record<string, unknown>[]>,
  missing: new Set<string>(),
  allowed: true,
  writes: [] as string[],
}));

// A tiny in-memory stand-in for the Supabase query builder.
function query(table: string) {
  const filters: Array<(r: Record<string, unknown>) => boolean> = [];
  let op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  let payload: Record<string, unknown> = {};
  let one = false;
  const run = () => {
    if (h.missing.has(table)) return { data: null, error: { code: "PGRST205", message: "no table" } };
    const rows = (h.db[table] ??= []);
    const hit = () => rows.filter((r) => filters.every((f) => f(r)));
    if (op !== "select") h.writes.push(`${op}:${table}`);
    if (op === "insert" || op === "upsert") {
      const keys = table === "analysis_localizations" || table === "analysis_localization_jobs";
      if (keys && rows.some((r) => r.analysis_id === payload.analysis_id && r.language === payload.language)) {
        return { data: null, error: op === "upsert" ? null : { code: "23505", message: "duplicate" } };
      }
      rows.push({ id: `row-${rows.length + 1}`, ...payload });
      return { data: null, error: null };
    }
    if (op === "update") {
      const found = hit();
      found.forEach((r) => Object.assign(r, payload));
      return { data: found, error: null };
    }
    if (op === "delete") {
      h.db[table] = rows.filter((r) => !filters.every((f) => f(r)));
      return { data: null, error: null };
    }
    const found = hit();
    return { data: one ? (found[0] ?? null) : found, error: null, count: found.length };
  };
  const q: Record<string, unknown> = {
    select: () => q,
    eq: (k: string, v: unknown) => (filters.push((r) => r[k] === v), q),
    neq: (k: string, v: unknown) => (filters.push((r) => r[k] !== v), q),
    in: (k: string, v: unknown[]) => (filters.push((r) => v.includes(r[k])), q),
    is: () => q,
    gte: () => q,
    order: () => q,
    limit: () => q,
    maybeSingle: () => ((one = true), q),
    insert: (p: Record<string, unknown>) => ((op = "insert"), (payload = p), q),
    upsert: (p: Record<string, unknown>) => ((op = "upsert"), (payload = p), q),
    update: (p: Record<string, unknown>) => ((op = "update"), (payload = p), q),
    delete: () => ((op = "delete"), q),
    then: (ok: (v: unknown) => unknown, bad: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, bad),
  };
  return q;
}

vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: () => ({
    from: query,
    rpc: async () => ({ data: [{ allowed: h.allowed, retry_after_seconds: 30 }], error: null }),
  }),
  createClient: async () => ({ auth: { getUser: async () => ({ data: { user: h.user } }) }, from: query }),
}));
vi.mock("@/lib/ai/providers/gemini", () => ({ callGeminiWithSystem: h.gemini }));
// next/font only runs inside a Next build; the results page reaches it through LocalizedSection.
vi.mock("@/content/i18n/fonts", () => ({ LANG_FONT_VAR: {}, langFontStyle: () => ({}) }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (h.lang ? { value: h.lang } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({ refresh: () => {}, replace: () => {}, push: () => {} }),
  usePathname: () => "/results/x",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async (arg: string | { locale?: string; namespace: string }) => {
    const { locale = "en", namespace } = typeof arg === "string" ? { namespace: arg } : arg;
    const en = (await import("@/locales/en.json")).default as Record<string, object>;
    const own = (await import(`@/locales/${locale}.json`)).default as Record<string, object>;
    const messages = { [namespace]: { ...en[namespace], ...own[namespace] } };
    return createTranslator({ locale, messages, namespace } as never);
  },
}));

import {
  LOCALIZE_LANGS,
  analysisProse,
  backCheckFails,
  buildLocalizePrompt,
  localizeStrings,
  nativeProblem,
  normaliseDigits,
  type LocalizeCall,
} from "@/lib/ai/localize-analysis";
import { AVOID_WORDS } from "@/content/i18n/plain-words";
import { loadReportStrings } from "@/lib/results/report-prose";
import { waitForLocalization, LOCALIZE_DEADLINE_MS, LOCALIZE_POLL_MS } from "@/lib/results/localize-client";
import { createServiceClient } from "@/lib/supabase/server";
import { POST } from "@/app/api/reports/[id]/localize/route";
import ResultsPage from "@/app/(app)/results/[id]/page";
import { FOUNDER_V3_ANALYSIS } from "./fixtures/resultsfix";

const root = fileURLToPath(new URL("..", import.meta.url));
const RID = "3f63f5f9-dde2-4fdf-84f6-142dd1e3b810";

/** A well-behaved Hindi "model": keeps every number, stays short. */
const hindi = (english: string) =>
  `आसान शब्द ${(english.match(/\d+(?:\.\d+)?/g) ?? []).join(" और ")} डॉक्टर से पूछें`;

function fakeCall(over: { native?: (s: string, k: string) => unknown; back?: (s: string) => string } = {}) {
  return vi.fn<LocalizeCall>(async (system, user) => {
    const { items } = JSON.parse(user) as { items: Record<string, string> };
    const isBack = system.startsWith("Translate each item");
    const out = Object.fromEntries(
      Object.entries(items).map(([k, v]) => [
        k,
        isBack ? (over.back?.(v) ?? "Plain words. Ask a doctor.") : over.native ? over.native(v, k) : hindi(v),
      ]),
    );
    return { text: JSON.stringify({ items: out }), tokensIn: 10, tokensOut: 20 };
  });
}

function seed(ownerId: string | null = null) {
  const row = (name: string, value: number, low: number, high: number, flag: string, unit: string) => ({
    report_id: RID,
    parameter_id: name,
    raw_name: name,
    value,
    canonical_value: value,
    unit,
    ref_low: low,
    ref_high: high,
    ref_source: "printed_range",
    flag,
    quality_flags: [],
    parameters: { display_name: name, category: "haematology" },
  });
  h.db = {
    reports: [{ id: RID, owner_id: ownerId, status: "complete", patient_name: null, age_band: null, sex: null }],
    report_parameters: [
      row("Hemoglobin", 11.4, 12, 15, "borderline_low", "g/dL"),
      row("RBC", 3.53, 3.8, 4.8, "low", "million/µL"),
      row("Platelet Count", 250, 150, 410, "normal", "10^3/µL"),
    ],
    analyses: [{ id: "an-1", report_id: RID, output: FOUNDER_V3_ANALYSIS }],
    analysis_localizations: [],
    analysis_localization_jobs: [],
    parameter_fallbacks: [],
  };
}

beforeEach(() => {
  seed();
  h.user = null;
  h.lang = undefined;
  h.allowed = true;
  h.missing.clear();
  h.writes = [];
  h.gemini.mockReset().mockImplementation(fakeCall());
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const post = (lang: unknown = "hi", id = RID) =>
  POST(
    new Request("http://localhost/x", { method: "POST", body: JSON.stringify({ lang }) }) as unknown as NextRequest,
    { params: Promise.resolve({ id }) },
  );
const status = async (r: Response) => ((await r.json()) as { status?: string }).status;

describe("prompt", () => {
  it("carries the writing rules, safety line and avoid list for each language", () => {
    for (const lang of LOCALIZE_LANGS) {
      const { system, user } = buildLocalizePrompt(["Your value is 11.4 g/dL."], lang);
      expect(system).toContain("Do not translate word by word");
      expect(system).toContain("never over 20");
      expect(system).toContain("Never say the reader has a condition");
      expect(system).toContain("Never name a medicine");
      expect(system).toContain("Western digits");
      for (const w of AVOID_WORDS[lang]) expect(system).toContain(w);
      expect(JSON.parse(user)).toEqual({ items: { s1: "Your value is 11.4 g/dL." } });
    }
    expect(buildLocalizePrompt(["a b"], "hi").system).toContain("आप");
  });

  it("sends prose only: no name, id or flag field", async () => {
    h.db.reports[0].patient_name = "Asha Verma";
    const strings = await loadReportStrings(createServiceClient(), h.db.reports[0] as never, FOUNDER_V3_ANALYSIS);
    const { user } = buildLocalizePrompt(strings, "hi");
    expect(user).not.toContain("Asha");
    expect(user).not.toContain(RID);
    expect(user).not.toContain("borderline_low");
    expect(analysisProse(FOUNDER_V3_ANALYSIS)).toContain(FOUNDER_V3_ANALYSIS.reportSummary);
    expect(strings.length).toBeGreaterThan(20);
  });
});

describe("validation", () => {
  const en = "Your level is 11.4 and the range is 12 to 15.";
  const ok = "आपका लेवल 11.4 है। सीमा 12 से 15 है।";
  it("passes a faithful native sentence", () => expect(nativeProblem(en, ok, "hi")).toBeNull());
  it.each([
    ["आपका लेवल 11.4 है। सीमा 12 से 15 है और 20 भी।", "new_number"],
    ["आपका लेवल 11.4 है।", "lost_number"],
    ["आपका लेवल ११.४ है। सीमा १२ से १५ है।", "non_western_digit"],
    ["आपके रक्त में 11.4 है। सीमा 12 से 15 है।", "tough_word"],
    ["Your level is 11.4, range 12 to 15.", "not_translated"],
    [`${"शब्द ".repeat(31)}11.4 12 15`, "sentence_too_long"],
    [42, "empty"],
  ])("rejects %s", (native, reason) => expect(nativeProblem(en, native, "hi")).toBe(reason));

  it("normalises Indic and Arabic-Indic digits", () => {
    expect(normaliseDigits("१२ ১২ ١٢ ۱۲ ௧௨")).toBe("12 12 12 12 12");
  });
  it("matches Latin avoid words whole", () => {
    expect(nativeProblem("The adrenal gland test is here.", "La prueba de la glándula adrenal está aquí.", "es")).toBeNull();
    expect(nativeProblem("The kidney test is here.", "La prueba renal está aquí.", "es")).toBe("tough_word");
  });
});

describe("safety back-check", () => {
  it("flags diagnosis, prediction and 'you have'", () => {
    expect(backCheckFails("This suggests anaemia.", "x")).toBe(true);
    expect(backCheckFails("You will develop problems.", "x")).toBe(true);
    expect(backCheckFails("You have diabetes.", "x")).toBe(true);
    expect(backCheckFails("", "x")).toBe(true);
    expect(backCheckFails("Your doctor reads these together.", "x")).toBe(false);
  });

  it("drops only the failing field and keeps the rest", async () => {
    const call = fakeCall({
      native: (s) => (s.includes("second") ? "खराब वाक्य डॉक्टर" : "अच्छा वाक्य डॉक्टर"),
      back: () => "Fine sentence.",
    });
    const back = vi.fn<LocalizeCall>(async (system, user) => {
      if (!system.startsWith("Translate each item")) return call(system, user);
      const { items } = JSON.parse(user) as { items: Record<string, string> };
      return {
        text: JSON.stringify({
          items: Object.fromEntries(
            Object.entries(items).map(([k, v]) => [k, v.startsWith("खराब") ? "This suggests anaemia." : "Fine."]),
          ),
        }),
      };
    });
    const r = await localizeStrings(["The first one.", "The second one.", "The third one."], "hi", back);
    expect(Object.keys(r!.strings)).toEqual(["The first one.", "The third one."]);
    expect(r!.fallbackFields).toBe(1);
  });

  it("a broken response is retried once, then given up", async () => {
    const bad = vi.fn<LocalizeCall>(async () => ({ text: "not json" }));
    expect(await localizeStrings(["One sentence here."], "hi", bad)).toBeNull();
    expect(bad).toHaveBeenCalledTimes(2);
    const good = fakeCall();
    bad.mockReset().mockImplementationOnce(async () => ({ text: "{}" })).mockImplementation(good);
    expect((await localizeStrings(["One sentence here."], "hi", bad))?.fallbackFields).toBe(0);
  });

  it("an unreachable back-check never shows unverified text; a hang times out", async () => {
    const noBack = vi.fn<LocalizeCall>(async (s, u) => {
      if (s.startsWith("Translate each item")) throw new Error("down");
      return fakeCall()(s, u);
    });
    expect(await localizeStrings(["One sentence here."], "hi", noBack)).toBeNull();
    const hang = vi.fn<LocalizeCall>(() => new Promise(() => {}));
    expect(await localizeStrings(["One sentence here."], "hi", hang, 5)).toBeNull();
  });
});

describe("POST /api/reports/[id]/localize", () => {
  it("writes once, then answers from the cache", async () => {
    expect(await status(await post())).toBe("ready");
    const saved = h.db.analysis_localizations[0] as { output: { strings: object }; language: string };
    expect(saved.language).toBe("hi");
    expect(Object.keys(saved.output.strings).length).toBeGreaterThan(20);
    expect(h.db.analysis_localization_jobs).toEqual([]);
    const calls = h.gemini.mock.calls.length;
    expect(await status(await post())).toBe("ready");
    expect(h.gemini.mock.calls.length).toBe(calls);
    expect(h.db.analysis_localizations).toHaveLength(1);
  });

  it("has the same access rule as viewing the report (owned and family reports)", async () => {
    seed("owner-1");
    h.db.reports[0].member_id = "family-member";
    expect((await post()).status).toBe(403);
    h.user = { id: "someone-else" };
    expect((await post()).status).toBe(403);
    expect(h.gemini).not.toHaveBeenCalled();
    h.user = { id: "owner-1" };
    expect((await post()).status).toBe(200);
  });

  it("rejects bad input and unfinished reports", async () => {
    expect((await post("en")).status).toBe(400);
    expect((await post("fr")).status).toBe(400);
    expect((await post("hi", "nope")).status).toBe(404);
    h.db.reports[0].status = "analyzing";
    expect((await post()).status).toBe(409);
  });

  it("only one generation is in flight; a stale one is taken over", async () => {
    const job = { analysis_id: "an-1", language: "hi", started_at: new Date().toISOString(), failed_at: null };
    h.db.analysis_localization_jobs = [{ ...job }];
    const res = await post();
    expect(res.status).toBe(202);
    expect(h.gemini).not.toHaveBeenCalled();
    h.db.analysis_localization_jobs = [{ ...job, started_at: "2020-01-01T00:00:00.000Z" }];
    expect(await status(await post())).toBe("ready");
  });

  it("caps a report at 3 languages", async () => {
    h.db.analysis_localizations = ["ta", "te", "bn"].map((language) => ({ analysis_id: "an-1", language }));
    const res = await post("hi");
    expect(res.status).toBe(409);
    expect(await status(res)).toBe("limit");
    expect(h.gemini).not.toHaveBeenCalled();
    expect(await status(await post("ta"))).toBe("ready");
  });

  it("is rate limited, and holds back after a failure", async () => {
    h.allowed = false;
    expect((await post()).status).toBe(429);
    expect(h.gemini).not.toHaveBeenCalled();
    expect(h.db.analysis_localization_jobs).toEqual([]);
    h.allowed = true;
    h.gemini.mockReset().mockRejectedValue(new Error("boom"));
    expect(await status(await post())).toBe("failed");
    const calls = h.gemini.mock.calls.length;
    expect(await status(await post())).toBe("failed"); // held back, no new spend
    expect(h.gemini.mock.calls.length).toBe(calls);
    expect(h.db.analysis_localizations).toEqual([]);
  });

  it("degrades quietly when the migration is not applied", async () => {
    h.missing.add("analysis_localizations");
    const res = await post();
    expect(res.status).toBe(200);
    expect(await status(res)).toBe("unavailable");
    expect(h.gemini).not.toHaveBeenCalled();
  });
});

async function renderResults(): Promise<string> {
  const el = await ResultsPage({ params: Promise.resolve({ id: RID }), searchParams: Promise.resolve({}) });
  const messages = (await import("@/locales/en.json")).default;
  const stream = await renderToReadableStream(
    createElement(NextIntlClientProvider, { locale: "en", messages: messages as never } as never, el),
  );
  await stream.allReady;
  return new Response(stream).text();
}

describe("results page", () => {
  it("shows the native banner while nothing is written yet", async () => {
    h.lang = "hi";
    const html = await renderResults();
    expect(html).toContain('data-testid="localize-banner"');
    expect(html).toContain("हिंदी में लिखी जा रही है");
    expect(html).toContain("sits just below the lab reference range");
  });

  it("renders native prose once a row exists, for every sentence the server collected", async () => {
    h.lang = "hi";
    const strings = await loadReportStrings(createServiceClient(), h.db.reports[0] as never, FOUNDER_V3_ANALYSIS);
    h.db.analysis_localizations = [
      {
        analysis_id: "an-1",
        language: "hi",
        output: { strings: Object.fromEntries(strings.map((s, i) => [s, `देसी-${i}-अंत`])) },
      },
    ];
    const html = await renderResults();
    expect(html).not.toContain('data-testid="localize-banner"');
    expect(html).not.toContain("sits just below the lab reference range");
    for (const english of ["Prepare for your appointment", "What to do next", "Your lab report (the original)"])
      expect(html).not.toContain(english);
    const at = (needle: string) => strings.findIndex((s) => s.includes(needle));
    for (const needle of ["sits just below the lab reference range", "Your lab report (the original)"])
      expect(html).toContain(`देसी-${at(needle)}-अंत`);
  });

  it("stays plain English, with no banner or error, when the table is missing", async () => {
    h.lang = "hi";
    h.missing.add("analysis_localizations");
    const html = await renderResults();
    expect(html).not.toContain('data-testid="localize-banner"');
    expect(html).toContain("sits just below the lab reference range");
  });

  it("English readers are unaffected even when a translation is cached", async () => {
    vi.useFakeTimers({ toFake: ["Date"] }); // the calendar link carries a timestamp
    const before = await renderResults();
    h.db.analysis_localizations = [
      { analysis_id: "an-1", language: "hi", output: { strings: { "Your lab report (the original)": "x" } } },
    ];
    h.missing.add("analysis_localizations");
    expect(await renderResults()).toBe(before);
    expect(before).not.toContain("localize-banner");
    expect(before).toContain("Prepare for your appointment");
    expect(h.writes).toEqual([]);
  });
});

describe("waiting in the browser", () => {
  const reply = (code: number, s: string) => new Response(JSON.stringify({ status: s }), { status: code });

  it("polls every 4s while pending, then finishes", async () => {
    vi.useFakeTimers();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reply(202, "pending"))
      .mockResolvedValueOnce(reply(429, "rate_limited"))
      .mockResolvedValue(reply(200, "ready"));
    const done = waitForLocalization(RID, "hi", { fetcher });
    await vi.advanceTimersByTimeAsync(LOCALIZE_POLL_MS - 1);
    expect(fetcher).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(LOCALIZE_POLL_MS + 1);
    expect(await done).toBe("ready");
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it("gives up at 4 minutes (the server's stale window) even if the request never returns", async () => {
    vi.useFakeTimers();
    const done = waitForLocalization(RID, "hi", { fetcher: vi.fn(() => new Promise<Response>(() => {})) });
    await vi.advanceTimersByTimeAsync(LOCALIZE_DEADLINE_MS);
    expect(await done).toBe("failed");
    // 31 Dec 2026 — big reports take ~2 minutes; 90 s reported a failure just
    // before the language version finished.
    expect(LOCALIZE_DEADLINE_MS).toBe(240_000);
    expect(LOCALIZE_POLL_MS).toBeGreaterThanOrEqual(4000);
  });

  it("stops on a final answer", async () => {
    expect(await waitForLocalization(RID, "hi", { fetcher: vi.fn(async () => reply(409, "limit")) })).toBe("failed");
  });
});

describe("migration 0036 and locale strings", () => {
  const sql = readFileSync(join(root, "supabase/migrations/0036_analysis_localizations.sql"), "utf8");
  it("is owner-readable through the parent analysis and service-role write only", () => {
    expect(sql).toMatch(/references public\.analyses \(id\) on delete cascade/);
    expect(sql).toMatch(/unique \(analysis_id, language\)/);
    expect(sql.match(/enable row level security/g)).toHaveLength(2);
    expect(sql.match(/create policy/g)).toHaveLength(1);
    expect(sql).toMatch(/for select using[\s\S]*owns_report\(a\.report_id\)/);
  });

  it("all 10 locales have the same `localize` keys, without avoid words", () => {
    const load = (l: string) =>
      (JSON.parse(readFileSync(join(root, `locales/${l}.json`), "utf8")) as { localize: Record<string, string> }).localize;
    const keys = Object.keys(load("en")).sort();
    for (const l of LOCALIZE_LANGS) {
      const m = load(l);
      expect(Object.keys(m).sort(), l).toEqual(keys);
      for (const v of Object.values(m)) {
        expect(v.trim(), l).not.toBe("");
        for (const w of AVOID_WORDS[l]) expect(v.includes(w), `${l}: ${w} in ${v}`).toBe(false);
      }
    }
  });
});
