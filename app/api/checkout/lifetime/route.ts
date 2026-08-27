import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createRazorpayClient, razorpayEnvFromProcess } from "@/lib/payments/razorpay";
import {
  buildLifetimeCheckout,
  type PersistedRegion,
} from "@/lib/payments/checkout-handlers";

/**
 * POST /api/checkout/lifetime — create a one-time Razorpay Order for the founding
 * lifetime seat. Checks the lifetime_seats cap BEFORE creating the order and
 * returns a clean sold-out response when exhausted. The seat is only CLAIMED on
 * verified payment (Phase 4), never here.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const env = razorpayEnvFromProcess();
  if (!user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }
  if (!env.keyId || !env.keySecret) {
    return NextResponse.json({ error: "payments_unconfigured" }, { status: 503 });
  }

  const service = createServiceClient();
  try {
    const result = await buildLifetimeCheckout(user.id, body as Record<string, unknown>, {
      keyId: env.keyId,
      rzp: createRazorpayClient(env),
      persistRegion: async (region: PersistedRegion) => {
        await service.from("profiles").update(region).eq("id", user.id);
      },
      readSeats: async () => {
        const { data } = await service
          .from("lifetime_seats")
          .select("claimed, cap")
          .eq("id", "founding")
          .maybeSingle();
        return data ? { claimed: data.claimed as number, cap: data.cap as number } : null;
      },
    });
    return NextResponse.json(result.json, { status: result.status });
  } catch (err) {
    console.error("[checkout/lifetime]", (err as Error)?.message);
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}
