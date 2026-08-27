import { NextResponse, type NextRequest } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { createRazorpayClient, razorpayEnvFromProcess } from "@/lib/payments/razorpay";
import { fetchUsdInrRate } from "@/lib/invoices/fx";
import {
  handleVerifyPayment,
  type GrantInput,
  type GrantResult,
} from "@/lib/payments/verify-handler";
import { deliverPaymentInvoice } from "@/lib/invoices/deliver";

/**
 * POST /api/payments/verify — the authoritative grant path. The client forwards
 * Razorpay's callback; the SERVER verifies the HMAC, reads the authoritative
 * amount from Razorpay, then grants the plan + issues the invoice atomically via
 * the grant_payment RPC. A replay grants nothing again. The PDF + email are
 * fire-and-forget (a failure never changes the grant).
 */
export async function POST(request: NextRequest) {
  const env = razorpayEnvFromProcess();
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const service = createServiceClient();

  const result = await handleVerifyPayment(body, {
    keySecret: env.keySecret,
    rzp: env.keyId && env.keySecret ? createRazorpayClient(env) : ({} as never),
    fxRate: () => fetchUsdInrRate(),
    grant: async (input: GrantInput): Promise<GrantResult> => {
      const { data, error } = await service.rpc("grant_payment", {
        p: {
          payment_id: input.paymentId,
          user_id: input.userId,
          product: input.product,
          plan: input.plan,
          series: input.series,
          tax_mode: input.taxMode,
          currency: input.currency,
          subscription_id: input.subscriptionId,
          order_id: input.orderId,
          subscription_status: input.subscriptionStatus,
          period_end: input.periodEnd,
          amount: input.amount,
          status: input.status,
          buyer_country: input.buyerCountry,
          buyer_state: input.buyerState,
          buyer_state_code: input.buyerStateCode,
          buyer_name: input.buyerName,
          buyer_gstin: input.buyerGstin,
          gross: input.gross,
          taxable: input.taxable,
          cgst: input.cgst,
          sgst: input.sgst,
          igst: input.igst,
          fx_rate: input.fxRate,
          fx_is_fallback: input.fxIsFallback,
          line_items: input.lineItems,
        },
      });
      if (error) throw new Error(`grant_payment failed: ${error.message}`);
      const d = (data ?? {}) as Record<string, unknown>;
      return {
        alreadyProcessed: !!d.already_processed,
        invoiceNo: (d.invoice_no as string | null) ?? null,
        lifetimeCapped: !!d.lifetime_capped,
        plan: d.plan as string | undefined,
      };
    },
    deliver: (ctx) => deliverPaymentInvoice(service, ctx),
  });

  return NextResponse.json(result.json, { status: result.status });
}
