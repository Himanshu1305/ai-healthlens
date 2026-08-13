import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** POST — sign the user out and clear the session cookie. */
export async function POST() {
  try {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[signout] error:", (err as Error)?.message);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
