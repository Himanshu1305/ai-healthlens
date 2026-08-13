/**
 * lib/auth/callback.ts — pure decision logic for the OAuth/magic-link callback.
 * Kept separate from the route handler so it is fully unit-testable.
 */
import { sanitizeNext } from "./redirect";

export interface CallbackDecisionInput {
  code: string | null;
  next: string | null;
  exchangeOk: boolean;
  profileExists: boolean;
}

/** Returns the path to redirect to after the auth callback runs its I/O. */
export function decideCallbackRedirect(input: CallbackDecisionInput): string {
  const safeNext = sanitizeNext(input.next); // defaults to /dashboard
  if (!input.code) return "/login?error=auth_failed";
  if (!input.exchangeOk) return "/login?error=auth_failed";
  if (!input.profileExists) {
    return `/consent?next=${encodeURIComponent(safeNext)}`;
  }
  return safeNext;
}
