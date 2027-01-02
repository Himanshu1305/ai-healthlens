/**
 * Friends & Family beta (29 Dec 2026): Pro free until 31 Jan 2027, feedback,
 * real AI cost + daily cap, daily founder email, native range text and the
 * cut-off heading.
 */
import { vi, describe, it, expect, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { isBetaActive, BETA_ENDS_AT } from "@/lib/beta";
import { effectiveEntitlementsFor, entitlementsFor, hasProAccess, canUploadReportNow } from "@/lib/entitlements";
import { evaluateUploadGate } from "@/lib/upload/gate";
import { parseFeedback } from "@/lib/feedback/validate";
import { estimateCost } from "@/lib/ai/index";
import { istDayStartIso, dailyBudgetUsd, sumCosts } from "@/lib/ai/budget";
import { dailyReportHtml, dailyReportSubject, failureReason, summarise } from "@/lib/feedback/daily-report";
import { feedbackEmailHtml, founderEmail } from "@/lib/feedback/notify";
import { nativeRangeText, splitLtrRuns, stripRangeCitation } from "@/lib/i18n/range-text";
import { RANGE_TEXT } from "@/content/i18n/range-text";
import { langPagesAll } from "@/content/i18n/data";
import { HINDI_PARAMETERS } from "@/content/hi/parameters";
import { getParameterPage, getParameterPageByCanonical } from "@/content/parameters/data";
// Jan 2027 — server-side consent gate: these tests are about other behaviour,
// so consent is granted here (the gate itself is tested in consent-upload-gate).
vi.mock("@/lib/consent/upload-gate", () => ({
  uploadConsentOk: async () => true,
  parseGuestConsent: () => true,
}));


const IN_BETA = new Date("2027-01-15T12:00:00+05:30");
const AFTER_BETA = new Date("2027-02-01T00:00:01+05:30");

describe("beta window", () => {
  afterEach(() => {
    delete process.env.RMR_BETA;
  });
  it("is on until the end of 31 Jan 2027 IST, then off", () => {
    expect(BETA_ENDS_AT).toBe("2027-01-31T23:59:59+05:30");
    expect(isBetaActive(IN_BETA)).toBe(true);
    expect(isBetaActive(new Date("2027-01-31T23:59:00+05:30"))).toBe(true);
    expect(isBetaActive(AFTER_BETA)).toBe(false);
  });
  it("RMR_BETA=off ends it early", () => {
    process.env.RMR_BETA = "off";
    expect(isBetaActive(IN_BETA)).toBe(false);
  });
});

describe("beta entitlements", () => {
  it("a free account gets every Pro feature during the beta", () => {
    const e = effectiveEntitlementsFor("free", IN_BETA);
    expect(e.assistant && e.doctorVisitPdf && e.trendInsights && e.comparisonQuestions).toBe(true);
    expect(e.maxReports).toBeNull();
    expect(hasProAccess("free", IN_BETA)).toBe(true);
    expect(canUploadReportNow("free", 50, IN_BETA)).toBe(true);
  });
  it("after the beta the real plan applies again", () => {
    expect(effectiveEntitlementsFor("free", AFTER_BETA)).toEqual(entitlementsFor("free"));
    expect(hasProAccess("free", AFTER_BETA)).toBe(false);
    expect(hasProAccess("pro", AFTER_BETA)).toBe(true);
    expect(canUploadReportNow("free", 2, AFTER_BETA)).toBe(false);
  });
  it("pricing keeps showing the real free-plan limit", () => {
    expect(entitlementsFor("free").maxReports).toBe(1);
    expect(entitlementsFor("free").assistant).toBe(false);
  });
  it("signed-in uploads are lifted; guests keep the free try-it limit", () => {
    expect(evaluateUploadGate("free", 5, { signedIn: true, now: IN_BETA }).allowed).toBe(true);
    expect(evaluateUploadGate("free", 2, { signedIn: true, now: AFTER_BETA }).allowed).toBe(false);
    const guest = evaluateUploadGate("free", 2);
    expect(guest.allowed).toBe(false);
    expect(guest.body?.error).toBe("report_limit_reached");
  });
  it("the gates use the beta-aware entitlements", () => {
    expect(readFileSync("lib/plans/current.ts", "utf8")).toContain("effectiveEntitlementsFor(");
    expect(readFileSync("app/api/reports/route.ts", "utf8")).toContain("{ signedIn: true }");
    expect(readFileSync("app/api/reports/manual/route.ts", "utf8")).toContain("{ signedIn: true }");
    expect(readFileSync("components/MeeraAccess.tsx", "utf8")).toContain("hasProAccess(plan)");
  });
});

describe("feedback validation", () => {
  const id = "2abe540d-1111-4222-8333-444455556666";
  it("accepts a report thumbs-down with a comment", () => {
    const r = parseFeedback({ kind: "report", reportId: id, rating: "down", message: "  Hb read wrong \u0007 ", locale: "hi", page: "/results/x" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.message).toBe("Hb read wrong");
      expect(r.value.rating).toBe("down");
      expect(r.value.locale).toBe("hi");
    }
  });
  it("rejects empty feedback and a report kind without a valid id", () => {
    expect(parseFeedback({ kind: "general" }).ok).toBe(false);
    expect(parseFeedback({ kind: "report", rating: "up", reportId: "nope" }).ok).toBe(false);
    expect(parseFeedback("x").ok).toBe(false);
  });
  it("drops unsafe extras and caps length", () => {
    const r = parseFeedback({ message: "x".repeat(5000), page: "//evil.com", email: "not-an-email", locale: "<script>" });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.message!.length).toBe(2000);
      expect(r.value.page).toBeNull();
      expect(r.value.email).toBeNull();
      expect(r.value.locale).toBeNull();
      expect(r.value.kind).toBe("general");
    }
  });
  it("the founder email escapes what users type", () => {
    const html = feedbackEmailHtml({ kind: "general", rating: null, message: "<img src=x>", reportId: null, page: null, locale: null, email: null }, false);
    expect(html).not.toContain("<img");
    expect(founderEmail({})).toBe("hello@readmyreport.com");
    expect(founderEmail({ FOUNDER_EMAIL: "me@example.com" })).toBe("me@example.com");
  });
});

