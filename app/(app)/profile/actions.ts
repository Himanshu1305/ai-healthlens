"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { setNewsletterPreference } from "@/lib/profile/newsletter";
import { deleteReport } from "@/lib/settings/reports";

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
  revalidatePath("/profile");
}

export interface DeleteReportState {
  error?: string;
  deletedId?: string;
}

export async function deleteReportAction(
  _prev: DeleteReportState,
  formData: FormData,
): Promise<DeleteReportState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fprofile");

  const reportId = String(formData.get("reportId") ?? "");
  // Deletion is irreversible → require an explicit confirmation checkbox/value.
  if (formData.get("confirm") !== "true" || !reportId) {
    return { error: "confirm" };
  }

  const service = createServiceClient();
  const result = await deleteReport(service, user.id, reportId);
  if (result !== "deleted") return { error: result };

  revalidatePath("/profile");
  revalidatePath("/dashboard");
  return { deletedId: reportId };
}
