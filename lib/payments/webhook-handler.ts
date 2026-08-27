/**
 * lib/payments/webhook-handler.ts — the idempotent Razorpay webhook core,
 * injectable so it is unit-testable without Next/Supabase.
 *
 * ORDER OF OPERATIONS:
 *   1. The RAW body is signed — verify it, never the re-serialised JSON
 *   2. Verify x-razorpay-signature against RAZORPAY_WEBHOOK_SECRET → 403 on failure
 *   3. Record the event in webhook_events. A DUPLICATE (23505) → 200 {duplicate}
 *      so Razorpay stops retrying. ANY OTHER record error → 5xx so Razorpay
 *      retries — do NOT process an unguarded event (BornClock bug #3)
 *   4. Dispatch by event type (unknown types are a 200 no-op)
 */
import { verifyHmacHex } from "@/lib/payments/crypto";

export type RecordResult = "ok" | "duplicate" | "error";

export interface WebhookPayload {
  event?: string;
  payload?: Record<string, unknown>;
  [k: string]: unknown;
}

export interface WebhookHandlers {
  onActivated?: (p: WebhookPayload) => Promise<void>;
  onCharged?: (p: WebhookPayload) => Promise<void>;
  onCancelled?: (p: WebhookPayload) => Promise<void>;
  onHalted?: (p: WebhookPayload) => Promise<void>;
  onReconcile?: (p: WebhookPayload) => Promise<void>;
}

export interface WebhookDeps {
  webhookSecret: string | undefined;
  /** Insert into webhook_events; 'duplicate' on 23505, 'error' otherwise. */
  recordEvent: (eventId: string, type: string, payload: WebhookPayload) => Promise<RecordResult>;
  handlers: WebhookHandlers;
}

export interface WebhookResult {
  status: number;
  json: Record<string, unknown>;
}

/**
 * Handle a Razorpay webhook. `rawBody` is the EXACT bytes as received (its text);
 * `signature` is x-razorpay-signature; `eventId` is x-razorpay-event-id.
 */
export async function handleRazorpayWebhook(
  rawBody: string,
  signature: string | null,
  eventId: string | null,
  deps: WebhookDeps,
): Promise<WebhookResult> {
  if (!deps.webhookSecret) {
    return { status: 503, json: { error: "webhook_unconfigured" } };
  }
  if (!signature) {
    return { status: 403, json: { error: "missing_signature" } };
  }

  // 2. Verify against the RAW body — never a re-serialised JSON.
  const ok = await verifyHmacHex(deps.webhookSecret, rawBody, signature);
  if (!ok) {
    return { status: 403, json: { error: "invalid_signature" } };
  }

  let payload: WebhookPayload;
  try {
    payload = JSON.parse(rawBody) as WebhookPayload;
  } catch {
    return { status: 400, json: { error: "invalid_json" } };
  }
  const type = typeof payload.event === "string" ? payload.event : "";

  // Idempotency key: the delivery's event id (header), or a payload id.
  const id = eventId || (typeof payload.id === "string" ? payload.id : null);
  if (!id) {
    // Without a stable id we cannot dedup — ask Razorpay to retry rather than
    // risk processing the same event twice.
    return { status: 400, json: { error: "missing_event_id" } };
  }

  // 3. Record BEFORE processing. Duplicate → stop retrying; other error → retry.
  const recorded = await deps.recordEvent(id, type, payload);
  if (recorded === "duplicate") {
    return { status: 200, json: { duplicate: true } };
  }
  if (recorded === "error") {
    // Do NOT process an unguarded event — 5xx so Razorpay retries.
    return { status: 500, json: { error: "record_failed" } };
  }

  // 4. Dispatch by type. Unknown types are an acknowledged no-op.
  const h = deps.handlers;
  switch (type) {
    case "subscription.activated":
      await h.onActivated?.(payload);
      break;
    case "subscription.charged":
      await h.onCharged?.(payload);
      break;
    case "subscription.cancelled":
      await h.onCancelled?.(payload);
      break;
    case "subscription.halted":
      await h.onHalted?.(payload);
      break;
    case "payment.captured":
    case "order.paid":
      await h.onReconcile?.(payload);
      break;
    default:
      // Unknown/irrelevant event — acknowledge without side effects.
      break;
  }

  return { status: 200, json: { ok: true, event: type } };
}
