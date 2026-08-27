import { NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { createRazorpayClient, razorpayEnvFromProcess } from "@/lib/payments/razorpay";
import { handleCancel, type ProfileBilling } from "@/lib/payments/cancellation";

/**
 * POST /api/subscription/cancel — cancel the authenticated user's subscription
 * at cycle end. Access continues until the paid period ends; NO data is deleted.
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const env = razorpayEnvFromProcess();
  if (!env.keyId || !env.keySecret) {
    return NextResponse.json({ error: "payments_unconfigured" }, { status: 503 });
  }

  const service = createServiceClient();
  const { data: profile } = await service
    .from("profiles")
    .select("plan, subscription_id, subscription_status, subscription_current_period_end")
    .eq("id", user.id)
    .maybeSingle();

  const billing: ProfileBilling = {
    plan: profile?.plan,
    subscriptionId: profile?.subscription_id,
    subscriptionStatus: profile?.subscription_status,
    currentPeriodEnd: profile?.subscription_current_period_end,
  };

  try {
    const result = await handleCancel(user.id, billing, {
      rzp: createRazorpayClient(env),
      setStatus: async (status) => {
        await service.from("profiles").update({ subscription_status: status }).eq("id", user.id);
      },
    });
    return NextResponse.json(result.json, { status: result.status });
  } catch (err) {
    console.error("[subscription/cancel]", (err as Error)?.message);
    return NextResponse.json({ error: "cancel_failed" }, { status: 502 });
  }
}
