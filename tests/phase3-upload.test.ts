import { describe, it, expect } from "vitest";
import {
  validateUpload,
  sanitizeFilename,
  buildStoragePath,
  MAX_FILE_BYTES,
} from "@/lib/upload/validation";
import {
  computeStageIndex,
  decidePoll,
  STAGE_COUNT,
} from "@/lib/results/processing";

describe("validateUpload — positive", () => {
  it("accepts PDF, JPEG, PNG under the limit", () => {
    expect(validateUpload({ type: "application/pdf", size: 1000 })).toEqual({ ok: true });
    expect(validateUpload({ type: "image/jpeg", size: 1000 })).toEqual({ ok: true });
    expect(validateUpload({ type: "image/png", size: 1000 })).toEqual({ ok: true });
  });
  it("accepts a PDF exactly at the 15MB boundary", () => {
    // The 15MB cap governs PDFs. Images are capped tighter (10MB, Phase 3.7) —
    // covered by tests/camera-pipeline.test.ts.
    expect(validateUpload({ type: "application/pdf", size: MAX_FILE_BYTES })).toEqual({ ok: true });
  });
});

describe("validateUpload — negative/edge", () => {
  it("rejects a missing file", () => {
    expect(validateUpload(null)).toEqual({ ok: false, reason: "missing" });
  });
  it("rejects the wrong type (.docx)", () => {
    expect(
      validateUpload({ type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", size: 100 }),
    ).toEqual({ ok: false, reason: "type" });
  });
  it("rejects a PDF one byte over the 15MB limit", () => {
    expect(validateUpload({ type: "application/pdf", size: MAX_FILE_BYTES + 1 })).toEqual({ ok: false, reason: "size" });
  });
});

describe("sanitizeFilename", () => {
  it("replaces spaces and special characters", () => {
    expect(sanitizeFilename("my report (2024)!.pdf")).toBe("my_report_2024_.pdf");
  });
  it("never returns empty", () => {
    expect(sanitizeFilename("")).toBe("upload");
    expect(sanitizeFilename("///")).toBe("upload");
  });
});

describe("buildStoragePath", () => {
  it("uses the user id prefix when authenticated", () => {
    expect(buildStoragePath("user-1", "rep-1", "a b.pdf")).toBe("user-1/rep-1/a_b.pdf");
  });
  it("uses the anon/ prefix when anonymous", () => {
    expect(buildStoragePath(null, "rep-1", "scan.png")).toBe("anon/rep-1/scan.png");
  });
});

describe("processing stages", () => {
  it("cycles through all four stages in order", () => {
    expect([
      computeStageIndex(0),
      computeStageIndex(4000),
      computeStageIndex(8000),
      computeStageIndex(12000),
    ]).toEqual([0, 1, 2, 3]);
  });
  it("holds on the last stage and never exceeds it", () => {
    expect(computeStageIndex(100000)).toBe(STAGE_COUNT - 1);
    expect(computeStageIndex(-5)).toBe(0);
  });
});

describe("decidePoll (real status — no mock completion)", () => {
  it("detects completion (and it beats timeout)", () => {
    expect(decidePoll("complete", 1000)).toBe("complete");
    expect(decidePoll("complete", 999999)).toBe("complete");
  });
  it("detects failure", () => {
    expect(decidePoll("failed", 1000)).toBe("failed");
  });
  it("shows the slow/timeout message after 90s", () => {
    expect(decidePoll("queued", 90000)).toBe("timeout");
  });
  it("keeps polling while the real pipeline is still working", () => {
    expect(decidePoll("queued", 1000)).toBe("polling");
    expect(decidePoll("ocr", 15000)).toBe("polling");
    expect(decidePoll("analyzing", 15000)).toBe("polling");
  });
});
