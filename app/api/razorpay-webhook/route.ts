import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { fetchUsdInrRate } from "@/lib/invoices/fx";
import {
  handleRazorpayWebhook,
  type WebhookPayload,
} from "@/lib/payments/webhook-handler";
import { buildWebhookGrantPayload } from "@/lib/payments/webhook-grant";
import {
  notifySubscriptionCancelled,
  notifySubscriptionHalted,
} from "@/lib/payments/notify";
import { deliverPaymentInvoice } from "@/lib/invoices/deliver";
import { decryptName } from "@/lib/profile/name";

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

  /**
   * Fill attribution the Razorpay notes couldn't carry (invoice-orphaning bug).
   * A subscription CHARGE payment/order carries no notes, so `user_id`/buyer are
   * empty — but the subscription id is on the charged event, so we resolve the
   * user by `profiles.subscription_id`, then source the buyer NAME + place of
   * supply from the profile (the name never travels through Razorpay notes).
   */
  const enrichAttribution = async (payload: Record<string, unknown>) => {
    let userId = (payload.user_id as string | null) ?? null;
    const subId = (payload.subscription_id as string | null) ?? null;
    if (!userId && subId) {
      const { data } = await service.from("profiles").select("id").eq("subscription_id", subId).maybeSingle();
      userId = (data as { id?: string } | null)?.id ?? null;
    }
    if (userId) {
      const { data: prof } = await service
        .from("profiles")
        .select("display_name, buyer_country, buyer_state, buyer_state_code")
        .eq("id", userId)
        .maybeSingle();
      const p = prof as {
        display_name?: string | null;
        buyer_country?: string | null;
        buyer_state?: string | null;
        buyer_state_code?: string | null;
      } | null;
      payload.user_id = userId;
      payload.buyer_name = decryptName(p?.display_name) || null;
      payload.buyer_country = payload.buyer_country || p?.buyer_country || null;
      payload.buyer_state = payload.buyer_state || p?.buyer_state || null;
      payload.buyer_state_code = payload.buyer_state_code || p?.buyer_state_code || null;
    }
    return payload;
  };

  const grantFromWebhook = async (p: WebhookPayload) => {
    const built = await buildWebhookGrantPayload(p, () => fetchUsdInrRate());
    if (!built) return;
    const payload = await enrichAttribution(built);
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
        // FIXES6: no email here. subscription.activated and the first
        // subscription.charged fire together on signup; emailing here sent the
        // invoice-less `subscription-activated` while the invoice email raced
        // and lost (finding B). The ONE customer payment email — pro-welcome with
        // the invoice — is now sent by deliverPaymentInvoice on the grant, owned
        // by verify and backstopped (idempotently) by onCharged/onReconcile.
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
