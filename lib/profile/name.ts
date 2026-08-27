/**
 * lib/profile/name.ts — the user's display name is PII, so it is encrypted at
 * the field level (AES-256-GCM via lib/crypto/fields). It NEVER reaches the AI
 * (the frozen pii-strip allowlist constructs the AI context from enumerated
 * fields only — a name is not one of them).
 *
 * Reads are defensive: legacy rows may hold a plaintext name (pre-Session-B), so
 * we only decrypt values that are actually in the encrypted format.
 */
import { encrypt, decrypt, isEncrypted } from "@/lib/crypto/fields";

/** Encrypt a name for storage. Empty/whitespace → null (nothing to store). */
export function encryptName(name: string | null | undefined): string | null {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return null;
  return encrypt(trimmed);
}

/** Decrypt a stored name for display. Plaintext legacy values pass through. */
export function decryptName(stored: string | null | undefined): string {
  if (!stored) return "";
  if (!isEncrypted(stored)) return stored; // legacy plaintext
  try {
    return decrypt(stored);
  } catch {
    return "";
  }
}
