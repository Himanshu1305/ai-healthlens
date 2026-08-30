/**
 * tests/sessionB-doctor-pdf.test.ts — Session B, Phase 4.
 *
 * The doctor-visit PDF: a genuinely useful paper artefact. The HTML generator is
 * pure and tested here; the Browser Rendering wrapper is tested with a mocked
 * fetch (verifies the %PDF- magic + failure paths); metering idempotency is
 * tested against the live DB.
 */
import { describe, it, expect, afterAll } from "vitest";
import {
  buildDoctorSummaryHtml,
  buildDoctorSummaryData,
  doctorSummaryFilename,
  statusWord,
  type DoctorSummaryData,
  type DoctorSummaryParamInput,
} from "@/lib/pdf/doctor-summary";
import {
  renderPdfFromHtml,
  looksLikePdf,
} from "@/lib/pdf/browser-rendering";
import { recordDoctorPdfUsage, periodMonth } from "@/lib/pdf/metering";
import {
  hasFixtureDb,
  serviceClient,
  seedUser,
  cleanupUsers,
  type SeededUser,
} from "@/tests/fixtures/plans";

const PARAMS: DoctorSummaryParamInput[] = [
  { canonical: "LDL Cholesterol", value: 148, unit: "mg/dL", refLow: 0, refHigh: 130, hasRange: true, flag: "high", explanation: "This is above your lab's range." },
  { canonical: "Potassium", value: 6.9, unit: "mmol/L", refLow: 3.5, refHigh: 5.1, hasRange: true, flag: "critical_high" },
  { canonical: "Hemoglobin", value: 14, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "normal" },
  { canonical: "Creatinine", value: 1.0, unit: "mg/dL", refLow: null, refHigh: null, hasRange: false, flag: "unparsed" },
];

function makeData(over: Partial<Parameters<typeof buildDoctorSummaryData>[0]> = {}): DoctorSummaryData {
  return buildDoctorSummaryData({
    params: PARAMS,
    priorParams: [{ canonical: "LDL Cholesterol", value: 130, unit: "mg/dL" }],
    questionGroups: [
      { group: "about_this_result", questions: ["My LDL Cholesterol is 148 mg/dL — what does that mean for me?"] },
      { group: "about_retesting", questions: ["Which of my results should be repeated, and when?"] },
    ],
    reportDate: "2024-06-01",
    uploadDate: "2026-08-27",
    labName: "MedPlus",
    personName: null,
    generatedOn: "2026-08-27",
    ...over,
  });
}

describe("doctor PDF — HTML generator (positive)", () => {
  it("contains every flagged parameter", () => {
    const html = buildDoctorSummaryHtml(makeData());
    expect(html).toContain("LDL Cholesterol");
    expect(html).toContain("Potassium");
    // Flagged section present.
    expect(html).toContain("Values worth discussing");
  });

  it("contains the questions and the full results table", () => {
    const html = buildDoctorSummaryHtml(makeData());
    expect(html).toContain("Questions to ask your doctor");
    expect(html).toContain("what does that mean for me");
    expect(html).toContain("All results");
  });

  it("contains the medical disclaimer and the ranges-from-your-lab line", () => {
    const html = buildDoctorSummaryHtml(makeData());
    expect(html).toContain("not a substitute for professional medical advice");
    expect(html).toContain("reference ranges shown come from your own lab report");
  });

  it("the filename is sensible and contains the report date", () => {
    expect(doctorSummaryFilename(makeData())).toBe("for-your-doctor-2024-06-01.pdf");
  });

  it("a pro user gets a %PDF- response (mocked Browser Rendering)", async () => {
    const fakeFetch = (async () =>
      ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new TextEncoder().encode("%PDF-1.4\n...").buffer,
      }) as unknown as Response) as typeof fetch;
    const r = await renderPdfFromHtml("<html></html>", { accountId: "acc", token: "tok" }, { fetchImpl: fakeFetch });
    expect(r.ok).toBe(true);
    if (r.ok) expect(looksLikePdf(r.bytes)).toBe(true);
  });
});

