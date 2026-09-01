/**
 * lib/payments/verify-handler.ts — the authoritative payment verification +
 * grant, injectable so it is unit-testable without Next/Supabase/network.
 *
 * ORDER OF OPERATIONS (do not reorder):
 *   1. Parse the callback body
 *   2. VERIFY THE HMAC SIGNATURE — 403 immediately, before any DB read/write
 *   3. Fetch the payment/subscription/order FROM RAZORPAY; use the authoritative
 *      amount + currency from that response — never the amount the client sent
 *   4. Idempotency + grant + invoice happen atomically in `grant` (grant_payment
 *      RPC): a replayed payment re-grants nothing and issues no second invoice
 *   5. Render the invoice PDF + send the email — FIRE AND FORGET (an email/PDF
 *      failure must never fail the payment or change the grant)
 */
import {
  verifyHmacHex,
  subscriptionMessage,
  orderMessage,
} from "@/lib/payments/crypto";
import type { RazorpayClient } from "@/lib/payments/razorpay";
import { computeGst, selectTaxMode, seriesFor, type TaxMode } from "@/lib/invoices/gst";
import type { FxRate } from "@/lib/invoices/fx";

export interface GrantInput {
  paymentId: string;
  userId: string | null;
  product: "subscription" | "lifetime";
  subscriptionId: string | null;
  orderId: string | null;
  plan: string;
  subscriptionStatus: string | null;
  periodEnd: string | null;
  amount: number; // smallest unit, from Razorpay
  currency: string;
  status: string;
  buyerCountry: string | null;
  buyerState: string | null;
  buyerStateCode: string | null;
  buyerName: string | null;
  buyerGstin: string | null;
  taxMode: TaxMode;
  series: string;
  gross: number;
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  fxRate: number | null;
  fxIsFallback: boolean;
  lineItems: unknown;
}

export interface GrantResult {
  alreadyProcessed: boolean;
  invoiceNo: string | null;
  lifetimeCapped: boolean;
  plan?: string;
}

export interface DeliverCtx {
  invoiceNo: string;
  userId: string | null;
  product: "subscription" | "lifetime";
  amount: number;
  currency: string;
  taxMode: TaxMode;
  fxFallback: boolean;
  /** True for a recurring renewal charge; false for a first/checkout payment. */
  isRenewal: boolean;
}

export interface SessionAttribution {
  /** The authenticated payer's id — the AUTHORITATIVE user_id for the invoice. */
  userId: string;
  /** The payer's display name for the GST invoice (decrypted). */
  buyerName: string | null;
  buyerCountry: string | null;
  buyerState: string | null;
  buyerStateCode: string | null;
}

export interface VerifyDeps {
  keySecret: string | undefined;
  rzp: RazorpayClient;
  grant: (input: GrantInput) => Promise<GrantResult>;
  /** Live USD→INR rate for EXPORT invoices (never throws — returns a fallback). */
  fxRate: () => Promise<FxRate>;
  /** PDF + email delivery — fire and forget. */
  deliver?: (ctx: DeliverCtx) => Promise<void>;
  /**
   * The payer resolved from the request SESSION (the checkout callback fetch
   * carries the signed-in user's cookies). This is authoritative and fixes the
   * orphaned-invoice bug: Razorpay per-charge order/payment entities carry NO
   * notes, so `notes.userId`/buyer are empty on that branch. The session values
   * are preferred over notes; both feed only ATTRIBUTION, never the signature
   * check (M-2 unchanged — the grant still requires a verified signature).
   */
  session?: SessionAttribution | null;
}

export interface VerifyResult {
  status: number;
  json: Record<string, unknown>;
}

interface VerifyBody {
  product?: unknown;
  razorpay_payment_id?: unknown;
  razorpay_subscription_id?: unknown;
  razorpay_order_id?: unknown;
  razorpay_signature?: unknown;
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.length > 0 ? v : null;
}

function notesOf(obj: Record<string, unknown> | null | undefined): Record<string, string> {
  const n = obj?.notes;
  return n && typeof n === "object" ? (n as Record<string, string>) : {};
}

const VALID_TAX_MODES: TaxMode[] = ["CGST_SGST", "IGST", "EXPORT"];

