/**
 * FIXES4 Phase 2 — the three missing emails (findings B, C, D, E).
 *
 * B: the Pro email attaches a REAL PDF, never HTML-as-PDF.
 * C: the welcome email is sent once per user (idempotent), no longer gated on the
 *    `!profileExists` timing race that silently skipped it.
 * D: the cancellation email is sent BY US from the cancel route, idempotently.
 * E: the logo + wordmark sit INLINE (table layout), not stacked.
 * Plus: every template has exactly one live caller; an email failure never
 * changes the grant.
 */
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { describe, it, expect, vi } from "vitest";
import { baseTemplate } from "@/lib/email/base";
import { render as renderWelcome } from "@/lib/email/templates/welcome";
import { handleVerifyPayment, type GrantResult } from "@/lib/payments/verify-handler";
import { signedSubscriptionCallback, fakeRzp, TEST_KEY_SECRET } from "@/tests/fixtures/payments";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("FIXES4 P2 (E): logo + wordmark render INLINE, not stacked", () => {
  const html = baseTemplate({ preheader: "x", bodyHtml: "<p>hi</p>", brandName: "ReadMyReport", appUrl: "https://app" });

  it("uses a table lockup (flexbox is unsupported in email clients)", () => {
    expect(html).toMatch(/<table[^>]*role="presentation"/);
    // The logo cell and the wordmark cell sit in ONE row.
    expect(html).toMatch(/<td[^>]*>\s*<img[^>]*logo-email\.png[\s\S]*?<\/td>\s*<td[^>]*>\s*<h1/);
  });

  it("the wordmark <h1> carries the name and the logo keeps a meaningful alt (B6)", () => {
    expect(html).toMatch(/<img[^>]*logo-email\.png[^>]*alt="ReadMyReport"/);
    expect(html).toMatch(/<h1[^>]*>ReadMyReport<\/h1>/);
    // The old stacked block image (margin below, above the h1) is gone.
    expect(html).not.toMatch(/logo-email\.png"[^>]*margin:0 0 8px/);
  });
});

describe("FIXES4 P2 (C): welcome is sent once per user, not gated on !profileExists", () => {
  // FIXES6 moved the marker logic into lib/email/welcome.ts (ensureWelcomeSent),
  // triggered from BOTH the callback and the login action. The at-most-once
  // guard on the append-only welcome_email marker still holds — it just lives in
  // the shared sender now, not inline in the callback.
  const cb = read("app/auth/callback/route.ts");
  const wc = read("lib/email/welcome.ts");
  it("guards on an append-only welcome_email marker, not the profile-exists race", () => {
    expect(wc).toContain('action: "welcome_email"');
    expect(cb).not.toMatch(/!profileExists && userEmail\) \{\s*fireWelcomeEmail/);
    // Fires only when not already recorded.
    expect(wc).toMatch(/if \(already && already\.length\)/);
  });
});

describe("FIXES4 P2 (D): cancellation email sent by us, idempotently", () => {
  it("the cancel route sends our cancellation email (not only the webhook)", () => {
    const route = read("app/api/subscription/cancel/route.ts");
    expect(route).toContain("notifySubscriptionCancelled");
  });
  it("notify is idempotent (guarded on an audit_log marker) so it never double-sends", () => {
    const notify = read("lib/payments/notify.ts");
    expect(notify).toContain('action: "email_subscription_cancelled"');
    expect(notify).toMatch(/if \(already && already\.length\) return/);
  });
});

describe("FIXES4 P2 (B): the Pro email attaches a REAL PDF, never HTML", () => {
  it("deliver attaches bytes ONLY when the render succeeded; else the email says it follows", () => {
    const deliver = read("lib/invoices/deliver.ts");
    expect(deliver).toMatch(/rendered\.ok\s*\?\s*\[\{ filename: invoiceFilename/);
    expect(deliver).toMatch(/invoiceFollows: !rendered\.ok/);
    // The render layer verifies the output IS a real PDF (the %-magic byte) and
    // returns a typed error otherwise — no HTML masquerading as a PDF. FIXES5: the
    // invoice now renders in-runtime with pdf-lib (no Browser Rendering), so there
    // is no HTML path at all, and the magic-byte guard still holds.
    const render = read("lib/invoices/render.ts");
    expect(render).toMatch(/0x25|invoice_render_not_a_pdf/);
    expect(render).toContain("pdf-lib"); // in-runtime, not a browser service
  });
});

describe("FIXES4 P2: every template has exactly one live caller; orphans removed", () => {
  it("plan-cancelled and plan-upgraded (orphans) no longer exist", () => {
    expect(existsSync(join(root, "lib/email/templates/plan-cancelled.ts"))).toBe(false);
    expect(existsSync(join(root, "lib/email/templates/plan-upgraded.ts"))).toBe(false);
  });

  it("each directly-invoked lifecycle template has exactly one caller", () => {
    // (template path fragment → the single module that renders + sends it)
    const direct: Record<string, string> = {
      "templates/pro-welcome": "lib/invoices/deliver.ts",
      "templates/subscription-renewal": "lib/invoices/deliver.ts",
      "templates/subscription-cancelled": "lib/payments/notify.ts",
      "templates/subscription-halted": "lib/payments/notify.ts",
    };
    function callers(fragment: string): string[] {
      const out: string[] = [];
      for (const dir of ["app", "lib"]) {
        walk(join(root, dir)).forEach((f) => {
          if (f.includes(`${join("email", "templates")}`)) return; // skip the template itself
          if (readFileSync(f, "utf8").includes(fragment)) out.push(f);
        });
      }
      return out;
    }
    for (const [fragment, expected] of Object.entries(direct)) {
      const found = callers(fragment).map((f) => f.replace(root, "").replace(/^\//, ""));
      expect(found, `${fragment} callers`).toHaveLength(1);
      expect(found[0]).toBe(expected);
    }
  });
});

describe("FIXES4 P2 negative: an email failure never changes the grant", () => {
  it("handleVerifyPayment still returns granted:true when deliver throws", async () => {
    const cb = await signedSubscriptionCallback("pay_x", "sub_x");
    const rzp = fakeRzp({
      fetchPaymentResult: { amount: 19900, currency: "INR", status: "captured" },
      fetchSubscriptionResult: { status: "active", notes: { userId: "u", tax_mode: "IGST", product: "subscription" } },
    });
    const grant = vi.fn(async (): Promise<GrantResult> => ({
      alreadyProcessed: false,
      invoiceNo: "RMR/26-27/0003",
      lifetimeCapped: false,
    }));
    const deliver = vi.fn(async () => {
      throw new Error("PDF service down");
    });
    const res = await handleVerifyPayment(
      { product: "subscription", ...cb },
      { keySecret: TEST_KEY_SECRET, rzp, grant, fxRate: async () => ({ rate: 83, isFallback: false, source: "t", asOf: null }), deliver },
    );
    expect(res.status).toBe(200);
    expect(res.json.granted).toBe(true); // the grant survives an email/PDF failure
  });
});

describe("FIXES4 P2 edge", () => {
  it("stripping every <img> leaves the email comprehensible (name still present as text)", () => {
    const { html } = renderWelcome({ brand: "ReadMyReport", appUrl: "https://app", name: "Asha", email: "a@x.com" });
    const noImg = html.replace(/<img[^>]*>/g, "");
    expect(noImg).toContain("ReadMyReport"); // the <h1> wordmark, not the logo image
  });

  it("a non-ASCII name renders (escaped, intact)", () => {
    const { subject } = renderWelcome({ brand: "ReadMyReport", appUrl: "https://app", name: "José Ñoño", email: "j@x.com" });
    expect(subject).toContain("José Ñoño"); // OVERNIGHT copy: the name is in the subject
  });
});

// --- helpers ---
function walk(dir: string): string[] {
  const out: string[] = [];
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of names) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (full.endsWith(".ts") || full.endsWith(".tsx")) out.push(full);
  }
  return out;
}
