"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { addToWaitlist, isValidEmail } from "@/lib/billing/waitlist";

export interface WaitlistState {
  ok?: boolean;
  error?: string;
}

export async function joinWaitlistAction(
  _prev: WaitlistState,
  formData: FormData,
): Promise<WaitlistState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings%2Fbilling");

  const email = String(formData.get("email") ?? "").trim();
  const plan = String(formData.get("plan") ?? "");
  if (!isValidEmail(email)) return { error: "email" };

  // TODO: wire Razorpay/MoR payment in Day 4.
  await addToWaitlist(supabase, email, plan, user.id);
  return { ok: true };
}
