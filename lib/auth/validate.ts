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

export type ValidationError = "email" | "password" | "mismatch";
export type ValidationResult = { ok: true } | { ok: false; error: ValidationError };

export function validateSignup(input: {
  email: string;
  password: string;
  confirm: string;
}): ValidationResult {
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
