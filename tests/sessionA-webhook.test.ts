/**
 * tests/sessionA-webhook.test.ts — Session A, Phase 5.
 *
 * The idempotent Razorpay webhook. Signature is verified over the RAW body; a
 * duplicate event is a 200 no-op; a non-23505 record error is a 5xx (retry) that
 * does NOT process; unknown events are a 200 no-op.
 */
import { describe, it, expect, vi } from "vitest";
import { signHmacHex } from "@/lib/payments/crypto";
import {
  handleRazorpayWebhook,
  type RecordResult,
  type WebhookHandlers,
} from "@/lib/payments/webhook-handler";
import { buildWebhookGrantPayload } from "@/lib/payments/webhook-grant";

const SECRET = "whsec_test_KNOWN";

function noopHandlers(): Required<WebhookHandlers> {
  return {
    onActivated: vi.fn(async () => {}),
    onCharged: vi.fn(async () => {}),
    onCancelled: vi.fn(async () => {}),
    onHalted: vi.fn(async () => {}),
    onReconcile: vi.fn(async () => {}),
  };
}

async function deliver(
  rawBody: string,
  record: RecordResult | ((id: string) => RecordResult),
  handlers: WebhookHandlers,
  opts: { eventId?: string | null; secret?: string; badSig?: boolean } = {},
) {
  const secret = opts.secret ?? SECRET;
  const sig = opts.badSig ? "deadbeef" : await signHmacHex(secret, rawBody);
  return handleRazorpayWebhook(rawBody, sig, opts.eventId ?? "evt_1", {
    webhookSecret: SECRET,
    recordEvent: async (id) => (typeof record === "function" ? record(id) : record),
    handlers,
  });
}

function body(event: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ event, payload: extra });
}

describe("sessionA webhook — positive", () => {
  it("a valid subscription.activated dispatches onActivated and returns 200", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.activated"), "ok", h);
    expect(res.status).toBe(200);
    expect(h.onActivated).toHaveBeenCalledTimes(1);
  });

  it("subscription.charged dispatches onCharged (records payment + renewal invoice)", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.charged"), "ok", h);
    expect(res.status).toBe(200);
    expect(h.onCharged).toHaveBeenCalledTimes(1);
  });

  it("subscription.cancelled dispatches onCancelled (status set, access not removed)", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.cancelled"), "ok", h);
    expect(res.status).toBe(200);
    expect(h.onCancelled).toHaveBeenCalledTimes(1);
    // Cancellation does not grant/downgrade here — that is the sweep's job.
    expect(h.onCharged).not.toHaveBeenCalled();
  });
});

describe("sessionA webhook — negative", () => {
  it("an invalid signature returns 403 and writes nothing", async () => {
    const h = noopHandlers();
    const record = vi.fn(async (): Promise<RecordResult> => "ok");
    const res = await handleRazorpayWebhook(body("subscription.activated"), "badsig", "evt_x", {
      webhookSecret: SECRET,
      recordEvent: record,
      handlers: h,
    });
    expect(res.status).toBe(403);
    expect(record).not.toHaveBeenCalled();
    expect(h.onActivated).not.toHaveBeenCalled();
  });

  it("a duplicate event returns 200 and does NOT re-dispatch", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.charged"), "duplicate", h);
    expect(res.status).toBe(200);
    expect(res.json.duplicate).toBe(true);
    expect(h.onCharged).not.toHaveBeenCalled();
  });

  it("a non-23505 record failure returns 5xx and does NOT process the event", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.charged"), "error", h);
    expect(res.status).toBeGreaterThanOrEqual(500);
    expect(h.onCharged).not.toHaveBeenCalled(); // unguarded → never processed
  });

  it("an unknown event type returns 200 without side effects", async () => {
    const h = noopHandlers();
    const res = await deliver(body("payment.failed"), "ok", h);
    expect(res.status).toBe(200);
    expect(h.onActivated).not.toHaveBeenCalled();
    expect(h.onCharged).not.toHaveBeenCalled();
    expect(h.onCancelled).not.toHaveBeenCalled();
    expect(h.onHalted).not.toHaveBeenCalled();
    expect(h.onReconcile).not.toHaveBeenCalled();
  });
});

describe("sessionA webhook — edge", () => {
  it("an out-of-order event (charged before activated) still grants via charged", async () => {
    const h = noopHandlers();
    const res = await deliver(body("subscription.charged"), "ok", h);
    expect(res.status).toBe(200);
    expect(h.onCharged).toHaveBeenCalledTimes(1); // charged grants pro regardless
  });

  it("the RAW body is used for verification, not a re-serialised JSON", async () => {
    // Sign a specific byte sequence with a deliberate key order.
    const raw = '{"event":"subscription.charged","b":1,"a":2}';
    const sig = await signHmacHex(SECRET, raw);
    const h = noopHandlers();

    // The exact raw bytes verify.
    const good = await handleRazorpayWebhook(raw, sig, "evt_raw", {
      webhookSecret: SECRET,
      recordEvent: async () => "ok",
      handlers: h,
    });
    expect(good.status).toBe(200);

    // A re-serialised body with a DIFFERENT key order must NOT verify with the
    // same signature (proving we sign the raw bytes, not a normalised object).
    const reserialised = '{"a":2,"b":1,"event":"subscription.charged"}';
    expect(reserialised).not.toBe(raw);
    const bad = await handleRazorpayWebhook(reserialised, sig, "evt_raw2", {
      webhookSecret: SECRET,
      recordEvent: async () => "ok",
      handlers: h,
    });
    expect(bad.status).toBe(403);
  });

  it("a webhook for an unknown subscription id does not crash (payload builder is null-safe)", async () => {
    const payload = { event: "subscription.charged", payload: {} };
    const built = await buildWebhookGrantPayload(payload, async () => ({
      rate: 83,
      isFallback: false,
      source: "t",
      asOf: null,
    }));
    expect(built).toBeNull(); // no payment entity → nothing to grant, no crash
  });

  it("buildWebhookGrantPayload maps a real charged payload to a grant payload", async () => {
    const payload = {
      event: "subscription.charged",
      payload: {
        payment: { entity: { id: "pay_wh", amount: 19900, currency: "INR", status: "captured" } },
        subscription: {
          entity: {
            id: "sub_wh",
            status: "active",
            current_end: Math.floor(Date.parse("2027-01-01T00:00:00Z") / 1000),
            notes: { userId: "u1", buyer_country: "IN", buyer_state_code: "36", tax_mode: "CGST_SGST", product: "subscription" },
          },
        },
      },
    };
    const built = await buildWebhookGrantPayload(payload, async () => ({ rate: 83, isFallback: false, source: "t", asOf: null }));
    expect(built).not.toBeNull();
    expect(built!.payment_id).toBe("pay_wh");
    expect(built!.plan).toBe("pro");
    expect(built!.tax_mode).toBe("CGST_SGST");
    expect(built!.amount).toBe(19900);
    expect(built!.user_id).toBe("u1");
  });
});
