"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { setNewsletterPreference } from "@/lib/profile/newsletter";

// FIXES5 Phase 2 — report deletion MOVED to app/(app)/dashboard/actions.ts (the
// single implementation). Reports are a "doing" object and live on the Dashboard;
// Profile owns identity only, so it no longer lists or deletes reports.
export async function setNewsletterPreferenceAction(
  formData: FormData,
): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fprofile");

  // Opt-in only — the hidden field carries the value to write; there is no
  // pre-ticked default (the column defaults to false).
  const enabled = formData.get("enabled") === "true";
  await setNewsletterPreference(supabase, user.id, enabled);
  // Newsletter now lives on Settings (Phase 2 — Settings owns preferences).
  revalidatePath("/settings");
}
