/**
 * tests/content-night-morphology.test.ts — CONTENT_NIGHT Task 9B (Option B).
 *
 * Qualitative peripheral-smear / morphology comments are carried to the DOCTOR PDF
 * only, verbatim. They must NEVER get a flag, a ValueLine, a summary count, or a
 * doctor question — there is nothing numeric to compare against.
 */
import { describe, it, expect } from "vitest";
import { collectLabComments } from "@/lib/pipeline/lab-comments";
import {
  buildDoctorSummaryData,
  buildDoctorSummaryHtml,
  statusWord,
} from "@/lib/pdf/doctor-summary";
import { renderDoctorSummaryPdf } from "@/lib/pdf/doctor-summary-pdf";
import type { ParameterMatch } from "@/lib/types";

/** Minimal ParameterMatch for the collector (only the fields it reads). */
function match(p: Partial<ParameterMatch>): ParameterMatch {
  return {
    rawName: "",
    rawValue: "",
    unit: undefined,
    canonicalValue: null,
    refLow: null,
    refHigh: null,
    qualityFlags: [],
    ...p,
  } as ParameterMatch;
}

const MORPH = [
  match({ rawName: "RBCs", rawValue: "Normocytic Normochromic", qualityFlags: ["qualitative"] }),
  match({ rawName: "Platelets", rawValue: "Adequate in number & Normal in morphology", qualityFlags: ["qualitative"] }),
];

describe("Task 9B — collectLabComments (positive)", () => {
  it("captures qualitative morphology rows verbatim", () => {
    const out = collectLabComments(MORPH);
    expect(out).toEqual([
      { name: "RBCs", text: "Normocytic Normochromic" },
      { name: "Platelets", text: "Adequate in number & Normal in morphology" },
    ]);
  });

  it("de-duplicates identical comments and preserves order", () => {
    const out = collectLabComments([...MORPH, MORPH[0]]);
    expect(out.length).toBe(2);
  });
});

describe("Task 9B — collectLabComments (negative)", () => {
  it("ignores a numeric row (has value/unit/range) even if flagged qualitative", () => {
    const numeric = match({
      rawName: "Hemoglobin",
      rawValue: "14",
      unit: "g/dL",
      canonicalValue: 14,
      refLow: 13,
      refHigh: 17,
      qualityFlags: ["qualitative"], // stray flag must not pull a numeric into comments
    });
    expect(collectLabComments([numeric])).toEqual([]);
  });

  it("ignores a row that is not flagged qualitative, and empty text", () => {
    expect(collectLabComments([match({ rawName: "WBC", rawValue: "Couldn't read", qualityFlags: [] })])).toEqual([]);
    expect(collectLabComments([match({ rawName: "X", rawValue: "   ", qualityFlags: ["qualitative"] })])).toEqual([]);
  });
});

describe("Task 9B — doctor PDF carries lab comments, patient surfaces do not", () => {
  const data = buildDoctorSummaryData({
    params: [
      { canonical: "Hemoglobin", value: 14, unit: "g/dL", refLow: 13, refHigh: 17, hasRange: true, flag: "normal" },
    ],
    priorParams: [],
    questionGroups: [],
    reportDate: "2026-09-01",
    uploadDate: "2026-09-02",
    labName: "MedPlus",
    personName: null,
    generatedOn: "2026-09-07",
    labComments: collectLabComments(MORPH),
  });

  it("positive: the morphology comments appear verbatim on the PDF, in their own section", () => {
    expect(data.labComments).toEqual([
      { name: "RBCs", text: "Normocytic Normochromic" },
      { name: "Platelets", text: "Adequate in number & Normal in morphology" },
    ]);
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain('data-testid="pdf-lab-comments"');
    expect(html).toContain("Normocytic Normochromic");
    expect(html).toContain("Adequate in number &amp; Normal in morphology"); // escaped verbatim
  });

  it("negative (critical): a comment is never a param, a summary count, a flag or a question", () => {
    // Not a parameter row (no ValueLine / no All-results row).
    expect(data.params.some((p) => p.name === "RBCs" || p.name === "Platelets")).toBe(false);
    // Not counted / named in the report summary (only real params feed it).
    const summaryBlob = [
      ...data.summary.partA,
      data.summary.partC,
      ...data.summary.orderedFlagged,
      ...data.summary.partB.flatMap((b) => b.params),
    ].join(" ");
    expect(summaryBlob).not.toContain("Normocytic");
    expect(summaryBlob).not.toContain("RBCs");
    expect(data.summary.orderedFlagged).not.toContain("Platelets");
    // Not a doctor question.
    const qs = data.questionGroups.flatMap((g) => g.questions).join(" ");
    expect(qs).not.toContain("Normocytic");
    expect(qs).not.toContain("morphology");
    // No status word is ever assigned to a comment (it carries no flag).
    const statusWords = ["High", "Low", "Within range", "Borderline"].filter((w) =>
      new RegExp(`Normocytic[^<]*${w}`).test(buildDoctorSummaryHtml(data)),
    );
    expect(statusWords).toEqual([]);
    // sanity: statusWord is only ever called on real flags, never on a comment
    expect(statusWord("normal")).toBe("Within range");
  });
});

describe("Task 9B — edge cases", () => {
  it("a report with ONLY morphology (no numeric params) renders a valid PDF", async () => {
    const data = buildDoctorSummaryData({
      params: [],
      priorParams: [],
      questionGroups: [],
      reportDate: null,
      uploadDate: "2026-09-02",
      labName: null,
      personName: null,
      generatedOn: "2026-09-07",
      labComments: collectLabComments(MORPH),
    });
    expect(data.params).toEqual([]);
    expect(data.labComments.length).toBe(2);
    const html = buildDoctorSummaryHtml(data);
    expect(html).toContain("Normocytic Normochromic");
    const bytes = await renderDoctorSummaryPdf(data);
    // valid %PDF magic
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0x25, 0x50, 0x44, 0x46]);
    expect(bytes.length).toBeGreaterThan(1000);
  });

  it("a very long comment is kept verbatim and paginates (many comments render a valid PDF)", async () => {
    const long = "Anisopoikilocytosis with microcytic hypochromic red cells, occasional target cells and tear-drop forms noted on the peripheral smear, suggestive of a mixed picture that the reporting pathologist has flagged for clinical correlation";
    const many = Array.from({ length: 30 }, (_, i) =>
      match({ rawName: `Smear note ${i + 1}`, rawValue: long, qualityFlags: ["qualitative"] }),
    );
    const data = buildDoctorSummaryData({
      params: [],
      priorParams: [],
      questionGroups: [],
      reportDate: null,
      uploadDate: "2026-09-02",
      labName: null,
      personName: null,
      generatedOn: "2026-09-07",
      labComments: collectLabComments(many),
    });
    expect(data.labComments.length).toBe(30);
    expect(buildDoctorSummaryHtml(data)).toContain(long);
    const bytes = await renderDoctorSummaryPdf(data);
    expect([bytes[0], bytes[1], bytes[2], bytes[3]]).toEqual([0x25, 0x50, 0x44, 0x46]);
  });
});
