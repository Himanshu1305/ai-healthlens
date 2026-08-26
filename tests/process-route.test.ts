import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextRequest } from "next/server";

/**
 * Tests for /api/reports/process — Day 9: the route is now a THIN manual
 * re-trigger. The pipeline moved to a Supabase Edge Function and auto-runs via
 * the DB webhook on INSERT; this route only resets a stuck report to 'queued'
 * and asks the Edge Function to process it. It runs NO pipeline work itself.
 */
const { maybeSingleMock, updateEqMock, fetchMock } = vi.hoisted(() => ({
  maybeSingleMock: vi.fn(),
  updateEqMock: vi.fn(),
  fetchMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: maybeSingleMock }) }),
      update: () => ({ eq: updateEqMock }),
    }),
  }),
}));

import * as routeModule from "@/app/api/reports/process/route";
const { POST } = routeModule;

const SECRET = "test-internal-secret";
const RID = "3f63f5f9-dde2-4fdf-84f6-142dd1e3b810";

beforeEach(() => {
  process.env.INTERNAL_API_SECRET = SECRET;
  process.env.SUPABASE_URL = "https://proj.supabase.co";
  maybeSingleMock.mockReset();
  updateEqMock.mockReset().mockResolvedValue({ error: null });
  fetchMock.mockReset().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
});

function req(
  headers: Record<string, string>,
  body: unknown = { reportId: RID },
): NextRequest {
  return new Request("http://localhost/api/reports/process", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

describe("process route (thin re-trigger) — positive", () => {
  it("a stuck (failed) report: resets to queued, calls the Edge Function, returns 202", async () => {
    maybeSingleMock.mockResolvedValue({ data: { id: RID, status: "failed" } });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBe(202);
    // Reset to queued happened.
    expect(updateEqMock).toHaveBeenCalled();
    // Edge Function was asked to process, with the shared secret.
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toContain("/functions/v1/process-report");
    expect((init as RequestInit).headers).toMatchObject({ "x-internal-secret": SECRET });
  });
});

describe("process route (thin re-trigger) — negative", () => {
  it("without the internal secret header returns 401", async () => {
    const res = await POST(req({}));
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("with a wrong secret returns 401", async () => {
    const res = await POST(req({ "x-internal-secret": "nope" }));
    expect(res.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("an invalid reportId returns 400", async () => {
    const res = await POST(req({ "x-internal-secret": SECRET }, { reportId: "not-a-uuid" }));
    expect(res.status).toBe(400);
  });

  it("a non-existent reportId returns 404", async () => {
    maybeSingleMock.mockResolvedValue({ data: null });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("process route (thin re-trigger) — edge", () => {
  it("an already-complete report is a no-op (not reset, not re-triggered)", async () => {
    maybeSingleMock.mockResolvedValue({ data: { id: RID, status: "complete" } });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ skipped: true, status: "complete" });
    expect(updateEqMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("POST is a named async function export", () => {
    expect(typeof POST).toBe("function");
    expect(POST.constructor.name).toBe("AsyncFunction");
    expect(POST.name).toBe("POST");
    expect((routeModule as Record<string, unknown>).default).toBeUndefined();
  });

  it("the route does NO pipeline work (does not import the pipeline orchestrator)", () => {
    const src = readFileSync(
      join(__dirname, "..", "app", "api", "reports", "process", "route.ts"),
      "utf8",
    );
    expect(src).not.toMatch(/from\s+["']@\/lib\/pipeline\/run["']/);
    expect(src).not.toMatch(/runPipeline/);
  });
});
