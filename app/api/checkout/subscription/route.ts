import { NextResponse, type NextRequest } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createRazorpayClient, razorpayEnvFromProcess } from "@/lib/payments/razorpay";
import {
  buildSubscriptionCheckout,
  type PersistedRegion,
} from "@/lib/payments/checkout-handlers";

/**
 * POST /api/checkout/subscription — create a Razorpay subscription for the
 * authenticated user. The currency + plan are decided server-side from the
 * declared region; the browser receives only the subscription id and the PUBLIC
 * key id (never the secret).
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
    const result = await buildSubscriptionCheckout(user.id, body as Record<string, unknown>, {
      keyId: env.keyId,
      rzp: createRazorpayClient(env),
      persistRegion: async (region: PersistedRegion) => {
        await service.from("profiles").update(region).eq("id", user.id);
      },
    });
    return NextResponse.json(result.json, { status: result.status });
  } catch (err) {
    console.error("[checkout/subscription]", (err as Error)?.message);
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}
