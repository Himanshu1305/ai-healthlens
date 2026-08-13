/**
 * lib/crypto/fields.ts — AES-256-GCM field encryption for sensitive DB columns.
 *
 * Sensitive health values (e.g. report_parameters.raw_value,
 * family_members.known_conditions) are encrypted before being written to the
 * database and decrypted by the server on read. This underpins the
 * "encrypted inside our database" trust claim.
 *
 * The key is a 32-byte hex string from FIELD_ENCRYPTION_KEY.
 * Each encrypted value is stored as:
 *   `v1:<iv_hex>:<tag_hex>:<ciphertext_hex>`
 * The `v1` version prefix (key_version) is stored alongside the ciphertext so
 * keys can be rotated later without re-encrypting everything at once.
 *
 * Pure functions — no I/O, no database calls. NEVER log the key or any
 * plaintext / decrypted value (may contain health data).
 */
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const VERSION = "v1";
const ALGO = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function getKey(): Buffer {
  const hex = process.env.FIELD_ENCRYPTION_KEY;
  if (!hex) {
    throw new Error(
      "FIELD_ENCRYPTION_KEY is required — see .dev.vars.example",
    );
  }
  const key = Buffer.from(hex, "hex");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      "FIELD_ENCRYPTION_KEY must be a 32-byte hex string (64 hex chars)",
    );
  }
  return key;
}

/** Encrypt a string → `v1:<iv>:<tag>:<ciphertext>` (all hex). Random IV. */
export function encrypt(plaintext: string): string {
  const key = getKey();
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(String(plaintext), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${iv.toString("hex")}:${tag.toString("hex")}:${ciphertext.toString("hex")}`;
}

/** Decrypt a `v1:…` composite. Throws on tampered / malformed input. */
export function decrypt(ciphertext: string): string {
  const key = getKey();
  if (typeof ciphertext !== "string" || !ciphertext.startsWith(`${VERSION}:`)) {
    throw new Error("Invalid ciphertext: missing version prefix");
  }
  const parts = ciphertext.split(":");
  if (parts.length !== 4) {
    throw new Error("Invalid ciphertext: malformed format");
  }
  const [, ivHex, tagHex, dataHex] = parts;
  const iv = Buffer.from(ivHex, "hex");
  const tag = Buffer.from(tagHex, "hex");
  const data = Buffer.from(dataHex, "hex");
  if (iv.length !== IV_BYTES) {
    throw new Error("Invalid ciphertext: bad IV length");
  }
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  // .final() throws if the auth tag does not match (tampered ciphertext).
  const plaintext = Buffer.concat([decipher.update(data), decipher.final()]);
  return plaintext.toString("utf8");
}

/** Encrypt a number by encrypting its string form. */
export function encryptNumber(value: number): string {
  return encrypt(value.toString());
}

/** Decrypt a number encrypted with encryptNumber. */
export function decryptNumber(ciphertext: string): number {
  return Number.parseFloat(decrypt(ciphertext));
}

/** True if the value looks like our encrypted composite (starts with `v1:`). */
export function isEncrypted(value: string): boolean {
  return typeof value === "string" && value.startsWith(`${VERSION}:`);
}
