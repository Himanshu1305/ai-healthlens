import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { renderInvoicePdf, invoiceFilename } from "@/lib/invoices/render";
import { invoiceAccess } from "@/lib/invoices/access";
import type { InvoiceRow } from "@/lib/invoices/template";

/**
 * GET /api/invoices/<series>/<seq> — the invoice PDF. Authenticated + OWNER-ONLY.
 * A catch-all segment lets the human-readable number (RMR/26-27/0001) live in the
 * path. On a render failure we return a clear error — NEVER HTML as a PDF.
 */
export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ invoiceNo: string[] }> },
) {
  const { invoiceNo: parts } = await ctx.params;
  const invoiceNo = (parts ?? []).join("/");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const service = createServiceClient();
  const { data: inv } = await service
    .from("invoices")
    .select("*")
    .eq("invoice_no", invoiceNo)
    .maybeSingle();

  // 401 unauthenticated · 404 missing · 403 not the owner.
  const access = invoiceAccess(inv as { user_id: string | null } | null, user?.id ?? null);
  if (access !== 200) {
    const msg = access === 401 ? "unauthenticated" : access === 404 ? "not_found" : "forbidden";
    return NextResponse.json({ error: msg }, { status: access });
  }

  // The account email is shown in BILLED TO (display only — not a stored tax
  // value, so it is injected at render time, never recomputed into the row).
  const invRow = { ...(inv as Record<string, unknown>), buyer_email: user?.email ?? null } as unknown as InvoiceRow;
  const rendered = await renderInvoicePdf(invRow);
  if (!rendered.ok) {
    return NextResponse.json(
      {
        error: "invoice_pdf_failed",
        message: "We couldn't generate the invoice PDF just now — please try again shortly.",
      },
      { status: 502 },
    );
  }

  return new NextResponse(Buffer.from(rendered.bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${invoiceFilename(invoiceNo)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
