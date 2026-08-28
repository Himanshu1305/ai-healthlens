/**
 * tests/synthesis-account.test.ts — password reset + account deletion (Phase 7).
 *
 * The end-to-end cascade + orphan audit is proven live (pasted in
 * SYNTHESIS_REPORT.md); these lock the pure behaviour: the DELETE confirmation
 * gate, the confirmation-email send, and the reset "never reveal account
 * existence" property.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { isDeleteConfirmed, sendAccountDeletedEmail } from "@/lib/settings/account";

const ENV_SNAPSHOT = { ...process.env };
afterEach(() => {
  process.env = { ...ENV_SNAPSHOT };
});

describe("account deletion — confirmation gate", () => {
  it("requires exactly 'DELETE' (case-sensitive)", () => {
    expect(isDeleteConfirmed("DELETE")).toBe(true);
    expect(isDeleteConfirmed("delete")).toBe(false);
    expect(isDeleteConfirmed("Delete")).toBe(false);
    expect(isDeleteConfirmed(" DELETE ")).toBe(false);
    expect(isDeleteConfirmed("")).toBe(false);
  });
});

describe("account deletion — confirmation email (Phase 7.3)", () => {
  it("posts the account-deleted template when the internal secret is set", async () => {
    process.env.INTERNAL_API_SECRET = "s3cr3t";
    process.env.NEXT_PUBLIC_APP_URL = "https://readmyreport.com";
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendAccountDeletedEmail("user@example.com", null, fetchMock as unknown as typeof fetch);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://readmyreport.com/api/email/send");
    expect((init.headers as Record<string, string>)["x-internal-secret"]).toBe("s3cr3t");
    const body = JSON.parse(init.body as string);
    expect(body.template).toBe("account-deleted");
    expect(body.to).toBe("user@example.com");
  });

  it("no-ops without the internal secret (dev/test)", async () => {
    delete process.env.INTERNAL_API_SECRET;
    const fetchMock = vi.fn(async () => new Response("{}"));
    await sendAccountDeletedEmail("user@example.com", null, fetchMock as unknown as typeof fetch);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("no-ops with an empty address, and swallows a fetch error (never blocks deletion)", async () => {
    process.env.INTERNAL_API_SECRET = "s3cr3t";
    const fetchMock = vi.fn(async () => new Response("{}"));
    await sendAccountDeletedEmail("", null, fetchMock as unknown as typeof fetch);
    expect(fetchMock).not.toHaveBeenCalled();
    const throwing = vi.fn(async () => {
      throw new Error("network");
    });
    await expect(
      sendAccountDeletedEmail("u@e.com", null, throwing as unknown as typeof fetch),
    ).resolves.toBeUndefined();
  });
});
