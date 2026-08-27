/**
 * lib/payments/crypto.ts — Razorpay HMAC-SHA256 signature verification via the
 * Web Crypto API (works on the Cloudflare Workers runtime; no Node crypto).
 *
 * PORTED FROM THE BORNCLOCK AUDIT (proven): verification uses subtle.importKey +
 * subtle.verify (constant-time), and MALFORMED input returns a clean `false`
 * (→ 403) rather than throwing (→ 500). The server verifies every signature
 * before it grants anything — M-2 (the server decides, always).
 *
 * Signature messages (exact — do not reorder the fields):
 *   - Subscription callback: `${razorpay_payment_id}|${razorpay_subscription_id}`
 *   - Order callback:        `${razorpay_order_id}|${razorpay_payment_id}`
 *   - Webhook: the RAW request body, signed with the webhook secret.
 */

const encoder = new TextEncoder();

/** Parse a hex string to bytes. Returns null on any malformed input (never throws). */
export function hexToBytes(hex: string): Uint8Array | null {
  if (typeof hex !== "string") return null;
  const s = hex.trim();
  if (s.length === 0 || s.length % 2 !== 0) return null;
  if (!/^[0-9a-fA-F]+$/.test(s)) return null;
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

/** Bytes → lowercase hex. */
export function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (const b of bytes) out += b.toString(16).padStart(2, "0");
  return out;
}

async function importKey(secret: string, usage: KeyUsage): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

/**
 * Verify an HMAC-SHA256 signature (hex). Malformed hex or any error returns
 * `false` — NEVER throws. `message` is the raw bytes that were signed.
 */
export async function verifyHmacSha256(
  secret: string,
  message: Uint8Array,
  sigHex: string,
): Promise<boolean> {
  try {
    if (!secret) return false;
    const sig = hexToBytes(sigHex);
    if (!sig) return false;
    const key = await importKey(secret, "verify");
    return await crypto.subtle.verify("HMAC", key, sig as BufferSource, message as BufferSource);
  } catch {
    return false;
  }
}

/** Sign a message (raw bytes) with HMAC-SHA256, returning lowercase hex. */
export async function signHmacSha256(secret: string, message: Uint8Array): Promise<string> {
  const key = await importKey(secret, "sign");
  const sig = await crypto.subtle.sign("HMAC", key, message as BufferSource);
  return bytesToHex(new Uint8Array(sig));
}

/** Convenience: verify a signature over a UTF-8 string message. */
export function verifyHmacHex(secret: string, message: string, sigHex: string): Promise<boolean> {
  return verifyHmacSha256(secret, encoder.encode(message), sigHex);
}

/** Convenience: sign a UTF-8 string message. */
export function signHmacHex(secret: string, message: string): Promise<string> {
  return signHmacSha256(secret, encoder.encode(message));
}

/** The signed message for a subscription callback. */
export function subscriptionMessage(paymentId: string, subscriptionId: string): string {
  return `${paymentId}|${subscriptionId}`;
}

/** The signed message for a one-time order callback. */
export function orderMessage(orderId: string, paymentId: string): string {
  return `${orderId}|${paymentId}`;
}
