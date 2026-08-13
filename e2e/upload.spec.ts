import { test, expect } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// A minimal valid 1x1 PNG.
const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

const hasDb = !!(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
);

test.describe("upload page UI", () => {
  test("renders heading, trust microcopy, tabs, disabled submit", async ({ page }) => {
    await page.goto("/upload");
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByTestId("upload-trust")).toBeVisible();
    await expect(page.getByTestId("upload-trust")).toContainText(
      "Your name never reaches the AI",
    );
    await expect(page.getByRole("button", { name: /camera/i })).toBeVisible();
    await expect(page.getByTestId("upload-submit")).toBeDisabled();
  });
});

test.describe("/api/reports", () => {
  test("POST with no file → 400", async ({ request }) => {
    const res = await request.post("/api/reports", {
      multipart: { notafile: "x" },
    });
    expect(res.status()).toBe(400);
  });

  test("POST a valid PNG (anon) → 201, and status is pollable", async ({ request }) => {
    const res = await request.post("/api/reports", {
      multipart: {
        file: { name: "scan.png", mimeType: "image/png", buffer: PNG_1x1 },
      },
    });
    expect(res.status()).toBe(201);
    const { reportId } = await res.json();
    expect(reportId).toBeTruthy();

    const statusRes = await request.get(`/api/reports/${reportId}`);
    expect(statusRes.status()).toBe(200);
    const body = await statusRes.json();
    expect(body.status).toBe("queued");
    expect(body.reportType).toBe("blood");

    if (hasDb) {
      const admin: SupabaseClient = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } },
      );
      await admin.from("reports").delete().eq("id", reportId);
      await admin.storage.from("intake").remove([`anon/${reportId}/scan.png`]);
    }
  });

  test("POST an oversize file → 413", async ({ request }) => {
    const big = Buffer.alloc(16 * 1024 * 1024, 0);
    const res = await request.post("/api/reports", {
      multipart: {
        file: { name: "big.png", mimeType: "image/png", buffer: big },
      },
    });
    expect(res.status()).toBe(413);
  });

  test("GET a non-existent report → 404", async ({ request }) => {
    const res = await request.get(
      "/api/reports/00000000-0000-0000-0000-000000000000",
    );
    expect(res.status()).toBe(404);
  });
});
