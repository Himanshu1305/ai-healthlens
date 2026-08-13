"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";

async function requireAdmin(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fdictionary");
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.plan !== "admin") redirect("/");
}

/** Dictionary tables are service-role-writable only (RLS). */
export async function setParameterVerified(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const verified = formData.get("verified") === "true";
  if (id) {
    const service = createServiceClient();
    await service.from("parameters").update({ verified }).eq("id", id);
  }
  revalidatePath("/admin/dictionary");
}

export async function setRangeVerified(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const verified = formData.get("verified") === "true";
  if (id) {
    const service = createServiceClient();
    await service.from("reference_ranges").update({ verified }).eq("id", id);
  }
  revalidatePath("/admin/ranges");
}
