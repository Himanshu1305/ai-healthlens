/**
 * tests/night1-task4-missing-log.test.ts — NIGHT1 Task 4 (missing-parameter
 * frequency logging). The critical assertion is PRIVACY: the payload carries the
 * name and nothing else — no value, id, lab, or PII — verified on the actual
 * payload shape, not just intent.
 */
import { describe, it, expect, vi } from "vitest";
import {
  isContentGap,
  missingParameterPayload,
  logMissingParameter,
} from "@/lib/parameters/missing-log";

const FAKE = "Totally Fake Marker XYZ"; // guaranteed to have no content page

describe("Task 4 — missing-parameter frequency logging", () => {
  it("POSITIVE: an unmatched parameter (no content page) produces a payload", () => {
    expect(isContentGap(FAKE)).toBe(true);
    expect(missingParameterPayload(FAKE)).toEqual({ name: FAKE });
  });

  it("POSITIVE: count increments via the RPC on repeat occurrence (fire-and-forget)", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
    const supabase = { rpc } as unknown as Parameters<typeof logMissingParameter>[0];
    await logMissingParameter(supabase, FAKE);
    await logMissingParameter(supabase, FAKE);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc).toHaveBeenCalledWith("increment_missing_parameter", { p_name: FAKE });
  });

  it("NEGATIVE: the payload has EXACTLY one key ('name') — no value/id/lab/PII", () => {
    const payload = missingParameterPayload(FAKE)!;
    expect(Object.keys(payload)).toEqual(["name"]); // nothing else can ride along
    // and it never contains a number that looks like a value
    expect(JSON.stringify(payload)).toBe(`{"name":"${FAKE}"}`);
  });

  it("NEGATIVE: a MATCHED parameter (has a content page) is not logged", () => {
    expect(isContentGap("Hemoglobin")).toBe(false);
    expect(missingParameterPayload("Hemoglobin")).toBeNull();
    // after Task-1 alias resolution, a printed variant that maps to a page is also not a gap
    expect(missingParameterPayload("S. Creatinine")).toBeNull();
    expect(missingParameterPayload("CA 19-9")).toBeNull(); // already has a page
  });

  it("NEGATIVE: logMissingParameter never throws if the table/RPC is absent (DDL not yet run)", async () => {
    const rpc = vi.fn().mockRejectedValue(new Error("relation \"missing_parameters\" does not exist"));
    const supabase = { rpc } as unknown as Parameters<typeof logMissingParameter>[0];
    await expect(logMissingParameter(supabase, FAKE)).resolves.toBeUndefined();
  });

  it("EDGE: a matched param is never logged; a name with a number that looks like a value logs only the name", () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: null });
    const supabase = { rpc } as unknown as Parameters<typeof logMissingParameter>[0];
    const numberish = "Marker 9-45 (novel)"; // contains digits that could look like a value
    const payload = missingParameterPayload(numberish);
    expect(payload).toEqual({ name: numberish }); // the whole name, still just the name field
    expect(Object.keys(payload!)).toEqual(["name"]);
  });

  it("EDGE: empty / whitespace / Indic-script / very long names", () => {
    expect(missingParameterPayload("")).toBeNull();
    expect(missingParameterPayload("   ")).toBeNull();
    expect(missingParameterPayload("हीमोग्लोबिन अज्ञात")).toEqual({ name: "हीमोग्लोबिन अज्ञात" });
    const long = "X".repeat(500);
    expect(missingParameterPayload(long)).toEqual({ name: long });
  });
});
