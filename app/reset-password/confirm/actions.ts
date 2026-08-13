"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { validatePasswordUpdate, type ValidationError } from "@/lib/auth/validate";

export interface ConfirmState {
  // validatePasswordUpdate only yields "password" | "mismatch"; "unknown" is
  // the Supabase-failure case.
  error?: ValidationError | "unknown";
}

export async function updatePassword(
  _prev: ConfirmState,
  formData: FormData,
): Promise<ConfirmState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const v = validatePasswordUpdate({ password, confirm });
  if (!v.ok) return { error: v.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: "unknown" };

  redirect("/login?message=password_reset_success");
}
