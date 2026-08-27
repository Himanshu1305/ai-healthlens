/**
 * lib/auth/validate.ts — signup / password validation (pure, testable).
 * Used by the signup + reset-password server actions and their client forms.
 */
export const MIN_PASSWORD_LENGTH = 8;

export function isValidEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
}

export function isStrongPassword(password: string): boolean {
  return typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH;
}

export type ValidationError = "email" | "password" | "mismatch" | "name";
export type ValidationResult = { ok: true } | { ok: false; error: ValidationError };

/** A name is required at registration (PII, stored encrypted). */
export function isValidName(name: string | null | undefined): boolean {
  return (name ?? "").trim().length >= 1;
}

export function validateSignup(input: {
  email: string;
  password: string;
  confirm: string;
  name?: string;
}): ValidationResult {
  if (!isValidName(input.name)) return { ok: false, error: "name" };
  if (!isValidEmail(input.email)) return { ok: false, error: "email" };
  if (!isStrongPassword(input.password)) return { ok: false, error: "password" };
  if (input.password !== input.confirm) return { ok: false, error: "mismatch" };
  return { ok: true };
}

export function validatePasswordUpdate(input: {
  password: string;
  confirm: string;
}): ValidationResult {
  if (!isStrongPassword(input.password)) return { ok: false, error: "password" };
  if (input.password !== input.confirm) return { ok: false, error: "mismatch" };
  return { ok: true };
}
