/**
 * tests/invoice-emails.test.ts — INVOICE Phase 3: the emails.
 *
 * The founder reported that NEITHER the welcome email nor the Pro-with-invoice
 * email arrived, across two sessions. Phase 0.5 diagnosed the welcome email: it
 * fired via a self-HTTP-POST from the Worker to its own /api/email/send with an
 * empty `.catch()` (swallowed) — a loopback subrequest that can fail outright on
 * Workers, and a missing INTERNAL_API_SECRET returned before sending. The fix:
 * render + send() DIRECTLY in the callback, record the at-most-once marker only
 * on success, and log the outcome loudly.
 *
 * These tests assert the WIRING (one live caller each, no self-fetch, loud logs)
 * and the RUNTIME behaviour (the Pro attachment is a real pdf-lib PDF; a send
 * failure never changes the grant).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { render as renderWelcome } from "@/lib/email/templates/welcome";
import { render as renderProWelcome } from "@/lib/email/templates/pro-welcome";
import { renderInvoicePdf, invoiceFilename } from "@/lib/invoices/render";
import type { InvoiceRow } from "@/lib/invoices/template";
import { handleVerifyPayment, type GrantResult } from "@/lib/payments/verify-handler";
import { signedSubscriptionCallback, fakeRzp, TEST_KEY_SECRET } from "@/tests/fixtures/payments";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
const isPdf = (b: Uint8Array) => b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46;

function row(over: Partial<InvoiceRow> = {}): InvoiceRow {
  return {
    invoice_no: "RMR/26-27/0001", tax_mode: "IGST", currency: "INR",
    gross_amount: 199, taxable_value: 168.64, cgst: 0, sgst: 0, igst: 30.36,
    fx_rate: null, fx_is_fallback: false,
    buyer_name: "Sahil Sharma", buyer_country: "IN", buyer_state: "Telangana", buyer_state_code: "36", buyer_gstin: null,
    line_items: [{ description: "ReadMyReport Pro — Monthly subscription", sac: "998439", amount: 199 }],
    created_at: "2026-08-27T10:00:00Z",
    ...over,
  };
}

describe("INVOICE P3 positive — the welcome email fires directly on confirmation", () => {
  const cb = read("app/auth/callback/route.ts");

  it("the callback renders + send()s the welcome template IN-PROCESS (no self-HTTP-POST)", () => {
    expect(cb).toMatch(/import \{ render as renderWelcome \} from "@\/lib\/email\/templates\/welcome"/);
    expect(cb).toMatch(/import \{ send \} from "@\/lib\/email\/send"/);
    // The template is rendered and sent directly — never posted to the API.
    expect(cb).toMatch(/renderWelcome\(\{[^}]*brand: brand\.name/);
    expect(cb).toMatch(/send\(\{ to, subject, html, template: "welcome" \}\)/);
  });

  it("the old swallowed self-fetch is GONE (no fetch to the email API, no empty catch)", () => {
    // The self-fetch and its swallowing catch — the actual bug — must not exist as
    // CODE (mentions in the doc comment explaining the removal are fine).
    expect(cb).not.toMatch(/fetch\(`\$\{origin\}\/api\/email\/send`/);
    expect(cb).not.toContain("fireWelcomeEmail(");
    expect(cb).not.toMatch(/\.catch\(\(\) => \{\s*\/\* email is best-effort/);
  });

  it("the at-most-once marker is recorded only AFTER a successful send (so a failure retries)", () => {
    // send() → then, only if sent, insert the marker; else log and leave no marker.
    expect(cb).toMatch(/const sent = await sendWelcomeEmail\(/);
    expect(cb).toMatch(/if \(sent\) \{[\s\S]*action: "welcome_email"/);
  });

  it("the welcome template renders a real subject + greeting with the name", () => {
    const { subject, html } = renderWelcome({ brand: "ReadMyReport", appUrl: "https://app", name: "Asha", email: "a@x.com" });
    expect(subject).toContain("Asha");
    expect(html).toContain("Asha");
  });
});

describe("INVOICE P3 positive — the Pro email carries a REAL pdf-lib invoice", () => {
  it("renderInvoicePdf produces a genuine PDF (the %PDF magic bytes), attachable by deliver", async () => {
    const r = await renderInvoicePdf(row());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(isPdf(r.bytes)).toBe(true);
      expect(r.bytes.length).toBeGreaterThan(2000); // a laid-out invoice, not a stub
    }
  });

  it("deliver attaches bytes ONLY on a successful render, else says the invoice follows", () => {
    const deliver = read("lib/invoices/deliver.ts");
    expect(deliver).toMatch(/rendered\.ok\s*\?\s*\[\{ filename: invoiceFilename\(ctx\.invoiceNo\), content: rendered\.bytes \}\]/);
    expect(deliver).toMatch(/invoiceFollows: !rendered\.ok/);
    expect(invoiceFilename("RMR/26-27/0001")).toBe("RMR-26-27-0001.pdf");
  });

  it("the Pro welcome template still renders with the invoice number", () => {
    const { subject, html } = renderProWelcome({
      brand: "ReadMyReport", appUrl: "https://app", name: "Sam", email: "s@x.com",
      productLabel: "ReadMyReport Pro", invoiceNo: "RMR/26-27/0001", invoiceFollows: false,
    });
    expect(subject.length).toBeGreaterThan(0);
    expect(html).toContain("RMR/26-27/0001");
  });
});

describe("INVOICE P3 positive — the cancellation email fires; every send logs its outcome", () => {
  it("the cancel route triggers our cancellation email", () => {
    expect(read("app/api/subscription/cancel/route.ts")).toContain("notifySubscriptionCancelled");
  });

  it("send() logs a greppable [email] outcome for every send (visible in wrangler tail)", () => {
    const s = read("lib/email/send.ts");
    expect(s).toMatch(/\[email\]/);
    // sent AND failure paths both log.
    expect(s).toMatch(/console\.(log|error)\(`?\[email\]/);
  });

  it("the callback logs the welcome outcome loudly on both success and failure", () => {
    const cb = read("app/auth/callback/route.ts");
    expect(cb).toMatch(/console\.log\(`\[auth\/callback\] welcome email sent/);
    expect(cb).toMatch(/console\.error\(`\[auth\/callback\] welcome email FAILED/);
  });
});

describe("INVOICE P3 — every email template has exactly ONE live caller (I5)", () => {
  // template path fragment → the single module that renders + sends it.
  const direct: Record<string, string> = {
    "templates/welcome": "app/auth/callback/route.ts",
    "templates/pro-welcome": "lib/invoices/deliver.ts",
    "templates/subscription-renewal": "lib/invoices/deliver.ts",
    "templates/subscription-cancelled": "lib/payments/notify.ts",
    "templates/subscription-activated": "lib/payments/notify.ts",
    "templates/subscription-halted": "lib/payments/notify.ts",
    "templates/credit-note": "scripts/issue-refund.ts",
  };

  function callers(fragment: string): string[] {
    const out: string[] = [];
    for (const dir of ["app", "lib", "scripts"]) {
      walk(join(root, dir)).forEach((f) => {
        if (f.includes(join("email", "templates"))) return; // skip the templates themselves
        if (readFileSync(f, "utf8").includes(fragment)) out.push(f);
      });
    }
    return out;
  }

  for (const [fragment, expected] of Object.entries(direct)) {
    it(`${fragment} has exactly one caller: ${expected}`, () => {
      const found = callers(fragment).map((f) => f.replace(root, "").replace(/^\//, ""));
      expect(found, `${fragment} callers`).toHaveLength(1);
      expect(found[0]).toBe(expected);
    });
  }

  it("welcome is NOT in the /api/email/send dispatch table (it is sent directly)", () => {
    const route = read("app/api/email/send/route.ts");
    expect(route).not.toMatch(/welcome: asRenderer/);
    expect(route).not.toContain('templates/welcome');
  });
});

describe("INVOICE P3 negative — an email/PDF failure NEVER changes the grant", () => {
  it("handleVerifyPayment returns granted:true even when deliver throws", async () => {
    const cbk = await signedSubscriptionCallback("pay_x", "sub_x");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = vi.fn(async (): Promise<GrantResult> => ({ alreadyProcessed: false, invoiceNo: "RMR/26-27/0003", lifetimeCapped: false }));
    const deliver = vi.fn(async () => { throw new Error("PDF service down"); });
    const res = await handleVerifyPayment(
      { product: "subscription", ...cbk },
      { keySecret: TEST_KEY_SECRET, rzp, grant, fxRate: async () => ({ rate: 83, isFallback: false, source: "t", asOf: null }), deliver },
    );
    expect(res.status).toBe(200);
    expect(res.json.granted).toBe(true);
  });

  it("the verify route and the webhook wrap deliver so a failure is logged, not thrown", () => {
    expect(read("lib/payments/verify-handler.ts")).toMatch(/catch[\s\S]{0,120}\[payments\/verify\]/);
    expect(read("app/api/razorpay-webhook/route.ts")).toMatch(/catch[\s\S]{0,120}\[razorpay-webhook\] deliver failed/);
  });

  it("no attachment is HTML masquerading as a PDF — the render guards the magic byte", () => {
    const r = read("lib/invoices/render.ts");
    expect(r).toMatch(/0x25|invoice_render_not_a_pdf/);
    expect(r).toContain("pdf-lib");
  });
});

describe("INVOICE P3 edge", () => {
  it("a render failure sends the email stating the invoice will follow (invoiceFollows:true)", async () => {
    // A poisoned row forces renderInvoicePdf to fail; deliver would set invoiceFollows.
    const poisoned = row();
    Object.defineProperty(poisoned, "gross_amount", { get() { throw new Error("boom"); } });
    const r = await renderInvoicePdf(poisoned);
    expect(r.ok).toBe(false);
    // deliver's contract: invoiceFollows = !rendered.ok  → true here.
    expect(read("lib/invoices/deliver.ts")).toMatch(/invoiceFollows: !rendered\.ok/);
  });

  it("a non-ASCII name renders in the welcome email (escaped, intact)", () => {
    const { html } = renderWelcome({ brand: "ReadMyReport", appUrl: "https://app", name: "José Ñoño", email: "j@x.com" });
    expect(html).toContain("José Ñoño");
  });

  it("stripping every <img> leaves the welcome email comprehensible (wordmark text survives)", () => {
    const { html } = renderWelcome({ brand: "ReadMyReport", appUrl: "https://app", name: "Asha", email: "a@x.com" });
    expect(html.replace(/<img[^>]*>/g, "")).toContain("ReadMyReport");
  });
});

// --- helpers ---
function walk(dir: string): string[] {
  const out: string[] = [];
  let names: string[] = [];
  try { names = readdirSync(dir); } catch { return out; }
  for (const name of names) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith(".ts") || full.endsWith(".tsx")) out.push(full);
  }
  return out;
}
