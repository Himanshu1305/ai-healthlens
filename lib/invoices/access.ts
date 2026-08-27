/**
 * lib/invoices/access.ts — the owner-only access decision for an invoice
 * download, extracted so it is unit-testable independent of Next/Supabase.
 */
export type InvoiceAccessStatus = 401 | 403 | 404 | 200;

/** 401 unauthenticated · 404 missing · 403 not the owner · 200 allowed. */
export function invoiceAccess(
  invoice: { user_id: string | null } | null | undefined,
  userId: string | null | undefined,
): InvoiceAccessStatus {
  if (!userId) return 401;
  if (!invoice) return 404;
  if (invoice.user_id !== userId) return 403;
  return 200;
}
