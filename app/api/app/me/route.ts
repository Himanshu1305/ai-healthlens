/** GET /api/app/me — what the app needs right after sign-in. */
import { NextResponse } from "next/server";
import { appOptions, appRoute } from "@/lib/app-api/route";

export const OPTIONS = appOptions;

export const GET = appRoute(async (_request, { user, supabase }) => {
  const { data, error } = await supabase
    .from("user_consents")
    .select("granted, consent_versions(purpose)")
    .eq("user_id", user.id)
    .is("member_id", null);
  if (error) throw new Error("consent lookup failed");
  const consents = { analysis: false, longitudinal_storage: false, email: false };
  for (const row of (data ?? []) as unknown as Array<{ granted: boolean; consent_versions: { purpose: string } | { purpose: string }[] | null }>) {
    const cv = Array.isArray(row.consent_versions) ? row.consent_versions[0] : row.consent_versions;
    if (row.granted && cv && cv.purpose in consents) consents[cv.purpose as keyof typeof consents] = true;
  }
  return NextResponse.json({ email: user.email ?? "", consents });
});
