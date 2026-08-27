import { formatMinor, type Currency } from "@/lib/pricing";

/**
 * InvoicesSection — the user's GST invoices with download links. Presentational
 * and server-rendered; the page passes the owner's invoices (RLS-scoped). Each
 * link points at the owner-only PDF route. No urgency, no dark patterns.
 */
export interface InvoiceListItem {
  invoice_no: string;
  created_at: string;
  gross_amount: number;
  currency: string;
  tax_mode: string;
}

function fmtDate(iso: string): string {
  const p = iso.slice(0, 10).split("-");
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
}

export function InvoicesSection({ invoices }: { invoices: InvoiceListItem[] }) {
  return (
    <section className="mb-8 rounded-xl border border-hairline bg-surface p-6" data-testid="invoices-section">
      <h2 className="mb-1 font-serif text-xl font-semibold text-ink">Invoices</h2>
      <p className="mb-4 text-sm text-muted">
        Your GST tax invoices. Each is a PDF you can download for your records.
      </p>

      {invoices.length === 0 ? (
        <p className="text-sm text-muted" data-testid="invoices-empty">
          You don&apos;t have any invoices yet. They appear here after a payment.
        </p>
      ) : (
        <ul className="divide-y divide-hairline">
          {invoices.map((inv) => (
            <li key={inv.invoice_no} className="flex items-center justify-between py-3">
              <div>
                <div className="text-sm font-medium text-ink tabular-nums">{inv.invoice_no}</div>
                <div className="text-xs text-muted tabular-nums">
                  {fmtDate(inv.created_at)} ·{" "}
                  {formatMinor(
                    (inv.currency === "INR" ? "INR" : "USD") as Currency,
                    Math.round(Number(inv.gross_amount) * 100),
                  )}
                </div>
              </div>
              <a
                href={`/api/invoices/${inv.invoice_no}`}
                className="rounded-md border border-hairline px-3 py-1.5 text-sm font-medium text-brand hover:bg-paper"
                data-testid="invoice-download"
              >
                Download
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
