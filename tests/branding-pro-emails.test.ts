import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { render as proWelcome } from "@/lib/email/templates/pro-welcome";
import { render as renewal } from "@/lib/email/templates/subscription-renewal";
import { invoiceFilename } from "@/lib/invoices/render";
import { send } from "@/lib/email/send";
import { brand } from "@/lib/brand";

/**
 * Phase 4 (branding) — the Pro welcome email (first payment, invoice attached)
 * and the shorter renewal email (invoice attached, no feature re-sell). Copy is
 * final (B3). Reuses Session A's invoice pipeline; an email failure never
 * changes the grant or the payment (proven behaviourally in
 * tests/sessionA-verify.test.ts "an email/PDF failure leaves the plan granted").
 */
const ROOT = process.cwd();
const APP = "https://readmyreport.com";

function sourceFiles(dirs: string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir)) {
      if (["node_modules", ".next", ".open-next", ".git"].includes(e)) continue;
      const p = join(dir, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".ts") || p.endsWith(".tsx")) out.push(p);
    }
  };
  for (const d of dirs) walk(join(ROOT, d));
  return out;
}

function callerCount(templateName: string): number {
  const spec = `templates/${templateName}`;
  return sourceFiles(["app", "lib", "components", "scripts"]).filter((f) => {
    if (f.endsWith(`templates/${templateName}.ts`)) return false;
    return readFileSync(f, "utf8").includes(spec);
  }).length;
}

const pro = proWelcome({
  brand: brand.name,
  appUrl: APP,
  name: "Asha",
  email: "asha@example.com",
  productLabel: "ReadMyReport Pro",
  invoiceNo: "RMR/26-27/0001",
});
const ren = renewal({
  brand: brand.name,
  appUrl: APP,
  name: "Asha",
  email: "asha@example.com",
  invoiceNo: "RMR/26-27/0042",
});

describe("pro & renewal emails — positive", () => {
  it("the Pro template renders with the invoice number interpolated", () => {
    expect(pro.subject).toBe("Welcome to Pro, Asha 🎉");
    expect(pro.html).toContain("RMR/26-27/0001");
    expect(pro.html).toContain("attached as a PDF");
    expect(pro.html).toContain("Family profiles"); // it DOES list Pro benefits
  });

  it("the renewal template renders with the invoice number", () => {
    expect(ren.subject).toBe("Your ReadMyReport renewal — invoice RMR/26-27/0042");
    expect(ren.html).toContain("RMR/26-27/0042");
    expect(ren.html).toContain("attached");
  });

  it("each template has exactly one caller (deliverPaymentInvoice)", () => {
    expect(callerCount("pro-welcome")).toBe(1);
    expect(callerCount("subscription-renewal")).toBe(1);
  });
});

describe("pro & renewal emails — negative (critical)", () => {
  it("an email send failure never throws into the payment/grant path", async () => {
    // send() returns a result and never rejects — so the fire-and-forget
    // deliver in verify-handler/webhook can never fail the payment. The grant
    // survival itself is proven in sessionA-verify.test.ts.
    const saved = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const r = await send({ to: "a@example.com", subject: "s", html: pro.html, template: "pro-welcome" });
      expect(r.success).toBe(false);
    } finally {
      if (saved !== undefined) process.env.RESEND_API_KEY = saved;
    }

    // Structural guard: deliver is fire-and-forget AFTER the grant.
    const verify = readFileSync(join(ROOT, "lib/payments/verify-handler.ts"), "utf8");
    expect(verify).toMatch(/const result = await deps\.grant\(grantInput\);[\s\S]*deps\.deliver/);
    expect(verify).toMatch(/try\s*\{[\s\S]*deps\.deliver\([\s\S]*catch/);
    const webhook = readFileSync(join(ROOT, "app/api/razorpay-webhook/route.ts"), "utf8");
    expect(webhook).toMatch(/try\s*\{[\s\S]*deliverPaymentInvoice[\s\S]*catch/);
  });

  it("the renewal email does not re-list Pro features", () => {
    for (const feature of [
      "Family profiles",
      "Unlimited reports",
      "Retest reminders",
      "A reading of your whole report",
    ]) {
      expect(ren.html, `renewal re-sells: ${feature}`).not.toContain(feature);
    }
  });

  it("no orphaned template exists — every template in the directory has a caller", () => {
    const dir = join(ROOT, "lib/email/templates");
    const orphans = readdirSync(dir)
      .filter((f) => f.endsWith(".ts"))
      .map((f) => f.replace(/\.ts$/, ""))
      .filter((name) => callerCount(name) < 1);
    expect(orphans, `orphaned templates: ${orphans.join(", ")}`).toEqual([]);
  });

  it("the invoice attachment is a real PDF, never HTML named as one", () => {
    // The filename ends in .pdf and deliver only attaches the rendered PDF bytes
    // when the render succeeded — otherwise no attachment + "will follow".
    expect(invoiceFilename("RMR/26-27/0001")).toMatch(/\.pdf$/);
    const deliver = readFileSync(join(ROOT, "lib/invoices/deliver.ts"), "utf8");
    expect(deliver).toMatch(/rendered\.ok\s*\n?\s*\?\s*\[\{ filename: invoiceFilename/);
    expect(deliver).toMatch(/content: rendered\.bytes/);
    expect(deliver).toMatch(/:\s*undefined/); // no attachment when the PDF failed
  });
});

describe("pro & renewal emails — edge", () => {
  it("an invoice number at a series boundary renders correctly", () => {
    const e = proWelcome({
      brand: brand.name,
      appUrl: APP,
      name: "Asha",
      email: "a@example.com",
      productLabel: "ReadMyReport Pro",
      invoiceNo: "RMR/26-27/9999",
    });
    expect(e.html).toContain("RMR/26-27/9999");
  });

  it("a payment where the invoice failed says it will follow rather than failing", () => {
    const e = proWelcome({
      brand: brand.name,
      appUrl: APP,
      name: "Asha",
      email: "a@example.com",
      productLabel: "ReadMyReport Pro",
      invoiceNo: "RMR/26-27/0003",
      invoiceFollows: true,
    });
    expect(e.html).toContain("will follow");
    expect(e.html).not.toContain("attached as a PDF");
    const r = renewal({
      brand: brand.name,
      appUrl: APP,
      name: "Asha",
      email: "a@example.com",
      invoiceNo: "RMR/26-27/0044",
      invoiceFollows: true,
    });
    expect(r.html).toContain("will follow");
  });

  it("a name with non-ASCII characters renders", () => {
    const e = proWelcome({
      brand: brand.name,
      appUrl: APP,
      name: "José 张",
      email: "j@example.com",
      productLabel: "ReadMyReport Pro",
      invoiceNo: "RMR/26-27/0005",
    });
    expect(e.subject).toContain("José 张");
    expect(e.html).toContain("Welcome to Pro, José 张.");
  });

  it("a lifetime purchase renders a graceful welcome (not literally 'Pro')", () => {
    const e = proWelcome({
      brand: brand.name,
      appUrl: APP,
      name: "Asha",
      email: "a@example.com",
      productLabel: "ReadMyReport Founding Lifetime",
      invoiceNo: "RMR/26-27/0006",
    });
    expect(e.subject).toBe("Welcome to ReadMyReport, Asha 🎉");
  });
});
