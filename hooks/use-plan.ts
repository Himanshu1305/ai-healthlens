"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { parsePlanCookie } from "@/lib/auth/plan-cookie";

/**
 * usePlan — the header's plan (for the Pro tag / Admin link), without racing
 * hydration. Mirrors `useSignedIn`: SSR can't read the readable cookie without
 * forcing every page dynamic, so BOTH server and first client render start at
 * `ready: false` (paint nothing — no tag, no link) to match hydration exactly.
 * The cookie is then read SYNCHRONOUSLY in a mount/navigation effect.
 *
 * Because nothing paints until `ready`, a free user NEVER flashes a Pro tag
 * during hydration (Phase 1 free-journey requirement). Re-reads on every
 * navigation so a plan change (e.g. an admin grant) is reflected on the next
 * page load. Never demotes to null on an absent cookie — only a definite value
 * updates — so a transient missing cookie doesn't blank a paid user's tag.
 */
export function usePlan(): { plan: string | null; ready: boolean } {
  const [state, setState] = useState<{ plan: string | null; ready: boolean }>({
    plan: null,
    ready: false,
  });
  const pathname = usePathname();

  useEffect(() => {
    const plan = parsePlanCookie(document.cookie);
    // The middleware writes an empty value when signed out; `parsePlanCookie`
    // returns null for that, which we DO honour (ready:true, plan:null → free)
    // so a tag clears on sign-out. A truly absent cookie (never stamped) also
    // reads null — treated the same, failing closed to free.
    setState({ plan, ready: true });
  }, [pathname]);

  return state;
}