export async function handleVerifyPayment(
  rawBody: unknown,
  deps: VerifyDeps,
): Promise<VerifyResult> {
  if (!deps.keySecret) {
    return { status: 503, json: { error: "payments_unconfigured" } };
  }
  const body = (rawBody ?? {}) as VerifyBody;
  const product = body.product === "lifetime" ? "lifetime" : "subscription";
  const paymentId = str(body.razorpay_payment_id);
  const signature = str(body.razorpay_signature);
  const subscriptionId = str(body.razorpay_subscription_id);
  const orderId = str(body.razorpay_order_id);

  if (!paymentId || !signature) {
    return { status: 400, json: { error: "missing_fields" } };
  }

  // 2. Verify the signature BEFORE any DB read/write. 403 on failure.
  const message =
    product === "lifetime"
      ? orderId && orderMessage(orderId, paymentId)
      : subscriptionId && subscriptionMessage(paymentId, subscriptionId);
  if (!message) return { status: 400, json: { error: "missing_fields" } };

  const ok = await verifyHmacHex(deps.keySecret, message, signature);
  if (!ok) {
    // Grant NOTHING — no DB read, no write. (M-2)
    return { status: 403, json: { error: "invalid_signature" } };
  }

  // 3. Authoritative amount/currency FROM RAZORPAY (never the client's).
  const payment = await deps.rzp.fetchPayment(paymentId);
  const amount = Number(payment.amount);
  const currency = String(payment.currency ?? "INR");
  const status = String(payment.status ?? "captured");

  let notes: Record<string, string>;
  let periodEnd: string | null = null;
  let subscriptionStatus: string | null = null;
  if (product === "subscription" && subscriptionId) {
    const sub = await deps.rzp.fetchSubscription(subscriptionId);
    notes = notesOf(sub);
    subscriptionStatus = str(sub.status);
    const end = Number(sub.current_end ?? sub.charge_at ?? 0);
    if (end > 0) periodEnd = new Date(end * 1000).toISOString();
  } else if (orderId) {
    const order = await deps.rzp.fetchOrder(orderId);
    notes = { ...notesOf(payment), ...notesOf(order) };
  } else {
    notes = notesOf(payment);
  }

  // Attribution: prefer the authenticated session (authoritative) over Razorpay
  // notes, which are empty on the per-charge order/payment branch (the orphaned-
  // invoice bug). buyer_name is ONLY ever known from the session — it is never
  // put in Razorpay notes (a name must not travel to a third party).
  const userId = deps.session?.userId ?? str(notes.userId);
  const buyerCountry = deps.session?.buyerCountry ?? str(notes.buyer_country);
  const buyerState = deps.session?.buyerState ?? str(notes.buyer_state);
  const buyerStateCode = deps.session?.buyerStateCode ?? str(notes.buyer_state_code);
  const buyerName = deps.session?.buyerName ?? null;

  const notesTaxMode = notes.tax_mode as TaxMode | undefined;
  const taxMode: TaxMode =
    notesTaxMode && VALID_TAX_MODES.includes(notesTaxMode)
      ? notesTaxMode
      : selectTaxMode({ currency: currency === "USD" ? "USD" : "INR", stateCode: buyerStateCode });

  const plan = product === "lifetime" ? "unlimited" : "pro";

  // 8. GST from the AUTHORITATIVE gross (major units). EXPORT needs an fx rate.
  const gross = amount / 100;
  let fx: FxRate | null = null;
  if (taxMode === "EXPORT") {
    fx = await deps.fxRate();
  }
  const breakdown = computeGst(gross, taxMode, { fxRate: fx?.rate ?? null });

  const grantInput: GrantInput = {
    paymentId,
    userId,
    product,
    subscriptionId,
    orderId,
    plan,
    subscriptionStatus,
    periodEnd,
    amount,
    currency,
    status,
    buyerCountry,
    buyerState,
    buyerStateCode,
    buyerName,
    buyerGstin: null,
    taxMode,
    series: seriesFor(taxMode),
    gross: breakdown.gross,
    taxable: breakdown.taxable,
    cgst: breakdown.cgst,
    sgst: breakdown.sgst,
    igst: breakdown.igst,
    fxRate: fx?.rate ?? null,
    fxIsFallback: !!fx?.isFallback,
    lineItems: [
      {
        description: product === "lifetime" ? "ReadMyReport Founding Lifetime" : "ReadMyReport Pro",
        sac: "998439",
        amount: breakdown.gross,
      },
    ],
  };

  const result = await deps.grant(grantInput);

  // 5. PDF + email — fire and forget, IDEMPOTENT (deliver dedups by invoice_no).
  //    FIXES6: run this even on an already_processed replay. When the webhook
  //    grants first it frequently ORPHANS the invoice (a per-charge reconcile
  //    event carries no buyer identity) and its delivery silently no-ops. Verify
  //    carries the authoritative session, so it repairs the attribution and
  //    sends the ONE customer email. The invoice_no marker guarantees the webhook
  //    backstop + Razorpay retries never produce a second email.
  if (deps.deliver && result.invoiceNo) {
    try {
      await deps.deliver({
        invoiceNo: result.invoiceNo,
        userId,
        product,
        amount,
        currency,
        taxMode,
        fxFallback: !!fx?.isFallback,
        // The verify route is the checkout callback — always a first payment.
        isRenewal: false,
      });
    } catch (err) {
      console.error("[payments/verify] invoice delivery failed (non-fatal):", (err as Error)?.message);
    }
  }

  if (result.alreadyProcessed) {
    return { status: 200, json: { granted: true, duplicate: true, invoiceNo: result.invoiceNo } };
  }

  return {
    status: 200,
    json: {
      granted: true,
      plan,
      invoiceNo: result.invoiceNo,
      lifetimeCapped: result.lifetimeCapped,
      fxFallback: !!fx?.isFallback,
    },
  };
}