describe("AI cost + daily cap", () => {
  it("prices Gemini Flash per million tokens in US$ (about 3 cents a report)", () => {
    expect(estimateCost("gemini-flash", 6269, 2768)).toBeCloseTo(0.0302, 3);
    expect(estimateCost("gemini-flash", 1_000_000, 0)).toBe(1.5);
    expect(estimateCost("gemini-flash", 0, 1_000_000)).toBe(7.5);
  });
  it("the cap defaults to US$5 and reads DAILY_AI_BUDGET_USD", () => {
    expect(dailyBudgetUsd({})).toBe(5);
    expect(dailyBudgetUsd({ DAILY_AI_BUDGET_USD: "12.5" })).toBe(12.5);
    expect(dailyBudgetUsd({ DAILY_AI_BUDGET_USD: "abc" })).toBe(5);
  });
  it("the India day starts at 18:30 UTC the evening before", () => {
    expect(istDayStartIso(new Date("2026-12-29T10:00:00Z"))).toBe("2026-12-28T18:30:00.000Z");
    expect(istDayStartIso(new Date("2026-12-29T19:00:00Z"))).toBe("2026-12-29T18:30:00.000Z");
  });
  it("sums numeric and string costs", () => {
    expect(sumCosts([{ cost_usd: 0.02 }, { cost_usd: "0.03" }, { cost_usd: null }])).toBeCloseTo(0.05, 6);
  });
  it("uploads answer 503 when the cap is reached, and the forms show a busy message", () => {
    expect(readFileSync("app/api/reports/route.ts", "utf8")).toMatch(/checkDailyBudget[\s\S]*status: 503/);
    expect(readFileSync("components/UploadForm.tsx", "utf8")).toContain('t("errorBusy")');
    expect(readFileSync("components/ManualEntryForm.tsx", "utf8")).toContain('"errBusy"');
  });
});

