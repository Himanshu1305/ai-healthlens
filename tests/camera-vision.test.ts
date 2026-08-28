/**
 * tests/camera-vision.test.ts — Phase 2: Gemini vision transcription.
 *
 * The live vision API is NEVER called here — every test either exercises the pure
 * parse/validate function or injects a fake model call. The only real vision call
 * in this whole session is the Phase 8 manual proof with a genuine photograph.
 */
import { describe, it, expect, vi } from "vitest";
import {
  parseVisionResponse,
  extractFromImage,
  VisionExtractError,
  type VisionModelCall,
} from "@/supabase/functions/_shared/vision-extract";

const IMG = new Uint8Array([1, 2, 3, 4]);

/** A model call that returns fixed text (with token usage). */
function fakeCall(...texts: string[]): VisionModelCall {
  let i = 0;
  return vi.fn(async () => {
    const text = texts[Math.min(i, texts.length - 1)];
    i++;
    return { text, tokensIn: 100, tokensOut: 40, model: "gemini-flash" };
  });
}

const WELL_FORMED = JSON.stringify({
  rows: [
    { name: "Hemoglobin", value: "13.5", unit: "g/dL", reference_range: "13.0-17.0", unreadable: false },
    { name: "Fasting Glucose", value: "92", unit: "mg/dL", reference_range: "70-100", unreadable: false },
  ],
  report_date: "2024-10-10",
  lab_name: "Sunrise Diagnostics",
  patient_name: "Kamlesh Dixit",
});

describe("camera vision — parse (positive)", () => {
  it("parses a well-formed response into rows", () => {
    const r = parseVisionResponse(WELL_FORMED);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.rows).toHaveLength(2);
    expect(r.value.rows[0].rawName).toBe("Hemoglobin");
    expect(r.value.rows[0].rawValue).toBe("13.5");
    expect(r.value.rows[0].unit).toBe("g/dL");
  });

  it("extracts report date, lab name and patient name into separate fields", () => {
    const r = parseVisionResponse(WELL_FORMED);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.reportDate).toBe("2024-10-10");
    expect(r.value.labName).toBe("Sunrise Diagnostics");
    expect(r.value.patientName).toBe("Kamlesh Dixit");
  });

  it("parses both bounds of a printed range", () => {
    const r = parseVisionResponse(WELL_FORMED);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.rows[0].printedRangeLow).toBe(13.0);
    expect(r.value.rows[0].printedRangeHigh).toBe(17.0);
  });

  it("tolerates a ```json fenced response", () => {
    const r = parseVisionResponse("```json\n" + WELL_FORMED + "\n```");
    expect(r.ok).toBe(true);
  });
});

describe("camera vision — parse (negative, the critical ones)", () => {
  it("rejects a response containing an interpretation", () => {
    const body = JSON.stringify({
      rows: [
        { name: "Hemoglobin", value: "18.5 — this is high", unit: "g/dL", reference_range: "13.0-17.0", unreadable: false },
      ],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("interpretation_detected");
  });

  it("rejects a value with no parameter name", () => {
    const body = JSON.stringify({
      rows: [{ name: "", value: "13.5", unit: "g/dL", reference_range: null, unreadable: false }],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("value_without_name");
  });

  it("rejects an empty extraction rather than completing with zero parameters", () => {
    const body = JSON.stringify({ rows: [], report_date: null, lab_name: null, patient_name: null });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("empty_extraction");
  });

  it("rejects an all-unreadable extraction (no usable value) as empty", () => {
    const body = JSON.stringify({
      rows: [{ name: "Hemoglobin", value: "", unit: "g/dL", reference_range: "13-17", unreadable: true }],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("empty_extraction");
  });

  it("rejects a readable row whose value is not numeric", () => {
    const body = JSON.stringify({
      rows: [{ name: "Hemoglobin", value: "pending", unit: "g/dL", reference_range: "13-17", unreadable: false }],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("non_numeric_value");
  });

  it("rejects malformed JSON", () => {
    const r = parseVisionResponse("{ not json ]");
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.reason).toBe("malformed_json");
  });
});

describe("camera vision — parse (edge)", () => {
  it("carries an unreadable row through as unreadable (not dropped, not guessed)", () => {
    const body = JSON.stringify({
      rows: [
        { name: "Hemoglobin", value: "13.5", unit: "g/dL", reference_range: "13-17", unreadable: false },
        { name: "Platelet Count", value: "", unit: null, reference_range: null, unreadable: true },
      ],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const unreadable = r.value.rows.find((x) => x.rawName === "Platelet Count");
    expect(unreadable).toBeDefined();
    expect(unreadable!.unreadable).toBe(true);
  });

  it("returns null (not an empty string) when there is no patient name", () => {
    const body = JSON.stringify({
      rows: [{ name: "Hemoglobin", value: "13.5", unit: "g/dL", reference_range: "13-17", unreadable: false }],
      report_date: "2024-10-10",
      lab_name: "Lab",
      patient_name: "",
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.patientName).toBeNull();
  });

  it("preserves a value with a < or > prefix exactly as printed", () => {
    const body = JSON.stringify({
      rows: [{ name: "CRP", value: "< 0.5", unit: "mg/L", reference_range: "< 5", unreadable: false }],
      report_date: null,
      lab_name: null,
      patient_name: null,
    });
    const r = parseVisionResponse(body);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.rows[0].rawValue).toBe("< 0.5");
    // The "< 5" upper-bound range still parses to a high bound.
    expect(r.value.rows[0].printedRangeHigh).toBe(5);
  });
});

describe("camera vision — extractFromImage (mocked model)", () => {
  it("returns the extraction and attaches token usage", async () => {
    const call = fakeCall(WELL_FORMED);
    const out = await extractFromImage(IMG, "image/jpeg", { call });
    expect(out.rows).toHaveLength(2);
    expect(out.patientName).toBe("Kamlesh Dixit");
    expect(out.usage?.tokensIn).toBe(100);
    expect(out.usage?.model).toBe("gemini-flash");
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("retries ONCE on a malformed response, then succeeds", async () => {
    const call = fakeCall("{ broken", WELL_FORMED);
    const out = await extractFromImage(IMG, "image/jpeg", { call });
    expect(out.rows).toHaveLength(2);
    expect(call).toHaveBeenCalledTimes(2);
    // Token usage accumulates across both attempts.
    expect(out.usage?.tokensIn).toBe(200);
  });

  it("fails cleanly (VisionExtractError) after the retry also fails", async () => {
    const call = fakeCall("{ broken", "still broken ]");
    await expect(extractFromImage(IMG, "image/jpeg", { call })).rejects.toBeInstanceOf(
      VisionExtractError,
    );
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("handles a very large image by delegating to the model (no crash)", async () => {
    const big = new Uint8Array(6 * 1024 * 1024); // 6MB of zeros
    const call = fakeCall(WELL_FORMED);
    const out = await extractFromImage(big, "image/jpeg", { call });
    expect(out.rows).toHaveLength(2);
  });

  it("wraps a model/transport error as a clean VisionExtractError", async () => {
    const call: VisionModelCall = vi.fn(async () => {
      throw new Error("503 overloaded");
    });
    await expect(extractFromImage(IMG, "image/jpeg", { call })).rejects.toBeInstanceOf(
      VisionExtractError,
    );
  });
});
