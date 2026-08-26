import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  decidePoll,
  statusStageKey,
  failureKey,
  TIMEOUT_MS,
} from "@/lib/results/processing";
import en from "@/locales/en.json";

const ROOT = join(__dirname, "..");
const processingTsx = readFileSync(
  join(ROOT, "app/(app)/results/[id]/processing.tsx"),
  "utf8",
);
const idRoute = readFileSync(join(ROOT, "app/api/reports/[id]/route.ts"), "utf8");
const processingLib = readFileSync(join(ROOT, "lib/results/processing.ts"), "utf8");

describe("processing — status → stage copy", () => {
  it('status "ocr" shows "Reading your report…"', () => {
    expect(statusStageKey("ocr")).toBe("stage1");
    expect(en.processing.stage1).toBe("Reading your report…");
  });
  it('status "analyzing" shows the analysis stage message', () => {
    expect(statusStageKey("analyzing")).toBe("stage3");
    expect(en.processing.stage3).toMatch(/reference ranges/i);
  });
  it('status "extracting" shows "Finding your results…"', () => {
    expect(statusStageKey("extracting")).toBe("stage2");
    expect(en.processing.stage2).toBe("Finding your results…");
  });
  it('status "queued" shows the prep message', () => {
    expect(statusStageKey("queued")).toBe("prep");
    expect(en.processing.prep).toBeTruthy();
  });
});

describe("processing — decisions", () => {
  it('status "complete" triggers navigation', () => {
    expect(decidePoll("complete", 0)).toBe("complete");
  });
  it('status "failed" surfaces the failed view', () => {
    expect(decidePoll("failed", 0)).toBe("failed");
  });
  it("failure_stage maps to a user-safe message key that exists", () => {
    expect(failureKey("ocr")).toBe("failedOcr");
    expect(failureKey("extraction")).toBe("failedExtraction");
    expect(failureKey("analysis")).toBe("failedAnalysis");
    expect(failureKey(null)).toBe("failedBody");
    for (const k of ["failedOcr", "failedExtraction", "failedAnalysis", "failedBody"] as const) {
      expect((en.processing as Record<string, string>)[k]).toBeTruthy();
    }
  });
});

describe("processing — no mock completion remains", () => {
  it('grep "TODO: remove mock" → zero hits', () => {
    expect(processingTsx).not.toMatch(/TODO: remove mock/i);
    expect(idRoute).not.toMatch(/TODO: remove mock/i);
    expect(processingLib).not.toMatch(/TODO: remove mock/i);
  });
  it("no mockComplete / mock POST branch remains", () => {
    expect(processingTsx).not.toMatch(/mockComplete/);
    expect(idRoute).not.toMatch(/mockComplete/);
    expect(processingLib).not.toMatch(/MOCK_AFTER_MS/);
  });
});

describe("processing — realtime lifecycle", () => {
  it("subscribes to postgres_changes on the reports row", () => {
    expect(processingTsx).toMatch(/postgres_changes/);
    expect(processingTsx).toMatch(/table:\s*"reports"/);
    expect(processingTsx).toMatch(/filter:\s*`id=eq\.\$\{reportId\}`/);
  });
  it("cleans up the channel on unmount (no leak)", () => {
    expect(processingTsx).toMatch(/return\s*\(\)\s*=>/);
    expect(processingTsx).toMatch(/removeChannel\(channel\)/);
    expect(processingTsx).toMatch(/clearInterval\(tick\)/);
  });
  it("keeps a polling backstop for anon reports (RLS-blind realtime)", () => {
    expect(processingTsx).toMatch(/\/api\/reports\/\$\{reportId\}/);
  });
});

describe("processing — timeout", () => {
  it("90s timeout yields the check-back-later state", () => {
    expect(decidePoll("queued", TIMEOUT_MS)).toBe("timeout");
    expect(TIMEOUT_MS).toBe(90000);
    expect(en.processing.slowBody).toBeTruthy();
  });

  it("hard 5-minute stop stops polling (Day 9)", async () => {
    const { HARD_STOP_MS } = await import("@/lib/results/processing");
    expect(HARD_STOP_MS).toBe(300000);
    // Past the hard stop → 'stopped' (not endless 'timeout' polling).
    expect(decidePoll("queued", HARD_STOP_MS)).toBe("stopped");
    expect(decidePoll("analyzing", HARD_STOP_MS + 1000)).toBe("stopped");
    // A completed/failed report is still terminal before the hard stop kicks in.
    expect(decidePoll("complete", HARD_STOP_MS)).toBe("complete");
    expect(decidePoll("failed", HARD_STOP_MS)).toBe("failed");
    // Between 90s and 5min it is still the 'slow' (timeout) polling state.
    expect(decidePoll("queued", TIMEOUT_MS + 1000)).toBe("timeout");
  });
});
