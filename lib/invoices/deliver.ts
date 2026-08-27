/**
 * lib/invoices/deliver.ts — render the invoice PDF and send the payment email
 * with it attached. Called FIRE-AND-FORGET from the verify route and the webhook
 * (subscription.charged): a failure here NEVER fails the payment or changes the
 * grant.
 *
 * Phase 4 introduces this seam; Phase 6 (PDF) and Phase 7 (email) fill it in. The
 * verify handler already treats this as best-effort, so wiring can land here
 * incrementally without touching the money-critical grant path.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DeliverCtx } from "@/lib/payments/verify-handler";

/**
 * Deliver the invoice for a just-processed payment. Returns nothing; the caller
 * ignores failures. `service` is a service-role client (owner-safe reads).
 */
export async function deliverPaymentInvoice(
  _service: SupabaseClient,
  ctx: DeliverCtx,
): Promise<void> {
  // Wired to the real PDF render (Phase 6) + payment email (Phase 7). Until then
  // we record the intent so the seam is observable without pretending to send.
  console.log(
    `[invoice/deliver] queued invoice=${ctx.invoiceNo} product=${ctx.product} ` +
      `currency=${ctx.currency}${ctx.fxFallback ? " (fx fallback)" : ""}`,
  );
}
