import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextRequest } from "next/server";

/**
 * Regression tests for /api/reports/process — the route that broke in
 * production with "handlerNN is not a function". Root cause was a top-level
 * value import of the Workers-incompatible @google-cloud/documentai in the
 * route's transitive graph (lib/pipeline/ocr.ts), NOT the export shape. These
 * lock the handler contract and guard against reintroducing the bad import.
 */
const { runPipelineMock, maybeSingleMock, sendEmailsMock, waitUntilMock } = vi.hoisted(() => ({
  runPipelineMock: vi.fn(),
  maybeSingleMock: vi.fn(),
  sendEmailsMock: vi.fn(),
  waitUntilMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: maybeSingleMock }) }),
    }),
  }),
}));
vi.mock("@/lib/pipeline/run", () => ({ runPipeline: runPipelineMock }));
vi.mock("@/lib/pipeline/notify", () => ({ sendCompletionEmails: sendEmailsMock }));
// Deterministic Cloudflare context so keepAlive() doesn't do the real dynamic
// import (which is non-Worker in vitest and flakes across tests).
vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: () => ({ ctx: { waitUntil: waitUntilMock } }),
}));

import * as routeModule from "@/app/api/reports/process/route";
const { POST } = routeModule;

const SECRET = "test-internal-secret";
const RID = "3f63f5f9-dde2-4fdf-84f6-142dd1e3b810";

beforeEach(() => {
  process.env.INTERNAL_API_SECRET = SECRET;
  maybeSingleMock.mockReset();
  runPipelineMock.mockReset();
  waitUntilMock.mockReset();
  runPipelineMock.mockResolvedValue(undefined); // fire-and-forget: must be a promise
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

describe("process route — positive", () => {
  it("valid reportId + correct secret returns 2xx and starts the pipeline", async () => {
    maybeSingleMock.mockResolvedValue({ data: { id: RID, status: "queued" } });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBeGreaterThanOrEqual(200);
    expect(res.status).toBeLessThan(300);
    expect(runPipelineMock).toHaveBeenCalledWith(RID, expect.any(Object));
    // The pipeline must be registered with waitUntil so the Worker does not
    // cancel it after responding (otherwise the report stays 'queued').
    expect(waitUntilMock).toHaveBeenCalledOnce();
  });
});

describe("process route — negative", () => {
  it("without the internal secret header returns 401", async () => {
    const res = await POST(req({}));
    expect(res.status).toBe(401);
    expect(runPipelineMock).not.toHaveBeenCalled();
  });

  it("with a wrong secret returns 401", async () => {
    const res = await POST(req({ "x-internal-secret": "nope" }));
    expect(res.status).toBe(401);
    expect(runPipelineMock).not.toHaveBeenCalled();
  });

  it("non-existent reportId returns 404", async () => {
    maybeSingleMock.mockResolvedValue({ data: null });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBe(404);
    expect(runPipelineMock).not.toHaveBeenCalled();
  });
});

describe("process route — edge", () => {
  it("an already-complete reportId is idempotent (no crash, pipeline not re-run)", async () => {
    maybeSingleMock.mockResolvedValue({ data: { id: RID, status: "complete" } });
    const res = await POST(req({ "x-internal-secret": SECRET }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ skipped: true, status: "complete" });
    expect(runPipelineMock).not.toHaveBeenCalled();
  });

  it("POST is a named async function export (guards the handlerNN bundling bug)", () => {
    expect(typeof POST).toBe("function");
    expect(POST.constructor.name).toBe("AsyncFunction");
    expect(POST.name).toBe("POST");
    // Route handlers must be named exports — never a default export/HOF wrapper.
    expect((routeModule as Record<string, unknown>).default).toBeUndefined();
  });

  it("lib/pipeline/ocr.ts must not top-level value-import @google-cloud/documentai", () => {
    // The exact root cause: a top-level value import forces the Workers-hostile
    // gRPC client into the route's eval graph and breaks OpenNext bundling.
    // The client must be a TYPE-only import + a lazy import() inside makeDocAiClient.
    const src = readFileSync(
      join(__dirname, "..", "lib", "pipeline", "ocr.ts"),
      "utf8",
    );
    // No non-type static import of the package.
    expect(src).not.toMatch(/^import\s+\{[^}]*\}\s+from\s+["']@google-cloud\/documentai["']/m);
    // It IS loaded lazily.
    expect(src).toMatch(/await import\(\s*["']@google-cloud\/documentai["']\s*\)/);
  });
});
