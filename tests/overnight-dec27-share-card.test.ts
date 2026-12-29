/**
 * Dec 2026 — the shareable summary card (GET /api/share/card/[token]) and the
 * card token (POST /api/share purpose "card"). No database: Supabase is mocked.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { NextRequest } from "next/server";

const TOKEN = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const state = vi.hoisted(() => ({
  user: null as null | { id: string },
  tables: {} as Record<string, unknown>,
  selects: [] as string[],
  inserts: [] as unknown[],
  drawn: [] as string[],
  svg: "",
}));

vi.mock("@/lib/supabase/server", () => {
  const query = (table: string) => {
    const result = () => ({ data: state.tables[table] ?? null, error: null });
    const q: Record<string, unknown> = {
      select: (cols: string) => {
        state.selects.push(`${table}: ${cols}`);
        return q;
      },
      insert: (row: unknown) => {
        state.inserts.push(row);
        state.tables[table] = { token: TOKEN };
        return q;
      },
      eq: () => q,
      gt: () => q,
      order: () => q,
      limit: () => q,
      maybeSingle: async () => result(),
      single: async () => result(),
      then: (resolve: (v: unknown) => unknown) => resolve(result()),
    };
    return q;
  };
  return {
    createServiceClient: () => ({ from: query }),
    createClient: async () => ({ auth: { getUser: async () => ({ data: { user: state.user } }) } }),
  };
});
vi.mock("next/og", () => ({
  ImageResponse: class extends Response {
    constructor(_el: unknown, init: { headers?: Record<string, string> }) {
      super("png", { headers: { "content-type": "image/png", ...init.headers } });
    }
  },
}));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    getTranslations: async ({ locale, namespace }: { locale: string; namespace: string }) =>
      createTranslator({
        locale,
        namespace,
        messages: JSON.parse(readFileSync(`locales/${locale}.json`, "utf8")),
      } as never),
  };
});
vi.mock("@/lib/share/card-fonts", async (original) => {
  const real = await original<typeof import("@/lib/share/card-fonts")>();
  const read = (n: string) => new Uint8Array(readFileSync(`public/fonts/card/${n}.ttf`));
  const pair = (f: string) => ({ regular: read(`${f}-400`), bold: read(`${f}-700`) });
  return {
    ...real,
    loadCardFonts: async (locale: string) => ({
      latin: pair("latin"),
      script: real.CARD_SCRIPT_FAMILY[locale] ? pair(real.CARD_SCRIPT_FAMILY[locale]) : null,
    }),
  };
});
vi.mock("@/lib/share/card-svg", async (original) => {
  const real = await original<typeof import("@/lib/share/card-svg")>();
  return {
    ...real,
    renderCardSvg: async (...args: Parameters<typeof real.renderCardSvg>) => {
      const out = await real.renderCardSvg(...args);
      state.drawn = out.texts;
      state.svg = out.svg;
      return out;
    },
  };
});

import { GET } from "@/app/api/share/card/[token]/route";
import { POST } from "@/app/api/share/route";
import { CARD_SCRIPT_FAMILY } from "@/lib/share/card-fonts";

const future = () => new Date(Date.now() + 3600_000 * 24).toISOString();
const get = (token: string, lang?: string) =>
  GET(new NextRequest(`http://localhost/api/share/card/${token}${lang ? `?lang=${lang}` : ""}`), {
    params: Promise.resolve({ token }),
  });
const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/share", { method: "POST", body: JSON.stringify(body) }));

const row = (name: string, value: number, flag: string, category: string) => ({
  parameter_id: name,
  raw_name: name,
  value,
  canonical_value: value,
  unit: "zz/dL",
  ref_low: 10,
  ref_high: 20,
  ref_source: "lab",
  ref_text: null,
  flag,
  quality_flags: null,
  parameters: { display_name: name, canonical_unit: "zz/dL", category },
});

beforeEach(() => {
  state.user = null;
  state.selects = [];
  state.inserts = [];
  state.drawn = [];
  state.svg = "";
  state.tables = {
    shared_links: { report_id: "r1", expires_at: future() },
    reports: { id: "r1", status: "complete", owner_id: null, patient_name: "Asha Verma" },
    report_parameters: [
      row("Hemoglobin", 7.77, "low", "cbc"),
      row("TSH", 13.31, "normal", "thyroid"),
      row("Fasting Glucose", 191.9, "high", "diabetes"),
    ],
  };
});

describe("summary card route", () => {
  it("renders a PNG with score, systems and next step — never name, test names, values or dates", async () => {
    const res = await get(TOKEN);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toContain("no-store");
    const all = state.drawn.join(" | ");
    expect(all).toContain("ReadMyReport");
    expect(all).toContain("33");
    expect(all).toContain("Blood sugar");
    expect(all).toContain("Needs attention");
    expect(all).toContain("Good");
    expect(all).toContain("Discuss at your next visit");
    expect(all).toContain("Understand your own report free — readmyreport.com");
    for (const secret of ["Asha", "Verma", "Hemoglobin", "TSH", "Glucose", "7.77", "13.31", "191.9", "zz/dL", "202"]) {
      expect(all, secret).not.toContain(secret);
    }
    expect(state.selects.join("\n")).not.toContain("patient_name");
  });

  it("404s a malformed token before touching the database", async () => {
    expect((await get("nope")).status).toBe(404);
    expect(state.selects).toEqual([]);
  });

  it("404s an unknown token, an expired token and an unfinished report", async () => {
    state.tables.shared_links = null;
    expect((await get(TOKEN)).status).toBe(404);
    state.tables.shared_links = { report_id: "r1", expires_at: new Date(Date.now() - 1000).toISOString() };
    expect((await get(TOKEN)).status).toBe(404);
    state.tables.shared_links = { report_id: "r1", expires_at: future() };
    state.tables.reports = { id: "r1", status: "extracting" };
    expect((await get(TOKEN)).status).toBe(404);
  });

  it("draws the card in every language, in that language's script", async () => {
    for (const lang of ["hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"]) {
      const res = await get(TOKEN, lang);
      expect(res.status, lang).toBe(200);
      const m = JSON.parse(readFileSync(`locales/${lang}.json`, "utf8"));
      expect(state.drawn, lang).toContain(m.shareCard.cardTitle);
      expect(state.drawn, lang).toContain(m.glance.urgencyNextVisit);
      expect(state.svg, lang).not.toContain("<text");
    }
  }, 30_000);

  it("every card font ships as a static asset (no file reads at request time)", () => {
    for (const f of ["latin", ...Object.values(CARD_SCRIPT_FAMILY)]) {
      for (const w of [400, 700]) expect(existsSync(`public/fonts/card/${f}-${w}.ttf`), `${f}-${w}`).toBe(true);
    }
    expect(readFileSync("lib/share/card-fonts.ts", "utf8")).not.toContain("node:fs");
  });
});

describe("card share token — owner check", () => {
  beforeEach(() => {
    state.tables.shared_links = null;
  });

  it("anonymous viewer of an unowned report gets a card token and no report link", async () => {
    const res = await post({ reportId: "r1", purpose: "card" });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.token).toBe(TOKEN);
    expect(body.url).toBeUndefined();
    expect(body.whatsappUrl).toBeUndefined();
  });

  it("an owned report: anonymous and other users are refused; the owner gets a card token but no results link", async () => {
    state.tables.reports = { id: "r1", status: "complete", owner_id: "u1" };
    expect((await post({ reportId: "r1", purpose: "card" })).status).toBe(403);
    state.user = { id: "u2" };
    expect((await post({ reportId: "r1", purpose: "card" })).status).toBe(403);
    expect(state.inserts).toEqual([]);
    state.user = { id: "u1" };
    const res = await post({ reportId: "r1", purpose: "card" });
    const body = await res.json();
    expect(body.token).toBe(TOKEN);
    expect(body.url).toBeUndefined();
    expect(body.whatsappUrl).toBeUndefined();
  });

  it("a new card-only token lives minutes, not 72 hours", async () => {
    const before = Date.now();
    await post({ reportId: "r1", purpose: "card" });
    const row = state.inserts[0] as { expires_at: string };
    const ms = Date.parse(row.expires_at) - before;
    expect(ms).toBeGreaterThan(10 * 60_000);
    expect(ms).toBeLessThanOrEqual(16 * 60_000);
  });

  it("reuses an unexpired link instead of adding a row per tap", async () => {
    state.tables.shared_links = { token: TOKEN, expires_at: future() };
    expect((await post({ reportId: "r1", purpose: "card" })).status).toBe(200);
    expect(state.inserts).toEqual([]);
  });

  it("the doctor link (no purpose) still needs a signed-in owner", async () => {
    expect((await post({ reportId: "r1" })).status).toBe(401);
    state.user = { id: "u1" };
    expect((await post({ reportId: "r1" })).status).toBe(403);
  });
});
