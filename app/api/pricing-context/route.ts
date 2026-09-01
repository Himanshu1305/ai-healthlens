import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { countryFromRequest, currencyForCountry } from "@/lib/region";
import { canSeeCurrencyToggle } from "@/lib/pricing/currency-display";
import { planAmountsForDisplay } from "@/lib/payments/plans";

/**
 * GET /api/pricing-context — the small dynamic endpoint the (static, cacheable)
 * pricing page calls to resolve the visitor's currency + the truthful remaining
 * founding-lifetime seats.
 *
 * CACHING (Session B, Phase 6.0): this MUST NOT be cached — it varies by
 * `cf-ipcountry`, and the seat count is live. The pricing PAGE stays static and
 * country-independent (both currencies are in its HTML); only this endpoint is
 * per-request. That is what prevents one visitor's country from setting the
 * currency for everyone.
 */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const country = countryFromRequest(req);
  const currency = currencyForCountry(country);

  // Admin/unlimited users get a currency switcher; everyone else sees only their
  // detected currency (BUG 4). Fails closed to false on any read error.
  let canToggleCurrency = false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const service = createServiceClient();
      const { data: profile } = await service
        .from("profiles")
        .select("plan")
        .eq("id", user.id)
        .maybeSingle();
      canToggleCurrency = canSeeCurrencyToggle(profile?.plan ?? null);
    }
  } catch {
    canToggleCurrency = false;
  }

  // Truthful seats or null — never a fabricated number.
  let seats: { cap: number; claimed: number; remaining: number } | null = null;
  try {
    const service = createServiceClient();
    const { data } = await service
      .from("lifetime_seats")
      .select("cap, claimed")
      .eq("id", "founding")
      .maybeSingle();
    if (data && typeof data.cap === "number" && typeof data.claimed === "number") {
      seats = {
        cap: data.cap,
        claimed: data.claimed,
        remaining: Math.max(0, data.cap - data.claimed),
      };
    }
  } catch {
    seats = null; // unreadable → the page shows the offer without a number
  }

  // Finding G: the displayed prices are computed HERE, server-side, from the same
  // founding/standard tables checkout charges from (planAmountsForDisplay →
  // amountFor's tables). Being per-request + no-store, this is correct on both
  // sides of the founding window and can never show a price checkout won't honour.
  const pricing = planAmountsForDisplay();

  return NextResponse.json(
    { country, currency, seats, canToggleCurrency, ...pricing },
    { headers: { "Cache-Control": "no-store" } },
  );
}
