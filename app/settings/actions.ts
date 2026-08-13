"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { setConsent, type ConsentPurpose } from "@/lib/consent/write";
import { isDeleteConfirmed, deleteAccount } from "@/lib/settings/account";

export interface ProfileState {
  ok?: boolean;
  error?: string;
}

export async function updateProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const display_name = String(formData.get("display_name") ?? "").trim();
  const language = String(formData.get("language") ?? "en");
  const { error } = await supabase
    .from("profiles")
    .update({ display_name, language })
    .eq("id", user.id);
  if (error) return { error: "update_failed" };
  revalidatePath("/settings");
  return { ok: true };
}

export async function setConsentAction(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const purpose = String(formData.get("purpose") ?? "") as ConsentPurpose;
  const granted = formData.get("granted") === "true";
  const service = createServiceClient();
  await setConsent(service, user.id, purpose, granted);
  revalidatePath("/settings");
}

export interface DeleteState {
  error?: string;
}

export async function deleteAccountAction(
  _prev: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fsettings");

  const confirm = String(formData.get("confirm") ?? "");
  if (!isDeleteConfirmed(confirm)) {
    return { error: "confirm" };
  }

  const service = createServiceClient();
  await deleteAccount(service, user.id);
  redirect("/?deleted=1");
}
