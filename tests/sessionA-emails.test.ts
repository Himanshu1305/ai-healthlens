/**
 * tests/sessionA-emails.test.ts — Session A, Phase 7.
 *
 * Each payment/subscription email renders, has EXACTLY ONE live caller (BornClock
 * bug #7 — no dead email code), carries no medical claim and no urgency/guilt
 * language, and every send is non-fatal.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { render as proWelcome } from "@/lib/email/templates/pro-welcome";
import { render as subRenewal } from "@/lib/email/templates/subscription-renewal";
import { render as subActivated } from "@/lib/email/templates/subscription-activated";
import { render as subCancelled } from "@/lib/email/templates/subscription-cancelled";
import { render as subHalted } from "@/lib/email/templates/subscription-halted";
import { send } from "@/lib/email/send";

const REPO = join(__dirname, "..");

function sourceFiles(dirs: string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir)) {
      if (e === "node_modules" || e === ".next" || e === ".open-next") continue;
      const p = join(dir, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith(".ts") || p.endsWith(".tsx")) out.push(p);
    }
  };
  for (const d of dirs) walk(join(REPO, d));
  return out;
}

/** Count non-template source files that import a given template module. */
function callerCount(templateName: string): number {
  const spec = `templates/${templateName}`;
  const files = sourceFiles(["app", "lib", "components", "scripts"]);
  return files.filter((f) => {
    if (f.endsWith(`templates/${templateName}.ts`)) return false; // the template itself
    return readFileSync(f, "utf8").includes(spec);
  }).length;
}

const EMAILS = {
  "pro-welcome": proWelcome({
    brand: "ReadMyReport",
    appUrl: "https://readmyreport.com",
    name: "Asha",
    email: "asha@example.com",
    productLabel: "ReadMyReport Pro",
    invoiceNo: "RMR/26-27/0001",
  }),
  "subscription-renewal": subRenewal({
    brand: "ReadMyReport",
    appUrl: "https://readmyreport.com",
    name: "Asha",
    email: "asha@example.com",
    invoiceNo: "RMR/26-27/0009",
  }),
  "subscription-activated": subActivated({ brand: "ReadMyReport", appUrl: "https://readmyreport.com", name: "Asha" }),
  "subscription-cancelled": subCancelled({
    brand: "ReadMyReport",
    appUrl: "https://readmyreport.com",
    name: "Asha",
    endsOnLabel: "27/09/2026",
  }),
  "subscription-halted": subHalted({ brand: "ReadMyReport", appUrl: "https://readmyreport.com", name: "Asha" }),
};

describe("sessionA emails — render", () => {
  it("pro welcome states the invoice number and that it is attached", () => {
    const e = EMAILS["pro-welcome"];
    expect(e.subject).toContain("Welcome to Pro");
    expect(e.html).toContain("RMR/26-27/0001");
    expect(e.html).toContain("attached");
  });

  it("pro welcome says the invoice will follow when the PDF failed", () => {
    const e = proWelcome({
      brand: "ReadMyReport",
      appUrl: "https://readmyreport.com",
      productLabel: "ReadMyReport Pro",
      invoiceNo: "RMR/26-27/0002",
      invoiceFollows: true,
    });
    expect(e.html).toContain("will follow");
    expect(e.html).not.toContain("attached as a PDF");
  });

  it("renewal states the invoice number and does NOT re-sell Pro features", () => {
    const e = EMAILS["subscription-renewal"];
    expect(e.subject).toContain("renewal");
    expect(e.html).toContain("RMR/26-27/0009");
    expect(e.html).toContain("attached");
    // Renewal must not re-list Pro benefits the subscriber already has.
    expect(e.html).not.toContain("Family profiles");
    expect(e.html).not.toContain("Unlimited reports");
  });

  it("each subscription email renders with a subject and body", () => {
    for (const key of ["subscription-activated", "subscription-cancelled", "subscription-halted"] as const) {
      expect(EMAILS[key].subject.length).toBeGreaterThan(0);
      expect(EMAILS[key].html).toContain("ReadMyReport");
    }
    expect(EMAILS["subscription-cancelled"].html).toContain("27/09/2026");
    expect(EMAILS["subscription-halted"].html).toContain("/settings/billing");
  });
});

describe("sessionA emails — one live caller each (no dead email code)", () => {
  it("every template is imported by exactly one non-template source file", () => {
    expect(callerCount("pro-welcome")).toBe(1);
    expect(callerCount("subscription-renewal")).toBe(1);
    expect(callerCount("subscription-activated")).toBe(1);
    expect(callerCount("subscription-cancelled")).toBe(1);
    expect(callerCount("subscription-halted")).toBe(1);
  });
});

describe("sessionA emails — safe language", () => {
  const MEDICAL = /\b(diagnos|cure|prescrib|prescription|treat this|medication|dosage)\b/i;
  const URGENCY = /\b(act now|hurry|last chance|don'?t miss|limited time|before it'?s too late|urgent|expires soon)\b/i;
  const GUILT = /\b(sad to see you go|sorry to see you go|we'?ll miss you|are you sure you want to leave)\b/i;

  it("no email contains a medical claim", () => {
    for (const [name, e] of Object.entries(EMAILS)) {
      expect(MEDICAL.test(e.html), `${name} medical`).toBe(false);
    }
  });

  it("no email uses urgency or guilt language", () => {
    for (const [name, e] of Object.entries(EMAILS)) {
      expect(URGENCY.test(e.html), `${name} urgency`).toBe(false);
      expect(GUILT.test(e.html), `${name} guilt`).toBe(false);
    }
  });
});

describe("sessionA emails — non-fatal send", () => {
  it("send() returns a result and never throws when the API key is absent", async () => {
    const saved = process.env.RESEND_API_KEY;
    delete process.env.RESEND_API_KEY;
    try {
      const r = await send({ to: "a@example.com", subject: "s", html: "<p>x</p>", template: "pro-welcome" });
      expect(r.success).toBe(false);
    } finally {
      if (saved !== undefined) process.env.RESEND_API_KEY = saved;
    }
  });
});
