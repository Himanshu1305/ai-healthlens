/**
 * lib/pricing/currency-display.ts — the currency-visibility rules (pure).
 *
 * BUG 4/5: the pricing page rendered BOTH currencies visibly (a toggle for
 * everyone + an "≈ other currency" secondary line under each price). Both
 * currencies must stay in the HTML for cacheability (Session B decision #81 —
 * a static, country-independent page avoids the edge-cache currency trap), but
 * only ONE may be VISIBLE:
 *   - Everyone sees only the currency matching their detected country.
 *   - Only an admin/unlimited user sees the switcher to view the other.
 *   - The "≈ other" converted-amount line is removed for everyone.
 */
/** Plans that may switch the displayed currency (admin tooling). */
export function canSeeCurrencyToggle(plan: string | null | undefined): boolean {
  return plan === "admin" || plan === "unlimited";
}
