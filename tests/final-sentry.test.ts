/**
 * tests/final-sentry.test.ts — FINAL task-7. The Sentry PII scrubber strips report
 * content + identity before any event leaves the process, and the init configs are
 * DSN-guarded (inert until the founder adds the DSN) with beforeSend wired.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { scrubEvent } from "@/lib/sentry/scrub";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");

describe("FINAL task-7 — Sentry PII scrubber", () => {
  it("drops request bodies, cookies, and the auth header", () => {
    const ev = scrubEvent({
      request: {
        data: { rawText: "MRN 12345 Ramesh Kumar TSH <0.005" },
        cookies: "sb-access-token=secret",
        headers: { cookie: "x", authorization: "Bearer y", "user-agent": "ok" },
      },
    })!;
    expect(ev.request?.data).toBeUndefined();
    expect(ev.request?.cookies).toBeUndefined();
    expect(ev.request?.headers?.cookie).toBeUndefined();
    expect(ev.request?.headers?.authorization).toBeUndefined();
    expect(ev.request?.headers?.["user-agent"]).toBe("ok");
  });

  it("removes patient_name / raw_value / canonical_value keys anywhere in the tree", () => {
    const ev = scrubEvent({
      extra: {
        patient_name: "Ramesh Kumar",
        raw_value: "<0.005",
        canonical_value: 0.005,
        nested: { rawValue: "13.5", canonicalValue: 13.5, keep: "ok" },
      },
    })!;
    const extra = ev.extra as Record<string, unknown>;
    expect(extra.patient_name).toBeUndefined();
    expect(extra.raw_value).toBeUndefined();
    expect(extra.canonical_value).toBeUndefined();
    const nested = extra.nested as Record<string, unknown>;
    expect(nested.rawValue).toBeUndefined();
    expect(nested.canonicalValue).toBeUndefined();
    expect(nested.keep).toBe("ok");
  });

  it("redacts email / Aadhaar / PAN / phone / long id strings in extra", () => {
    const ev = scrubEvent({
      extra: {
        a: "contact me at ramesh@example.com please",
        b: "Aadhaar 1234 5678 9012",
        c: "PAN ABCDE1234F",
        d: "call +91 9876543210 now",
        e: "id 123456789012345",
      },
    })!;
    const x = ev.extra as Record<string, string>;
    expect(x.a).not.toContain("ramesh@example.com");
    expect(x.b).not.toContain("1234 5678 9012");
    expect(x.c).not.toContain("ABCDE1234F");
    expect(x.d).not.toContain("9876543210");
    expect(x.e).not.toContain("123456789012345");
    for (const v of Object.values(x)) expect(v).toContain("[redacted]");
  });

  it("leaves a benign event untouched and never throws", () => {
    const ev = scrubEvent({ tags: { route: "/results", plan: "pro" } })!;
    expect((ev.tags as Record<string, string>).route).toBe("/results");
  });
});

describe("FINAL task-7 — Sentry init scaffolding", () => {
  for (const f of ["sentry.server.config.ts", "sentry.edge.config.ts", "sentry.client.config.ts"]) {
    it(`${f} is DSN-guarded and wires the PII beforeSend`, () => {
      const src = read(f);
      expect(src).toMatch(/if \(process\.env\.NEXT_PUBLIC_SENTRY_DSN\)/);
      expect(src).toMatch(/dsn:\s*process\.env\.NEXT_PUBLIC_SENTRY_DSN/);
      expect(src).toMatch(/beforeSend:.*scrubEvent/);
      expect(src).toMatch(/sendDefaultPii:\s*false/);
    });
  }

  it("instrumentation only loads Sentry when a DSN is set", () => {
    const src = read("instrumentation.ts");
    expect(src).toMatch(/if \(!process\.env\.NEXT_PUBLIC_SENTRY_DSN\) return/);
    expect(src).toMatch(/sentry\.server\.config/);
    expect(src).toMatch(/sentry\.edge\.config/);
  });
});
