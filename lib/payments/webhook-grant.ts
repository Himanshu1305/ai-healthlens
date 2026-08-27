/**
 * lib/payments/webhook-grant.ts — build the grant_payment jsonb payload from a
 * Razorpay webhook's entities (subscription.charged / payment.captured / order.paid).
 * The webhook is a backstop for the verify route; it re-uses the SAME idempotent
 * grant_payment RPC, so a charge that arrives via both paths grants exactly once.
 */
import { computeGst, selectTaxMode, seriesFor, type TaxMode } from "@/lib/invoices/gst";
import type { FxRate } from "@/lib/invoices/fx";
import type { WebhookPayload } from "@/lib/payments/webhook-handler";

const VALID_TAX_MODES: TaxMode[] = ["CGST_SGST", "IGST", "EXPORT"];

function entity(payload: WebhookPayload, key: string): Record<string, unknown> | null {
  const p = payload.payload as Record<string, unknown> | undefined;
  const wrapped = p?.[key] as { entity?: Record<string, unknown> } | undefined;
  return wrapped?.entity ?? null;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

function notesOf(e: Record<string, unknown> | null): Record<string, string> {
  const n = e?.notes;
  return n && typeof n === "object" ? (n as Record<string, string>) : {};
}

/**
 * Build the grant payload. Returns null if there is no payment entity to grant
 * against (e.g. an activation-only event). `fx` is used only for EXPORT.
 */
export async function buildWebhookGrantPayload(
  payload: WebhookPayload,
  fxRate: () => Promise<FxRate>,
): Promise<Record<string, unknown> | null> {
  const payment = entity(payload, "payment");
  if (!payment) return null;

  const subscription = entity(payload, "subscription");
  const order = entity(payload, "order");

  const amount = Number(payment.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const currency = String(payment.currency ?? "INR");

  const notes = {
    ...notesOf(payment),
    ...notesOf(order),
    ...notesOf(subscription),
  };
  const product = notes.product === "lifetime" ? "lifetime" : "subscription";
  const buyerStateCode = str(notes.buyer_state_code);

  const notesTaxMode = notes.tax_mode as TaxMode | undefined;
  const taxMode: TaxMode =
    notesTaxMode && VALID_TAX_MODES.includes(notesTaxMode)
      ? notesTaxMode
      : selectTaxMode({ currency: currency === "USD" ? "USD" : "INR", stateCode: buyerStateCode });

  const gross = amount / 100;
  let fx: FxRate | null = null;
  if (taxMode === "EXPORT") fx = await fxRate();
  const b = computeGst(gross, taxMode, { fxRate: fx?.rate ?? null });

  const subId = str(subscription?.id);
  const subStatus = str(subscription?.status);
  const end = Number(subscription?.current_end ?? 0);
  const periodEnd = end > 0 ? new Date(end * 1000).toISOString() : null;

  return {
    payment_id: str(payment.id),
    user_id: str(notes.userId),
    product,
    plan: product === "lifetime" ? "unlimited" : "pro",
    series: seriesFor(taxMode),
    tax_mode: taxMode,
    currency,
    subscription_id: subId,
    order_id: str(order?.id) ?? str(payment.order_id),
    subscription_status: subStatus,
    period_end: periodEnd,
    amount,
    status: String(payment.status ?? "captured"),
    buyer_country: str(notes.buyer_country),
    buyer_state: str(notes.buyer_state),
    buyer_state_code: buyerStateCode,
    buyer_name: null,
    buyer_gstin: null,
    gross: b.gross,
    taxable: b.taxable,
    cgst: b.cgst,
    sgst: b.sgst,
    igst: b.igst,
    fx_rate: fx?.rate ?? null,
    fx_is_fallback: !!fx?.isFallback,
    line_items: [
      {
        description: product === "lifetime" ? "ReadMyReport Founding Lifetime" : "ReadMyReport Pro",
        sac: "998439",
        amount: b.gross,
      },
    ],
  };
}
