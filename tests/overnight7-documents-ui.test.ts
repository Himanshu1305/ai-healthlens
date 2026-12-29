/** tests/overnight7-documents-ui.test.ts — the explanation view and its wiring. */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DocumentExplanation, type DocumentLabels } from "@/components/DocumentExplanation";
import { loadDocument } from "@/lib/documents/store";
import { makeSupabase } from "./fixtures/camera-harness";

const read = (p: string) => readFileSync(p, "utf8");
const locales = ["en", "hi", "bn", "ta", "te", "kn", "ml", "es", "pt", "ar"];
const ns = (l: string) => JSON.parse(read(`locales/${l}.json`)).documents as Record<string, string>;

const labels = { ...ns("en"), type: "Prescription", englishNote: null } as unknown as DocumentLabels;
const explanation = {
  summary: ["The document lists medicines."],
  keyFindings: [{ quote: "<img src=x onerror=alert(1)>", meaning: "Plain." }],
  terms: [{ term: "Rx", explanation: "Short for prescription." }],
  medicines: [{ name: "Metformin", usedFor: null }],
  followUp: ["Review after one month"],
  questions: ["What is this for?"],
};
const render = (docType: "prescription" | "radiology_report") =>
  renderToStaticMarkup(createElement(DocumentExplanation, { docType, explanation, labels }));

describe("DocumentExplanation view", () => {
  it("shows every section, with the safety line beside the medicines", () => {
    const html = render("prescription");
    for (const id of ["summary", "findings", "medicines", "terms", "follow-up", "questions"]) {
      expect(html).toContain(`data-testid="document-${id}"`);
    }
    expect(html).toContain("Take exactly as your doctor prescribed");
    expect(html).toContain(ns("en").medicineNoUse);
  });

  it("renders untrusted text as text, and never a medicines table for scans", () => {
    expect(render("prescription")).not.toContain("<img");
    expect(render("radiology_report")).not.toContain("document-medicines");
  });
});

describe("wiring", () => {
  it("the results page shows the view only after the access decision", () => {
    const page = read("app/(app)/results/[id]/page.tsx");
    expect(page.indexOf("decideResultsView")).toBeLessThan(page.indexOf("loadDocument(service, id)"));
    expect(page).toContain("<DocumentExplanation");
  });

  it("a lab report (or a database without the table) has no document", async () => {
    expect(await loadDocument(makeSupabase({ report_documents: [] }), "r-1")).toBeNull();
    const broken = { from: () => { throw new Error("no table"); } } as never;
    expect(await loadDocument(broken, "r-1")).toBeNull();
  });

  it("all ten languages have every label, translated", () => {
    const en = ns("en");
    for (const l of locales.slice(1)) {
      expect(Object.keys(ns(l))).toEqual(Object.keys(en));
      for (const k of Object.keys(en)) expect(ns(l)[k], `${l}.${k}`).not.toBe(en[k]);
    }
  });

  it("new upload copy appears only when documents can be explained", () => {
    const upload = read("app/(app)/upload/page.tsx");
    expect(upload).toContain("documentsAvailable(");
    expect(upload).toMatch(/documents && \(/);
    expect(ns("en").uploadAccepts).toBe(
      "Lab reports, discharge summaries, prescriptions and scan reports",
    );
  });
});
