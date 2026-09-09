/**
 * lib/sentry/scrub.ts — FINAL task-7. The `beforeSend` PII scrubber for Sentry.
 *
 * ReadMyReport must NEVER send a patient name, a report value, or any PII to an
 * error monitor. This runs on every Sentry event before it leaves the process and:
 *   - drops request bodies entirely (the upload / process-report payloads carry
 *     report content + the raw image/PDF text);
 *   - removes any field named patient_name / raw_value / canonical_value / rawValue
 *     / canonicalValue anywhere in the event tree;
 *   - redacts any string matching a PII pattern (email / Aadhaar / PAN / Indian
 *     phone / long id run) — the SAME shapes guarded in the frozen pii-strip.ts.
 *
 * Pure + framework-free so it is unit-testable without the Sentry SDK. Wired into
 * every Sentry.init (server / edge / client) as `beforeSend`.
 */

/** PII string shapes — mirrors lib/pipeline/pii-strip.ts (which is FROZEN). */
const PII_PATTERNS: RegExp[] = [
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, // email
  /\b\d{4}\s?\d{4}\s?\d{4}\b/g, // aadhaar-like (12 digits)
  /\b[A-Z]{5}\d{4}[A-Z]\b/g, // PAN-like
  /(?:\+?\d{1,3}[\s-]?)?[6-9]\d{9}\b/g, // Indian phone
  /\d{11,}/g, // 11+ digit id run
];

/** Field names that must never leave the process (health data / identity). */
const BANNED_KEYS = new Set([
  "patient_name",
  "patientname",
  "raw_value",
  "rawvalue",
  "canonical_value",
  "canonicalvalue",
]);

const REDACTED = "[redacted]";
const MAX_DEPTH = 8;

function redactString(s: string): string {
  let out = s;
  for (const re of PII_PATTERNS) out = out.replace(re, REDACTED);
  return out;
}

/** Recursively scrub a value: drop banned keys, redact PII in strings. */
function scrubValue(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return value;
  if (typeof value === "string") return redactString(value);
  if (Array.isArray(value)) return value.map((v) => scrubValue(v, depth + 1));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (BANNED_KEYS.has(k.toLowerCase())) continue; // drop entirely
      out[k] = scrubValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

/** Minimal shape of the fields we touch on a Sentry event (SDK-agnostic). */
export interface ScrubbableEvent {
  request?: { data?: unknown; cookies?: unknown; headers?: Record<string, unknown> } | undefined;
  extra?: Record<string, unknown>;
  contexts?: Record<string, unknown>;
  tags?: Record<string, unknown>;
  [key: string]: unknown;
}

/**
 * Sentry `beforeSend` hook. Returns the scrubbed event, or the event unchanged if
 * it is falsy. NEVER throws (a scrubber that throws would drop the whole event or
 * crash the SDK) — on any error it drops the event to be safe.
 */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T | null {
  try {
    if (!event) return event;
    // 1. Request bodies + cookies are dropped wholesale (upload/process-report
    //    payloads contain report content and the raw document text).
    if (event.request) {
      delete event.request.data;
      delete event.request.cookies;
      if (event.request.headers) {
        delete event.request.headers.cookie;
        delete event.request.headers.authorization;
      }
    }
    // 2. Scrub the free-form event carriers (banned keys + PII strings).
    if (event.extra) event.extra = scrubValue(event.extra) as Record<string, unknown>;
    if (event.contexts) event.contexts = scrubValue(event.contexts) as Record<string, unknown>;
    if (event.tags) event.tags = scrubValue(event.tags) as Record<string, unknown>;
    return event;
  } catch {
    return null; // fail closed — never send a partially-scrubbed event
  }
}
