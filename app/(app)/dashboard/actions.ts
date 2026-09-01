"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { deleteReport } from "@/lib/settings/reports";
import {
  decideAttestation,
  validateAttestation,
  recordThirdPartyConsent,
  revokeThirdPartyConsentsForMember,
} from "@/lib/consent/third-party";

/**
 * app/(app)/dashboard/actions.ts — report deletion, THE SINGLE implementation
 * (FIXES5 Phase 2). Reports are a "doing" object, so they live on the Dashboard;
 * deletion moves here alongside them (it used to sit on Profile). There is no
 * second deletion handler anywhere — asserted by grep in the IA test.
 */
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
  if (!user) redirect("/login?next=%2Fdashboard");

  const reportId = String(formData.get("reportId") ?? "");
  // Deletion is irreversible → require an explicit confirmation value.
  if (formData.get("confirm") !== "true" || !reportId) {
    return { error: "confirm" };
  }

  const service = createServiceClient();

  // If this report belongs to a family member, deleting it destroys THEIR data —
  // require an authority attestation (Phase 6.2), the same shape as upload.
  const { data: rep } = await service
    .from("reports")
    .select("owner_id, member_id")
    .eq("id", reportId)
    .maybeSingle();
  const memberId =
    rep && (rep as { owner_id: string | null }).owner_id === user.id
      ? ((rep as { member_id: string | null }).member_id ?? null)
      : null;

  const signature = String(formData.get("signature") ?? "");
  if (memberId) {
    const req = decideAttestation({ isForSelf: false, memberIsMinor: false });
    const ok = validateAttestation(
      {
        permissionGranted: formData.get("permissionGranted") === "true",
        minorGuardianConfirmed: false,
        signature,
      },
      req,
    );
    if (!ok) return { error: "attestation" };
    // Record the deletion authorisation (audit + signature) before erasing.
    await recordThirdPartyConsent(service, {
      userId: user.id,
      memberId,
      purpose: "third_party_deletion",
      signature,
    });
  }

  const result = await deleteReport(service, user.id, reportId);
  if (result !== "deleted") return { error: result };

  // Phase 6.3: when the member has no reports left, the data the upload consent
  // covered is gone — revoke that consent (deletion cascades the same way).
  if (memberId) {
    const { count } = await service
      .from("reports")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .eq("member_id", memberId);
    if (!count) {
      await revokeThirdPartyConsentsForMember(service, user.id, memberId, [
        "third_party_upload",
      ]);
    }
  }

  revalidatePath("/dashboard");
  return { deletedId: reportId };
}
