import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { fetchUsdInrRate } from "@/lib/invoices/fx";
import {
  handleRazorpayWebhook,
  type WebhookPayload,
} from "@/lib/payments/webhook-handler";
import { buildWebhookGrantPayload } from "@/lib/payments/webhook-grant";
import {
  notifySubscriptionActivated,
  notifySubscriptionCancelled,
  notifySubscriptionHalted,
} from "@/lib/payments/notify";
import { deliverPaymentInvoice } from "@/lib/invoices/deliver";

/**
 * POST /api/razorpay-webhook — the idempotent Razorpay webhook. Verifies the
 * signature over the RAW body, records the event (dedup), then handles by type.
 * URL configured in Razorpay as https://readmyreport.com/api/razorpay-webhook.
 */
export async function POST(request: NextRequest) {
  // 1. RAW body — the signature is over these exact bytes, not re-serialised JSON.
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const eventId = request.headers.get("x-razorpay-event-id");
  const service = createServiceClient();

  const subEntity = (p: WebhookPayload) =>
    ((p.payload as Record<string, { entity?: Record<string, unknown> }> | undefined)?.subscription
      ?.entity ?? {}) as Record<string, unknown>;

  const grantFromWebhook = async (p: WebhookPayload) => {
    const payload = await buildWebhookGrantPayload(p, () => fetchUsdInrRate());
    if (!payload) return;
    const { data, error } = await service.rpc("grant_payment", { p: payload });
    if (error) {
      console.error("[razorpay-webhook] grant_payment failed:", error.message);
      return;
    }
    const d = (data ?? {}) as Record<string, unknown>;
    if (!d.already_processed && d.invoice_no) {
      try {
        await deliverPaymentInvoice(service, {
          invoiceNo: d.invoice_no as string,
          userId: (payload.user_id as string | null) ?? null,
          product: (payload.product as "subscription" | "lifetime") ?? "subscription",
          amount: payload.amount as number,
          currency: payload.currency as string,
          taxMode: payload.tax_mode as never,
          fxFallback: false,
          // subscription.charged / reconcile → a recurring renewal. (The first
          // cycle arrives here already_processed and never reaches deliver.)
          isRenewal: true,
        });
      } catch (e) {
        console.error("[razorpay-webhook] deliver failed (non-fatal):", (e as Error)?.message);
      }
    }
  };

  const result = await handleRazorpayWebhook(rawBody, signature, eventId, {
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
    recordEvent: async (id, type, payload) => {
      const { error } = await service
        .from("webhook_events")
        .insert({ provider: "razorpay", event_id: id, type, raw: payload });
      if (!error) return "ok";
      if (error.code === "23505") return "duplicate";
      console.error("[razorpay-webhook] record failed:", error.message);
      return "error";
    },
    handlers: {
      onActivated: async (p) => {
        const sub = subEntity(p);
        const notes = (sub.notes ?? {}) as Record<string, string>;
        const userId = notes.userId || null;
        if (userId) {
          const end = Number(sub.current_end ?? 0);
          await service
            .from("profiles")
            .update({
              plan: "pro",
              subscription_id: (sub.id as string) ?? null,
              subscription_status: "active",
              subscription_current_period_end: end > 0 ? new Date(end * 1000).toISOString() : null,
            })
            .eq("id", userId);
        }
        await notifySubscriptionActivated(service, userId);
      },
      onCharged: grantFromWebhook,
      onReconcile: grantFromWebhook,
      onCancelled: async (p) => {
        const sub = subEntity(p);
        const notes = (sub.notes ?? {}) as Record<string, string>;
        const userId = notes.userId || null;
        const end = Number(sub.current_end ?? 0);
        const endsOn = end > 0 ? new Date(end * 1000).toISOString() : null;
        if (userId) {
          // Set status; access CONTINUES until the paid period ends. The sweep
          // downgrades only after `subscription_current_period_end`.
          await service
            .from("profiles")
            .update({ subscription_status: "cancelled", subscription_current_period_end: endsOn })
            .eq("id", userId);
        }
        await notifySubscriptionCancelled(service, userId, endsOn);
      },
      onHalted: async (p) => {
        const sub = subEntity(p);
        const notes = (sub.notes ?? {}) as Record<string, string>;
        const userId = notes.userId || null;
        if (userId) {
          await service
            .from("profiles")
            .update({ subscription_status: "halted" })
            .eq("id", userId);
        }
        await notifySubscriptionHalted(service, userId);
      },
    },
  });

  return NextResponse.json(result.json, { status: result.status });
}