describe("doctor PDF — HTML generator (negative / safety)", () => {
  it("contains no diagnosis language, medication name or dosage", () => {
    // Scan the CONTENT sections only — the standard footer disclaimer legitimately
    // says "…not a substitute for professional medical advice, diagnosis, or
    // treatment" (S-6 requires that exact disavowal).
    const full = buildDoctorSummaryHtml(makeData());
    const content = full.slice(0, full.indexOf("<footer>")).toLowerCase();
    for (const banned of ["diagnos", "metformin", "statin", "levothyroxine", "prescrib"]) {
      expect(content, `banned term present: ${banned}`).not.toContain(banned);
    }
    // No "<number> mg" dosage (a lab concentration like "mg/dL" is not a dose).
    expect(/\b\d+\s?mg\b(?![/])/.test(content)).toBe(false);
  });

  it("every status cell contains a WORD (never colour alone)", () => {
    for (const flag of ["critical_high", "critical_low", "high", "low", "borderline_high", "borderline_low", "normal", "unparsed"]) {
      expect(statusWord(flag).length).toBeGreaterThan(0);
    }
    const html = buildDoctorSummaryHtml(makeData());
    // Each param's status word appears in the document.
    for (const p of PARAMS) expect(html).toContain(statusWord(p.flag));
  });

  it("a failed Browser Rendering call returns a clear error, not HTML as a PDF", async () => {
    const htmlFetch = (async () =>
      ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new TextEncoder().encode("<html>error</html>").buffer,
      }) as unknown as Response) as typeof fetch;
    const r = await renderPdfFromHtml("<html></html>", { accountId: "a", token: "t" }, { fetchImpl: htmlFetch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("pdf_render_not_a_pdf");
  });

  it("an unconfigured PDF service returns an error, never a fake PDF", async () => {
    const r = await renderPdfFromHtml("<html></html>", { accountId: undefined, token: undefined });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("pdf_service_unconfigured");
  });

  it("an HTTP error from the service is surfaced, not swallowed", async () => {
    const errFetch = (async () =>
      ({ ok: false, status: 500, arrayBuffer: async () => new ArrayBuffer(0) }) as unknown as Response) as typeof fetch;
    const r = await renderPdfFromHtml("<html></html>", { accountId: "a", token: "t" }, { fetchImpl: errFetch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toBe("pdf_render_http_500");
  });
});

describe("doctor PDF — HTML generator (edge)", () => {
  it("zero flagged values produces an 'all within range' section, not an empty page", () => {
    const data = makeData({
      params: [{ canonical: "Hemoglobin", value: 14, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "normal" }],
    });
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("within your lab's reference ranges");
  });

  it("40 parameters paginate without losing rows (row count === parameter count)", () => {
    const many: DoctorSummaryParamInput[] = Array.from({ length: 40 }, (_, i) => ({
      canonical: `Param ${i + 1}`,
      value: i + 1,
      unit: "u",
      refLow: 0,
      refHigh: 100,
      hasRange: true,
      flag: "normal",
    }));
    const html = buildDoctorSummaryHtml(makeData({ params: many }));
    const rowCount = (html.match(/data-param="1"/g) ?? []).length;
    expect(rowCount).toBe(40);
  });

  it("no previous report omits Section 2 entirely", () => {
    const html = buildDoctorSummaryHtml(makeData({ priorParams: [] }));
    expect(html).not.toContain("What has changed since your previous report");
  });

  it("a null report_date labels the date as the upload date", () => {
    const html = buildDoctorSummaryHtml(makeData({ reportDate: null }));
    expect(html).toContain("Uploaded:");
    expect(html).toContain("report printed no date");
  });
});

const seeded: SeededUser[] = [];
describe.runIf(hasFixtureDb())("doctor PDF — metering idempotency (live DB)", () => {
  const admin = hasFixtureDb() ? serviceClient() : (null as never);
  afterAll(async () => {
    if (admin) await cleanupUsers(admin, seeded);
  });

  it("meters exactly once per report+month, even across repeated generations", async () => {
    const user = await seedUser(admin, { plan: "pro", reports: 1 });
    seeded.push(user);
    const reportId = user.reportIds[0];
    const month = periodMonth();

    await recordDoctorPdfUsage(admin, { userId: user.id, reportId, month });
    await recordDoctorPdfUsage(admin, { userId: user.id, reportId, month }); // retry / repeat

    const { count: usageCount } = await admin
      .from("usage_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("report_id", reportId)
      .eq("kind", "doctor_pdf")
      .eq("period_month", month);
    expect(usageCount).toBe(1);

    const { count: auditCount } = await admin
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("action", "doctor_pdf_generated");
    expect(auditCount).toBe(1);
  }, 60_000);
});