describe("daily founder email", () => {
  const now = new Date().toISOString();
  const data = {
    reports: [
      { id: "a".repeat(8) + "-0000-0000-0000-000000000000", status: "completed", failure_stage: null, input_kind: "pdf", cost_usd: 0.03, created_at: now, owner_id: "u" },
      { id: "b".repeat(8) + "-0000-0000-0000-000000000000", status: "failed", failure_stage: "ocr", input_kind: "image", cost_usd: 0.01, created_at: now, owner_id: null },
    ],
    feedback: [{ created_at: now, kind: "report", rating: "down", message: "<b>wrong</b>", report_id: null, page: "/results/x", email: null }],
    signups: 3,
    budgetUsd: 5,
  };
  it("lists every failed report with a plain reason", () => {
    const html = dailyReportHtml(data);
    expect(html).toContain(failureReason("ocr"));
    expect(html).toContain("(guest)");
    expect(html).toContain("&lt;b&gt;wrong&lt;/b&gt;");
    expect(summarise(data).failed).toHaveLength(1);
    expect(dailyReportSubject(data)).toMatch(/^⚠️ ReadMyReport daily: 2 reports, 1 failed, 1 feedback, \$0\.04$/);
  });
  it("the migration schedules it daily with the stored secret, never a hardcoded one", () => {
    const sql = readFileSync("supabase/migrations/0037_feedback_cost_digest.sql", "utf8");
    expect(sql).toContain("cron.schedule('rmr-daily-report', '30 2 * * *'");
    expect(sql).toContain("private.pipeline_config");
    expect(sql).toContain("enable row level security");
  });
});

describe("native range box", () => {
  const LANGS = ["bn", "te", "ta", "kn", "ml", "es", "pt", "ar"];
  const NUM = /\d+(?:[.,:]\d+)*/g;
  const nums = (s: string) => (s.match(NUM) ?? []).sort();
  const signs = (s: string) => [...s].filter((c) => "<>≤≥".includes(c)).sort().join("");

  it("every native page with a range has a native version", () => {
    for (const lang of LANGS) {
      for (const p of langPagesAll(lang)) {
        if (!p.rangeFact) continue;
        expect(nativeRangeText(lang, p.rangeFact), `${lang}/${p.slug}`).not.toBeNull();
      }
    }
    for (const p of HINDI_PARAMETERS) {
      if (!p.rangeFact) continue;
      expect(nativeRangeText("hi", p.rangeFact), `hi/${p.slug}`).not.toBeNull();
    }
  });
  it("no number or < > ≥ ≤ sign changed", () => {
    for (const [lang, m] of Object.entries(RANGE_TEXT)) {
      for (const [en, nat] of Object.entries(m)) {
        expect(nums(nat), `${lang}: ${en}`).toEqual(nums(en));
        expect(signs(nat), `${lang}: ${en}`).toBe(signs(en));
      }
    }
  });
  it("strips the trailing citation and keeps RTL number runs together", () => {
    expect(stripRangeCitation("0.8–1.8 ng/dL (adults) [ATA, 2014]")).toBe("0.8–1.8 ng/dL (adults)");
    const runs = splitLtrRuns("خطر منخفض: <1.0 mg/L؛ خطر متوسط: 1.0–3.0 mg/L");
    expect(runs.filter((r) => r.ltr).map((r) => r.text)).toEqual(["<1.0 mg/L", "1.0–3.0 mg/L"]);
  });
  it("Arabic range text avoids the banned health-claim words", () => {
    const blob = Object.values(RANGE_TEXT.ar).join(" ");
    for (const b of ["يشفي", "علاج", "دواء", "تشخيص", "سيشفيك"]) expect(blob.includes(b)).toBe(false);
  });
});

describe("cut-off heading", () => {
  it("Widal and the other cut-off tests say cut-off, not normal range", () => {
    for (const c of ["Widal S. Typhi O", "Widal S. Typhi H", "ASO Titre", "FIB-4 Index"]) {
      const p = getParameterPageByCanonical(c);
      expect(p?.rangeKind, c).toBe("cutoff");
      expect(p?.faqs.some((f) => f.q.startsWith("What cut-off is used for"))).toBe(true);
    }
    expect(getParameterPage("hemoglobin")?.rangeKind).toBeUndefined();
    expect(readFileSync("app/parameters/[slug]/page.tsx", "utf8")).toContain('t("qCutoff"');
  });
});
