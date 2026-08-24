import { describe, it, expect, vi } from "vitest";
import {
  parseCredentials,
  documentToOcrResult,
  runOcr,
  makeDocAiClient,
} from "@/lib/pipeline/ocr";
import { encrypt, decrypt } from "@/lib/crypto/fields";
import type { protos } from "@google-cloud/documentai";

type IDocument = protos.google.cloud.documentai.v1.IDocument;

const VALID_SA = JSON.stringify({
  type: "service_account",
  project_id: "test-project",
  client_email: "svc@test-project.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIfake\n-----END PRIVATE KEY-----\n",
});

/**
 * Tiny builder that grows a shared fullText and returns a `layout` whose text
 * anchor references the slice it just appended — mirrors Document AI's model.
 */
function makeDocBuilder() {
  let fullText = "";
  function layoutFor(text: string, confidence: number) {
    const startIndex = fullText.length;
    fullText += text + " ";
    return {
      textAnchor: {
        textSegments: [{ startIndex, endIndex: startIndex + text.length }],
      },
      confidence,
    };
  }
  return {
    layoutFor,
    get text() {
      return fullText;
    },
  };
}

describe("parseCredentials — positive", () => {
  it("returns an object with client_email", () => {
    const creds = parseCredentials(VALID_SA);
    expect(creds.client_email).toBe(
      "svc@test-project.iam.gserviceaccount.com",
    );
  });
});

describe("parseCredentials — negative", () => {
  it('parseCredentials("") throws a clear error', () => {
    expect(() => parseCredentials("")).toThrow(/empty|required/i);
  });
  it('parseCredentials("not json") throws a clear error', () => {
    expect(() => parseCredentials("not json")).toThrow(/valid JSON/i);
  });
  it("JSON without client_email throws", () => {
    expect(() => parseCredentials(JSON.stringify({ foo: 1 }))).toThrow(
      /client_email/i,
    );
  });
  it("makeDocAiClient rejects when GOOGLE_APPLICATION_CREDENTIALS_JSON missing", async () => {
    // makeDocAiClient is async (it lazy-imports the Workers-incompatible
    // @google-cloud/documentai client), so a missing-credentials failure
    // surfaces as a rejected promise, not a synchronous throw. Credentials are
    // still validated before the dynamic import runs.
    const saved = process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
    delete process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON;
    try {
      await expect(makeDocAiClient()).rejects.toThrow(/service account|empty|required/i);
    } finally {
      if (saved !== undefined)
        process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON = saved;
    }
  });
});

describe("documentToOcrResult — shape + avgConfidence", () => {
  it("maps rawText, tables, form fields and computes avgConfidence", () => {
    const b = makeDocBuilder();
    const h1 = b.layoutFor("Parameter", 0.99);
    const h2 = b.layoutFor("Value", 0.99);
    const c1 = b.layoutFor("Hemoglobin", 0.95);
    const c2 = b.layoutFor("14.2", 0.9);
    const fn = b.layoutFor("TSH", 0.8);
    const fv = b.layoutFor("3.2", 0.7);

    const doc: IDocument = {
      text: b.text,
      pages: [
        {
          pageNumber: 1,
          tokens: [
            { layout: { confidence: 0.9 } },
            { layout: { confidence: 0.7 } },
            { layout: { confidence: 0.8 } },
          ],
          tables: [
            {
              layout: { confidence: 0.85 },
              headerRows: [{ cells: [{ layout: h1 }, { layout: h2 }] }],
              bodyRows: [{ cells: [{ layout: c1 }, { layout: c2 }] }],
            },
          ],
          formFields: [{ fieldName: fn, fieldValue: fv }],
        },
      ],
    };

    const result = documentToOcrResult(doc);
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].tables[0].headers).toEqual(["Parameter", "Value"]);
    expect(result.pages[0].tables[0].rows).toEqual([["Hemoglobin", "14.2"]]);
    expect(result.pages[0].formFields[0]).toMatchObject({
      name: "TSH",
      value: "3.2",
    });
    // avg of 0.9, 0.7, 0.8 = 0.8
    expect(result.avgConfidence).toBeCloseTo(0.8, 5);
    expect(result.rawText).toContain("Hemoglobin");
  });
});

describe("runOcr — via mocked Document AI client", () => {
  it("returns a well-formed OcrResult on success", async () => {
    const b = makeDocBuilder();
    const c1 = b.layoutFor("Glucose", 0.95);
    const c2 = b.layoutFor("94", 0.92);
    const doc: IDocument = {
      text: b.text,
      pages: [
        {
          pageNumber: 1,
          tokens: [{ layout: { confidence: 0.95 } }],
          tables: [
            {
              layout: { confidence: 0.9 },
              headerRows: [],
              bodyRows: [{ cells: [{ layout: c1 }, { layout: c2 }] }],
            },
          ],
          formFields: [],
        },
      ],
    };
    const client = {
      processDocument: vi.fn().mockResolvedValue([{ document: doc }]),
    };
    const result = await runOcr({
      fileBuffer: Buffer.from("%PDF-1.4 fake"),
      mimeType: "application/pdf",
      reportId: "rpt-ok",
      client,
    });
    expect(result.pages[0].tables[0].rows).toEqual([["Glucose", "94"]]);
    expect(client.processDocument).toHaveBeenCalledOnce();
  });

  it("Document AI error is tagged with the report id (failure_stage='ocr')", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const client = {
      processDocument: vi.fn().mockRejectedValue(new Error("500 internal boom")),
    };
    await expect(
      runOcr({
        fileBuffer: Buffer.from("x"),
        mimeType: "application/pdf",
        reportId: "rpt-fail",
        client,
      }),
    ).rejects.toThrow(/^ocr_failed:rpt-fail:/);
    err.mockRestore();
  });
});

describe("snapshot encryption + edges", () => {
  it("encrypt(decrypt(x)) === x for the raw text", () => {
    const text = "Hemoglobin 14.2 g/dL\nTSH 3.2 uIU/mL";
    expect(decrypt(encrypt(text))).toBe(text);
  });

  it("empty document → avgConfidence 0 and empty arrays (no crash)", () => {
    const result = documentToOcrResult({});
    expect(result.avgConfidence).toBe(0);
    expect(result.pages).toEqual([]);
    expect(result.rawText).toBe("");
  });

  it("no form fields but tables present → tables extracted", () => {
    const b = makeDocBuilder();
    const c1 = b.layoutFor("Sodium", 0.9);
    const c2 = b.layoutFor("139", 0.9);
    const doc: IDocument = {
      text: b.text,
      pages: [
        {
          pageNumber: 1,
          tokens: [{ layout: { confidence: 0.9 } }],
          tables: [
            {
              layout: { confidence: 0.9 },
              headerRows: [],
              bodyRows: [{ cells: [{ layout: c1 }, { layout: c2 }] }],
            },
          ],
          formFields: [],
        },
      ],
    };
    const result = documentToOcrResult(doc);
    expect(result.pages[0].formFields).toEqual([]);
    expect(result.pages[0].tables[0].rows).toEqual([["Sodium", "139"]]);
  });

  it("very long rawText (50KB) encrypts and decrypts correctly", () => {
    const long = "A".repeat(50 * 1024);
    expect(decrypt(encrypt(long))).toBe(long);
  });
});
