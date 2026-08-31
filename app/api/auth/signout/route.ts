import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { stampAuthFlag, stampPlanFlag } from "@/lib/auth/auth-cookie-server";

/** POST — sign the user out and clear the session cookie. */
export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    // Clear the readable signed-in flag immediately (finding 1) and the plan
    // flag (Phase 1) so the Pro tag / Admin link disappear on sign-out.
    await stampAuthFlag(false);
    await stampPlanFlag(null);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[signout] error:", (err as Error)?.message);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
